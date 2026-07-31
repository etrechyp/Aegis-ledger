import { ethers } from "ethers";
import dbConnect from "@/lib/db";
import { getOrCreateAccount, recordDoubleEntryTransaction } from "@/lib/ledger";

// ABIs y contratos de USDT/USDC en BSC
const ERC20_ABI = [
  "function transfer(address to, uint256 value) public returns (bool)",
  "function balanceOf(address owner) view returns (uint256)"
];

interface WithdrawalParams {
  userId: string;
  currency: "USDT" | "USDC";
  tokenContractAddress: string;
  toAddress: string;
  amount: number;
  privateKey: string;
  rpcUrl: string;
}

export async function processWithdrawal({
  userId,
  currency,
  tokenContractAddress,
  toAddress,
  amount,
  privateKey,
  rpcUrl,
}: WithdrawalParams) {
  await dbConnect();

  // 1. Verificar saldo en el Ledger de doble entrada antes de tocar la blockchain
  const userAccount = await getOrCreateAccount(currency, "USER_BALANCE", userId);
  
  if (userAccount.balance < amount) {
    throw new Error("Fondos insuficientes en el ledger para procesar el retiro.");
  }

  const gatewayAccount = await getOrCreateAccount(currency, "BLOCKCHAIN_GATEWAY");

  // 2. Conectar a la red BSC con la llave privada de la billetera caliente
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const wallet = new ethers.Wallet(privateKey, provider);
  const tokenContract = new ethers.Contract(tokenContractAddress, ERC20_ABI, wallet);

  // Normalizar el monto a 18 decimales (estándar USDT/USDC en BEP20)
  const parsedAmount = ethers.parseUnits(amount.toString(), 18);

  try {
    console.log(`[Withdrawal] Enviando ${amount} ${currency} a ${toAddress}...`);
    
    // 3. Ejecutar la transferencia real en la red BEP20
    const tx = await tokenContract.transfer(toAddress, parsedAmount);
    console.log(`[Withdrawal] Transacción enviada. Hash: ${tx.hash}`);

    // Esperar a que la transacción sea minada
    const receipt = await tx.wait();
    console.log(`[Withdrawal] Transacción confirmada en el bloque ${receipt.blockNumber}`);

    // 4. Impactar el Ledger de doble entrada (Débito al usuario, Crédito a la pasarela/salida)
    const transactionId = `WITHDRAWAL-${receipt.hash}`;
    
    await recordDoubleEntryTransaction({
      transactionId,
      type: "WITHDRAWAL",
      currency,
      amount,
      fromAccountId: userAccount._id,
      toAccountId: gatewayAccount._id,
      description: `Retiro BEP20 procesado hacia ${toAddress}`,
    });

    return {
      success: true,
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
    };

  } catch (error: any) {
    console.error("[Withdrawal] Error ejecutando la transacción on-chain:", error);
    throw new Error(`Fallo en la red blockchain: ${error.message}`);
  }
}
