import mongoose from "mongoose";
import { LedgerAccount, JournalEntry, AccountType } from "@/models/Ledger";

/**
 * Obtiene o crea la cuenta contable interna para un usuario o para el sistema.
 */
export async function getOrCreateAccount(
  currency: "USDT" | "USDC",
  accountType: AccountType,
  userId?: string
) {
  let query: any = { currency, accountType };
  if (userId) {
    query.userId = new mongoose.Types.ObjectId(userId);
  } else {
    query.userId = { $exists: false };
  }

  let account = await LedgerAccount.findOne(query);
  if (!account) {
    account = await LedgerAccount.create({
      userId: userId ? new mongoose.Types.ObjectId(userId) : undefined,
      accountType,
      currency,
      balance: 0,
    });
  }
  return account;
}

/**
 * Ejecuta una transacción contable de doble entrada segura (ACID)
 */
export async function recordDoubleEntryTransaction({
  transactionId,
  type,
  currency,
  amount,
  fromAccountId,
  toAccountId,
  description,
}: {
  transactionId: string;
  type: "DEPOSIT" | "ESCROW_TRADE" | "WITHDRAWAL" | "FEE";
  currency: "USDT" | "USDC";
  amount: number;
  fromAccountId: mongoose.Types.ObjectId;
  toAccountId: mongoose.Types.ObjectId;
  description: string;
}) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 1. Verificar cuentas de origen y destino
    const sourceAccount = await LedgerAccount.findById(fromAccountId).session(session);
    const destAccount = await LedgerAccount.findById(toAccountId).session(session);

    if (!sourceAccount || !destAccount) {
      throw new Error("Cuentas contables no encontradas en el ledger.");
    }

    if (sourceAccount.currency !== currency || destAccount.currency !== currency) {
      throw new Error("La moneda de las cuentas no coincide con la transacción.");
    }

    // Si la cuenta no es pasarela/sistema, validar que tenga fondos suficientes
    if (sourceAccount.accountType === "USER_BALANCE" && sourceAccount.balance < amount) {
      throw new Error("Fondos insuficientes en el balance del usuario.");
    }

    // 2. Actualizar saldos
    sourceAccount.balance -= amount;
    sourceAccount.updatedAt = new Date();
    await sourceAccount.save({ session });

    destAccount.balance += amount;
    destAccount.updatedAt = new Date();
    await destAccount.save({ session });

    // 3. Registrar el asiento contable inmutable (Journal Entry)
    await JournalEntry.create(
      [
        {
          transactionId,
          type,
          description,
          entries: [
            { accountId: sourceAccount._id, debit: amount, credit: 0 },
            { accountId: destAccount._id, debit: 0, credit: amount },
          ],
        },
      ],
      { session }
    );

    await session.commitTransaction();
    session.endSession();
    return { success: true };
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    console.error("Error en Ledger de doble entrada:", error);
    throw error;
  }
}
