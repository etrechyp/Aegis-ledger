import mongoose, { Schema, Document, models, model } from "mongoose";

export interface ITransaction extends Document {
  userId: string;
  type: "DEPOSIT" | "WITHDRAWAL" | "SWEEP";
  currency: string;
  amount: number;
  txHash?: string;
  status: "PENDING" | "CONFIRMED" | "FAILED";
  fromAddress?: string;
  toAddress?: string;
  createdAt: Date;
}

const TransactionSchema = new Schema<ITransaction>(
  {
    userId: { type: String, required: true, index: true },
    type: { type: String, enum: ["DEPOSIT", "WITHDRAWAL", "SWEEP"], required: true },
    currency: { type: String, required: true },
    amount: { type: Number, required: true },
    txHash: { type: String, default: null, unique: true, sparse: true },
    status: { type: String, enum: ["PENDING", "CONFIRMED", "FAILED"], default: "CONFIRMED" },
    fromAddress: { type: String, default: null },
    toAddress: { type: String, default: null },
  },
  { timestamps: true }
);

export default models.Transaction || model<ITransaction>("Transaction", TransactionSchema);
