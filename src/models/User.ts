import mongoose, { Schema, Document, models, model, Types } from "mongoose";

export type UserRole = "founder" | "co-founder" | "admin" | "user";
export type KycStatus = "none" | "pending" | "approved" | "rejected";

export interface IBanInfo {
  isBanned: boolean;
  reason?: string;
  bannedAt?: Date;
  bannedBy?: Types.ObjectId;
}

export interface IKycInfo {
  status: KycStatus;
  isVerified: boolean;
  submittedAt?: Date;
  verifiedAt?: Date;
  rejectionReason?: string;
}

export interface IUser extends Document {
  username: string;
  name: string;
  email: string;
  password?: string;
  phone?: string;
  role: UserRole;
  depositIndex: number;
  depositAddress: string;

  // Seguridad y Verificación
  kyc: IKycInfo;
  ban: IBanInfo;
  twoFactorEnabled: boolean;
  twoFactorSecret?: string;

  // Auditoría
  lastLoginAt?: Date;
  lastLoginIp?: string;

  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    phone: { type: String, default: "" },
    role: {
      type: String,
      enum: ["founder", "co-founder", "admin", "user"],
      default: "user",
      required: true,
    },
    depositIndex: { type: Number, required: true },
    depositAddress: { type: String, required: true },

    // KYC
    kyc: {
      status: {
        type: String,
        enum: ["none", "pending", "approved", "rejected"],
        default: "none",
      },
      isVerified: { type: Boolean, default: false },
      submittedAt: { type: Date },
      verifiedAt: { type: Date },
      rejectionReason: { type: String, default: "" },
    },

    // Baneo
    ban: {
      isBanned: { type: Boolean, default: false },
      reason: { type: String, default: "" },
      bannedAt: { type: Date },
      bannedBy: { type: Schema.Types.ObjectId, ref: "User" },
    },

    // 2FA & Auditoría
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String },
    lastLoginAt: { type: Date },
    lastLoginIp: { type: String },
  },
  { timestamps: true }
);

// ÍNDICE ÚNICO PARCIAL: Garantiza a nivel DB que solo exista 1 usuario con rol "founder"
UserSchema.index(
  { role: 1 },
  { unique: true, partialFilterExpression: { role: "founder" } }
);

export default models.User || model<IUser>("User", UserSchema);
