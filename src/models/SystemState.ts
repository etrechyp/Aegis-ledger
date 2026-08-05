import mongoose, { Schema, model, models } from "mongoose";

const SystemStateSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "global_system_state" },
    emergencyPaused: { type: Boolean, required: true, default: false },
    pauseReason: { type: String, default: "" },
    updatedBy: { type: String, default: "system" },
  },
  { timestamps: true }
);

const SystemState = models.SystemState || model("SystemState", SystemStateSchema);

export default SystemState;
