import { ethers } from "ethers";
import crypto from "crypto";

/**
 * Deriva una dirección BEP20/EVM única a partir de una xPub maestra y un índice numérico.
 */
export function deriveUserDepositAddress(xpub: string, index: number): string {
  try {
    const hdNode = ethers.HDNodeWallet.fromExtendedKey(xpub);
    const derivedNode = hdNode.deriveChild(index);
    return derivedNode.address;
  } catch (error) {
    throw new Error("No se pudo generar la dirección de depósito.");
  }
}

/**
 * Deriva la clave privada de un usuario a partir de xPriv o Mnemónica y su depositIndex.
 */
export function deriveUserPrivateKey(index: number): string {
  const xpriv = process.env.MASTER_XPRIV;
  const mnemonic = process.env.MASTER_MNEMONIC;

  try {
    if (xpriv) {
      const hdNode = ethers.HDNodeWallet.fromExtendedKey(xpriv);
      return hdNode.deriveChild(index).privateKey;
    }

    if (mnemonic) {
      const wallet = ethers.HDNodeWallet.fromPhrase(mnemonic);
      return wallet.derivePath(`m/44'/60'/0'/0/${index}`).privateKey;
    }

    throw new Error("No hay MASTER_XPRIV ni MASTER_MNEMONIC configurados en el entorno.");
  } catch (error: any) {
    throw new Error(`Error al derivar clave privada para el índice ${index}: ${error.message}`);
  }
}

/**
 * Verificador TOTP RFC 6238 Nativo (sin librerías externas)
 */
export function verifyTOTP(token: string, secret: string): boolean {
  if (!token || token.length !== 6) return false;

  const base32Chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (let i = 0; i < secret.length; i++) {
    const val = base32Chars.indexOf(secret[i].toUpperCase());
    if (val === -1) continue;
    bits += val.toString(2).padStart(5, "0");
  }

  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.substr(i, 8), 2));
  }
  const key = Buffer.from(bytes);

  const epoch = Math.floor(Date.now() / 1000);
  const timeStep = 30;

  for (let errorWindow = -1; errorWindow <= 1; errorWindow++) {
    const counter = Math.floor(epoch / timeStep) + errorWindow;
    const buf = Buffer.alloc(8);
    buf.writeBigInt64BE(BigInt(counter), 0);

    const hmac = crypto.createHmac("sha1", key).update(buf).digest();
    const offset = hmac[hmac.length - 1] & 0xf;
    const code =
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);

    const generatedToken = (code % 1000000).toString().padStart(6, "0");
    if (generatedToken === token) return true;
  }

  return false;
}
