import mongoose, { Schema, Document } from "mongoose";

// Esquema de Cuentas Contables (Ledger Accounts)
export interface ILedgerAccount extends Document {
  userId?: mongoose.Types.ObjectId | string;
  currency: string;
  accountType: "USER_BALANCE" | "SYSTEM_FEES" | "ESCROW_HOLD" | "BLOCKCHAIN_GATEWAY";
  balance: number;
  createdAt: Date;
  updatedAt: Date;
}

const LedgerAccountSchema = new Schema<ILedgerAccount>(
  {
    userId: { type: Schema.Types.Mixed, index: true, sparse: true },
    currency: { type: String, required: true, index: true },
    accountType: {
      type: String,
      required: true,
      enum: ["USER_BALANCE", "SYSTEM_FEES", "ESCROW_HOLD", "BLOCKCHAIN_GATEWAY"],
    },
    balance: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

// Esquema de Asientos Contables Inmutables (Double-Entry Journal Entries)
export interface IJournalEntry extends Document {
  transactionId: string;
  type: "DEPOSIT" | "WITHDRAWAL" | "TRANSFER" | "FEE_COLLECTION";
  currency: string;
  amount: number;
  fromAccountId: mongoose.Types.ObjectId;
  toAccountId: mongoose.Types.ObjectId;
  description?: string;
  createdAt: Date;
}

const JournalEntrySchema = new Schema<IJournalEntry>(
  {
    transactionId: { type: String, required: true, unique: true, index: true },
    type: { type: String, required: true },
    currency: { type: String, required: true },
    amount: { type: Number, required: true },
    fromAccountId: { type: Schema.Types.ObjectId, ref: "LedgerAccount", required: true },
    toAccountId: { type: Schema.Types.ObjectId, ref: "LedgerAccount", required: true },
    description: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Evitar sobreescritura de modelos en recargas en caliente de Next.js
export const LedgerAccount =
  mongoose.models.LedgerAccount || mongoose.model<ILedgerAccount>("LedgerAccount", LedgerAccountSchema);

export const JournalEntry =
  mongoose.models.JournalEntry || mongoose.model<IJournalEntry>("JournalEntry", JournalEntrySchema);
