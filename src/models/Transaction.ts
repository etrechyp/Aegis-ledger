import mongoose, { Schema, Document, models, model } from "mongoose";

export interface ITransaction extends Document {
  userId: string;
  type: "DEPOSIT" | "WITHDRAWAL" | "SWEEP";
  currency: "USDT" | "USDC";
  amount: mongoose.Types.Decimal128;
  txHash?: string;
  status: "PENDING" | "CONFIRMED" | "FAILED";
  fromAddress?: string;
  toAddress?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TransactionSchema = new Schema<ITransaction>(
  {
    userId: { type: String, required: true, index: true },
    type: { type: String, enum: ["DEPOSIT", "WITHDRAWAL", "SWEEP"], required: true },
    currency: { type: String, enum: ["USDT", "USDC"], required: true },
    amount: { type: Schema.Types.Decimal128, required: true },
    txHash: { type: String, default: null, unique: true, sparse: true },
    status: { type: String, enum: ["PENDING", "CONFIRMED", "FAILED"], default: "CONFIRMED" },
    fromAddress: { type: String, default: null },
    toAddress: { type: String, default: null },
  },
  { timestamps: true }
);

export default models.Transaction || model<ITransaction>("Transaction", TransactionSchema);
