import mongoose, { Schema, Document } from "mongoose";

export type AccountType = "USER_BALANCE" | "SYSTEM_FEES" | "ESCROW_HOLD" | "BLOCKCHAIN_GATEWAY" | "FEE_REVENUE";

export interface ILedgerAccount extends Document {
  userId?: mongoose.Types.ObjectId;
  currency: "USDT" | "USDC";
  accountType: AccountType;
  balance: mongoose.Types.Decimal128;
  createdAt: Date;
  updatedAt: Date;
}

const LedgerAccountSchema = new Schema<ILedgerAccount>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true, sparse: true },
    currency: { type: String, required: true, enum: ["USDT", "USDC"], index: true },
    accountType: {
      type: String,
      required: true,
      enum: ["USER_BALANCE", "SYSTEM_FEES", "ESCROW_HOLD", "BLOCKCHAIN_GATEWAY", "FEE_REVENUE"],
    },
    balance: {
      type: Schema.Types.Decimal128,
      required: true,
      default: mongoose.Types.Decimal128.fromString("0.000000000000000000"),
    },
  },
  { timestamps: true }
);

export interface IJournalSubEntry {
  accountId: mongoose.Types.ObjectId;
  debit: mongoose.Types.Decimal128;
  credit: mongoose.Types.Decimal128;
}

export interface IJournalEntry extends Document {
  transactionId: string;
  type: "DEPOSIT" | "WITHDRAWAL" | "TRANSFER" | "FEE" | "ESCROW_TRADE";
  currency: "USDT" | "USDC";
  fromAccountId: mongoose.Types.ObjectId;
  toAccountId: mongoose.Types.ObjectId;
  amount: mongoose.Types.Decimal128;
  entries?: IJournalSubEntry[];
  description?: string;
  createdAt: Date;
}

const JournalEntrySchema = new Schema<IJournalEntry>(
  {
    transactionId: { type: String, required: true, unique: true, index: true },
    type: {
      type: String,
      required: true,
      enum: ["DEPOSIT", "WITHDRAWAL", "TRANSFER", "FEE", "ESCROW_TRADE"],
    },
    currency: { type: String, required: true, enum: ["USDT", "USDC"] },
    fromAccountId: { type: Schema.Types.ObjectId, ref: "LedgerAccount", required: true },
    toAccountId: { type: Schema.Types.ObjectId, ref: "LedgerAccount", required: true },
    amount: { type: Schema.Types.Decimal128, required: true },
    entries: [
      {
        accountId: { type: Schema.Types.ObjectId, ref: "LedgerAccount", required: true },
        debit: { type: Schema.Types.Decimal128, required: true },
        credit: { type: Schema.Types.Decimal128, required: true },
      },
    ],
    description: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const LedgerAccount =
  mongoose.models.LedgerAccount || mongoose.model<ILedgerAccount>("LedgerAccount", LedgerAccountSchema);

export const JournalEntry =
  mongoose.models.JournalEntry || mongoose.model<IJournalEntry>("JournalEntry", JournalEntrySchema);
