import { ethers } from "ethers";

/**
 * Deriva una dirección BEP20/EVM única para un usuario a partir de una xPub maestra y un índice numérico.
 * @param xpub Extended Public Key de tu wallet maestra
 * @param index Índice único del usuario (ej. ID autoincremental o hash numérico)
 */
export function deriveUserDepositAddress(xpub: string, index: number): string {
  try {
    // Usamos ethers para extender la xPub y derivar la ruta estándar BIP44 (m/0/index)
    const hdNode = ethers.HDNodeWallet.fromExtendedKey(xpub);
    const derivedNode = hdNode.deriveChild(0).deriveChild(index);
    return derivedNode.address;
  } catch (error) {
    console.error("Error derivando dirección xPub:", error);
    throw new Error("No se pudo generar la dirección de depósito.");
  }
}
