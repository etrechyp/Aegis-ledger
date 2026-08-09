import { ethers } from "ethers";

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
