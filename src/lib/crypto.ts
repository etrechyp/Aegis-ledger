import { ethers } from "ethers";

/**
 * Deriva una dirección BEP20/EVM única para un usuario a partir de una xPub maestra y un índice numérico.
 */
export function deriveUserDepositAddress(xpub: string, index: number): string {
  try {
    const hdNode = ethers.HDNodeWallet.fromExtendedKey(xpub);
    const derivedNode = hdNode.deriveChild(0).deriveChild(index);
    return derivedNode.address;
  } catch (error) {
    console.error("Error derivando dirección xPub:", error);
    throw new Error("No se pudo generar la dirección de depósito.");
  }
}
