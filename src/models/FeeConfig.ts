import mongoose, { Schema, model, models } from "mongoose";

const FeeConfigSchema = new Schema(
  {
    minWithdrawalUsd: { type: Number, required: true, default: 20.0 },
    withdrawalFeePercent: { type: Number, required: true, default: 5.0 },
    currenciesFeePercent: { type: Number, required: true, default: 1.5 },
    itemsFeePercent: { type: Number, required: true, default: 2.5 },
    accountsFeePercent: { type: Number, required: true, default: 5.0 },
    giftCardsFeePercent: { type: Number, required: true, default: 3.0 },
    p2pEscrowFeePercent: { type: Number, required: true, default: 1.0 },
    updatedBy: { type: String, default: "system" },
  },
  { timestamps: true }
);

const FeeConfig = models.FeeConfig || model("FeeConfig", FeeConfigSchema);

export default FeeConfig;
