import mongoose, { Schema, Document, models, model } from "mongoose";

export interface ITransaction extends Document {
  userId: string;
  type: "DEPOSIT" | "WITHDRAWAL";
  currency: string;
  amount: number;
  txHash?: string;
  status: "PENDING" | "CONFIRMED" | "FAILED";
  createdAt: Date;
}

const TransactionSchema = new Schema<ITransaction>(
  {
    userId: { type: String, required: true, index: true },
    type: { type: String, enum: ["DEPOSIT", "WITHDRAWAL"], required: true },
    currency: { type: String, required: true },
    amount: { type: Number, required: true },
    txHash: { type: String, default: null },
    status: { type: String, enum: ["PENDING", "CONFIRMED", "FAILED"], default: "CONFIRMED" },
  },
  { timestamps: true }
);

export default models.Transaction || model<ITransaction>("Transaction", TransactionSchema);
