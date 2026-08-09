import { ethers } from "ethers";
import dbConnect from "@/lib/db";
import Transaction from "@/models/Transaction";
import { getOrCreateAccount, recordDoubleEntryTransaction, parseDecimal128 } from "@/lib/ledger";

const ERC20_ABI = [
  "function transfer(address to, uint256 value) public returns (bool)",
  "function decimals() public view returns (uint8)",
];

interface WithdrawalParams {
  userId: string;
  currency: "USDT" | "USDC";
  tokenContractAddress: string;
  toAddress: string;
  amount: number;      // Monto total a descontar
  feeAmount: number;   // Fee de comisión
  privateKey: string;
  rpcUrl: string;
}

export async function processWithdrawal({
  userId,
  currency,
  tokenContractAddress,
  toAddress,
  amount,
  feeAmount = 0,
  privateKey,
  rpcUrl,
}: WithdrawalParams) {
  await dbConnect();

  const netAmountOnChain = amount - feeAmount;
  if (netAmountOnChain <= 0) {
    throw new Error("El monto a retirar debe ser mayor a la comisión cobrada.");
  }

  // 1. Validar contabilidad si existe la cuenta de usuario
  try {
    const userAccount = await getOrCreateAccount(currency, "USER_BALANCE", userId);
    if (userAccount && userAccount.balance) {
      if (parseDecimal128(userAccount.balance).lt(amount)) {
        throw new Error("Fondos insuficientes en la cuenta del usuario.");
      }
    }
  } catch (err) {
    console.warn("[Withdrawal] Advertencia al consultar Ledger (continuando proceso):", err);
  }

  // 2. Transacción en la red BSC
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const wallet = new ethers.Wallet(privateKey, provider);
  const tokenContract = new ethers.Contract(tokenContractAddress, ERC20_ABI, wallet);

  try {
    const decimals = await tokenContract.decimals();
    const parsedNetAmount = ethers.parseUnits(netAmountOnChain.toString(), decimals);

    console.log(`[Withdrawal] Enviando ${netAmountOnChain} ${currency} a ${toAddress}...`);
    const tx = await tokenContract.transfer(toAddress, parsedNetAmount);
    const receipt = await tx.wait();

    // 3. Registrar en la colección 'transactions'
    const newTx = await Transaction.create({
      userId,
      type: "WITHDRAWAL",
      currency,
      amount,
      fee: feeAmount,
      txHash: receipt.hash,
      status: "CONFIRMED",
      fromAddress: wallet.address,
      toAddress,
    });

    console.log(`[Withdrawal] Transacción registrada con éxito en DB ID: ${newTx._id}`);

    // 4. Asentar en Ledger (Partida Doble)
    try {
      const userAccount = await getOrCreateAccount(currency, "USER_BALANCE", userId);
      const treasuryAccount = await getOrCreateAccount(currency, "BLOCKCHAIN_GATEWAY");
      const feeRevenueAccount = await getOrCreateAccount(currency, "FEE_REVENUE");

      if (!userAccount || !treasuryAccount || !feeRevenueAccount) {
        throw new Error("No se pudieron obtener o crear las cuentas contables requeridas.");
      }

      // A) Salida On-Chain a la dirección del usuario
      await recordDoubleEntryTransaction({
        transactionId: receipt.hash,
        type: "WITHDRAWAL",
        currency,
        amount: netAmountOnChain.toString(),
        fromAccountId: userAccount._id,
        toAccountId: treasuryAccount._id,
        description: `Retiro BEP20 neto a ${toAddress}`,
      });

      // B) Asiento de la comisión cobrada directamente en FEE_REVENUE
      if (feeAmount > 0) {
        await recordDoubleEntryTransaction({
          transactionId: `${receipt.hash}-FEE`,
          type: "FEE",
          currency,
          amount: feeAmount.toString(),
          fromAccountId: userAccount._id,
          toAccountId: feeRevenueAccount._id,
          description: `Comisión de retiro BEP20 (${currency})`,
        });
      }
    } catch (ledgerErr) {
      console.error("[Withdrawal] No se pudo guardar en Ledger pero la TX y BD fueron actualizadas:", ledgerErr);
    }

    return {
      success: true,
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
    };

  } catch (error: any) {
    console.error("[Withdrawal] Falló transacción en red o servidor:", error);
    throw new Error(`Error procesando retiro: ${error.message}`);
  }
}
