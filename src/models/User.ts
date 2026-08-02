import mongoose, { Schema, Document, models, model } from "mongoose";

export interface IUser extends Document {
  username: string;
  name: string;
  email: string;
  password?: string;
  phone?: string;
  depositIndex: number;
  depositAddress: string;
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
    depositIndex: { type: Number, required: true },
    depositAddress: { type: String, required: true },
  },
  { timestamps: true }
);

export default models.User || model<IUser>("User", UserSchema);
