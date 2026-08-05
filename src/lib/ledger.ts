import mongoose from "mongoose";
import Big from "big.js";
import { LedgerAccount, JournalEntry } from "@/models/Ledger";

export function toDecimal128(val: string | number | Big): mongoose.Types.Decimal128 {
  const b = new Big(val);
  return mongoose.Types.Decimal128.fromString(b.toFixed(2));
}

export function parseDecimal128(val: mongoose.Types.Decimal128 | string): Big {
  return new Big(val.toString());
}

function extractObjectId(id: any): mongoose.Types.ObjectId {
  if (!id) throw new Error("ID no proporcionado");
  if (id instanceof mongoose.Types.ObjectId) return id;
  if (typeof id === "object" && id._id) return extractObjectId(id._id);
  if (typeof id === "string") return new mongoose.Types.ObjectId(id);
  return new mongoose.Types.ObjectId(String(id));
}

export async function getOrCreateAccount(
  currency: string,
  accountType: string,
  userId?: string | mongoose.Types.ObjectId,
  session?: mongoose.ClientSession
) {
  const normalizedUserId = userId ? extractObjectId(userId) : undefined;

  const query: any = { currency, accountType };
  if (normalizedUserId) {
    query.userId = normalizedUserId;
  }

  const isSystemAccount =
    accountType.includes("GATEWAY") ||
    accountType.includes("SYSTEM") ||
    accountType.includes("HOT_WALLET");
  const initialBalance = isSystemAccount ? "1000000000.00" : "0.00";

  let account = await LedgerAccount.findOne(query).session(session || null);
  if (!account) {
    try {
      const docs = await LedgerAccount.create(
        [
          {
            currency,
            accountType,
            userId: normalizedUserId,
            balance: toDecimal128(initialBalance),
          },
        ],
        session ? { session } : {}
      );
      account = docs[0];
    } catch (e: any) {
      account = await LedgerAccount.findOne(query).session(session || null);
      if (!account) {
        account = await LedgerAccount.findOne(query);
      }
    }
  }

  return account;
}

export interface DoubleEntryParams {
  transactionId: string;
  type: string;
  currency: string;
  amount: string;
  fromAccountId: any;
  toAccountId: any;
  description?: string;
}

export async function recordDoubleEntryTransaction(params: DoubleEntryParams) {
  const maxRetries = 10;
  let attempt = 0;

  const fromId = extractObjectId(params.fromAccountId);
  const toId = extractObjectId(params.toAccountId);

  while (attempt < maxRetries) {
    attempt++;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const amount = new Big(params.amount);
      if (amount.lte(0)) {
        throw new Error("El monto debe ser mayor a cero");
      }

      // Comprobar idempotencia dentro de la sesión
      const existingEntry = await JournalEntry.findOne({
        transactionId: params.transactionId,
      }).session(session);

      if (existingEntry) {
        throw new Error(`Transacción duplicada: ${params.transactionId}`);
      }

      // Cargar cuentas fuera de la sesión primero para garantizar visibilidad en Atlas
      let fromAccount = await LedgerAccount.findById(fromId);
      let toAccount = await LedgerAccount.findById(toId);

      if (!fromAccount || !toAccount) {
        let netRetries = 0;
        while ((!fromAccount || !toAccount) && netRetries < 5) {
          await new Promise((res) => setTimeout(res, 200));
          fromAccount = fromAccount || (await LedgerAccount.findById(fromId));
          toAccount = toAccount || (await LedgerAccount.findById(toId));
          netRetries++;
        }
      }

      if (!fromAccount || !toAccount) {
        throw new Error("Una o ambas cuentas no existen");
      }

      // Validar moneda
      if (fromAccount.currency !== params.currency || toAccount.currency !== params.currency) {
        throw new Error("Las cuentas no corresponden a la moneda de la transacción");
      }

      // Validar saldo suficiente
      const fromType = (fromAccount.accountType || "").toString();
      const isSystemFrom =
        fromType.includes("GATEWAY") ||
        fromType.includes("SYSTEM") ||
        fromType.includes("HOT_WALLET");
      const currentFromBalance = parseDecimal128(fromAccount.balance);

      if (!isSystemFrom && currentFromBalance.lt(amount)) {
        throw new Error("Saldo insuficiente");
      }

      // Actualizar saldos atómicamente dentro de la transacción
      const newFromBalance = currentFromBalance.minus(amount);
      const currentToBalance = parseDecimal128(toAccount.balance);
      const newToBalance = currentToBalance.plus(amount);

      await LedgerAccount.updateOne(
        { _id: fromAccount._id },
        { $set: { balance: toDecimal128(newFromBalance) } },
        { session }
      );

      await LedgerAccount.updateOne(
        { _id: toAccount._id },
        { $set: { balance: toDecimal128(newToBalance) } },
        { session }
      );

      // Crear entrada de diario
      const entry = new JournalEntry({
        transactionId: params.transactionId,
        type: params.type,
        currency: params.currency,
        amount: toDecimal128(amount),
        fromAccountId: fromAccount._id,
        toAccountId: toAccount._id,
        description: params.description,
      });

      await entry.save({ session });

      await session.commitTransaction();
      session.endSession();
      return entry;
    } catch (error: any) {
      try {
        if (session.inTransaction()) {
          await session.abortTransaction();
        }
      } catch (_) {
        // Ignorar errores al abortar
      } finally {
        session.endSession();
      }

      const isTransient =
        error?.code === 112 ||
        error?.message?.includes("Write conflict") ||
        error?.errorLabels?.includes("TransientTransactionError");

      if (isTransient && attempt < maxRetries) {
        const delay = Math.floor(Math.random() * 30) + 20;
        await new Promise((res) => setTimeout(res, delay));
        continue;
      }

      throw error;
    }
  }
}
