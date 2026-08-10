#!/usr/bin/env bash
set -e

echo "=== 1. Corrigiendo src/lib/ledger.ts ==="
cat << 'LEOF' > src/lib/ledger.ts
import mongoose from "mongoose";
import Big from "big.js";
import { LedgerAccount, JournalEntry } from "@/models/Ledger";

export function toDecimal128(val: string | number | Big): mongoose.Types.Decimal128 {
  const b = new Big(val);
  // Guardar con hasta 8 decimales para evitar pérdidas de precisión en comisiones
  return mongoose.Types.Decimal128.fromString(b.toFixed(8));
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

  // Las cuentas de sistema deben inicializarse estrictamente en 0.00
  const initialBalance = "0.00000000";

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
  const amount = new Big(params.amount);
  if (amount.lte(0)) {
    throw new Error("El monto debe ser mayor a cero");
  }

  const fromId = extractObjectId(params.fromAccountId);
  const toId = extractObjectId(params.toAccountId);

  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const existingEntry = await JournalEntry.findOne({
      transactionId: params.transactionId,
    }).session(session);

    if (existingEntry) {
      await session.abortTransaction();
      session.endSession();
      return existingEntry;
    }

    const fromAccount = await LedgerAccount.findById(fromId).session(session);
    const toAccount = await LedgerAccount.findById(toId).session(session);

    if (!fromAccount || !toAccount) {
      throw new Error("Una o ambas cuentas del ledger no existen");
    }

    const currentFromBalance = parseDecimal128(fromAccount.balance);
    const currentToBalance = parseDecimal128(toAccount.balance);

    const newFromBalance = currentFromBalance.minus(amount);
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
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    session.endSession();
    throw error;
  }
}
LEOF

echo "=== 2. Creando script para sanear balances en base de datos ==="
cat << 'SEOF' > scripts/sanitize-ledger.mjs
import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("Falta MONGODB_URI en el entorno.");
  process.exit(1);
}

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log("Conectado a MongoDB para recalcular saldos contables...");

  const LedgerAccount = mongoose.connection.collection("ledgeraccounts");
  const JournalEntry = mongoose.connection.collection("journalentries");

  const accounts = await LedgerAccount.find({}).toArray();

  for (const acc of accounts) {
    if (acc.accountType === "FEE_REVENUE" || acc.accountType === "SYSTEM_FEES" || acc.accountType === "BLOCKCHAIN_GATEWAY") {
      const incoming = await JournalEntry.find({ toAccountId: acc._id }).toArray();
      const outgoing = await JournalEntry.find({ fromAccountId: acc._id }).toArray();

      let totalIn = 0;
      let totalOut = 0;

      incoming.forEach(e => { totalIn += parseFloat(e.amount.toString()); });
      outgoing.forEach(e => { totalOut += parseFloat(e.amount.toString()); });

      const realBalance = (totalIn - totalOut).toFixed(8);

      await LedgerAccount.updateOne(
        { _id: acc._id },
        { $set: { balance: mongoose.Types.Decimal128.fromString(realBalance) } }
      );

      console.log(`Cuenta ${acc.accountType} (${acc.currency}) ajustada de ${acc.balance} a ${realBalance}`);
    }
  }

  console.log("Limpieza completada con éxito.");
  process.exit(0);
}

run().catch(console.error);
SEOF

echo "=== Proceso finalizado. ==="
