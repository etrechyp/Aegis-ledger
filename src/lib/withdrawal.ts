import { ethers } from "ethers";
import dbConnect from "@/lib/db";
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
  amount: number;      // Monto total a descontar de la app (ej: $100)
  feeAmount: number;   // Fee de comisión que cobra la app (ej: $2)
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

  // Cuentas internas del Ledger
  const userAccount = await getOrCreateAccount(currency, "USER_BALANCE", userId);
  const treasuryAccount = await getOrCreateAccount(currency, "BLOCKCHAIN_GATEWAY");
  const feeAccount = await getOrCreateAccount(currency, "FEE_REVENUE");

  // Validación corregida con Big.js mediante parseDecimal128
  if (parseDecimal128(userAccount.balance).lt(amount)) {
    throw new Error("Fondos insuficientes en la cuenta del usuario.");
  }

  // 1. BLOQUEO PREVENTIVO (HOLD) EN EL LEDGER
  const tempTxId = `WITHDRAWAL-PENDING-${Date.now()}-${userId}`;

  await recordDoubleEntryTransaction({
    transactionId: tempTxId,
    type: "WITHDRAWAL",
    currency,
    amount: amount.toString(),
    fromAccountId: userAccount._id,
    toAccountId: treasuryAccount._id,
    description: `Bloqueo de saldo para retiro BEP20 a ${toAddress}`,
  });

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

    // 3. Registrar el Fee recabado en el Ledger si aplica
    if (feeAmount > 0) {
      await recordDoubleEntryTransaction({
        transactionId: `FEE-${receipt.hash}`,
        type: "FEE",
        currency,
        amount: feeAmount.toString(),
        fromAccountId: treasuryAccount._id,
        toAccountId: feeAccount._id,
        description: `Comisión cobrada por retiro ${receipt.hash}`,
      });
    }

    return {
      success: true,
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
    };

  } catch (error: any) {
    console.error("[Withdrawal] Falló transacción on-chain. Aplicando Rollback...", error);

    // 4. ROLLBACK: Devolvemos los fondos al saldo del usuario si la red falló
    await recordDoubleEntryTransaction({
      transactionId: `ROLLBACK-${tempTxId}`,
      type: "WITHDRAWAL",
      currency,
      amount: amount.toString(),
      fromAccountId: treasuryAccount._id,
      toAccountId: userAccount._id,
      description: `Reembolso automático por falla en red BSC al intentar retirar`,
    });

    throw new Error(`Fallo en la red BSC. Saldo restaurado: ${error.message}`);
  }
}
