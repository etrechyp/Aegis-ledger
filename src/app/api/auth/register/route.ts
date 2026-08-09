import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import { deriveUserDepositAddress } from "@/lib/crypto";
import { addWalletToAlchemyWebhook } from "@/lib/alchemy";

const RESERVED_USERNAMES = [
  "admin", "god", "support", "root", "system", "moderator", "api", "null", "undefined", "aegis", "lootia", "help", "official"
];

function isSequentialPassword(pwd: string): boolean {
  const sequences = ["12345", "23456", "34567", "45678", "56789", "qwerty", "asdfgh", "abcdef", "zxcvbn"];
  const lower = pwd.toLowerCase();
  return sequences.some((seq) => lower.includes(seq));
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, name, email, password, honeypot } = body;

    // Honeypot anti-bot
    if (honeypot) {
      return NextResponse.json({ message: "Usuario creado exitosamente" }, { status: 201 });
    }

    if (!username || !name || !email || !password) {
      return NextResponse.json({ errorCode: "ERR_MISSING_FIELDS" }, { status: 400 });
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    // Validaciones Username
    if (cleanUsername.length < 3 || cleanUsername.length > 20) {
      return NextResponse.json({ errorCode: "ERR_USERNAME_LENGTH" }, { status: 400 });
    }

    if (!/^[a-z0-9_]+$/.test(cleanUsername)) {
      return NextResponse.json({ errorCode: "ERR_USERNAME_FORMAT" }, { status: 400 });
    }

    if (RESERVED_USERNAMES.includes(cleanUsername)) {
      return NextResponse.json({ errorCode: "ERR_USERNAME_RESERVED" }, { status: 400 });
    }

    // Validación Email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json({ errorCode: "ERR_INVALID_EMAIL" }, { status: 400 });
    }

    // Validación Contraseña
    if (password.length < 8) {
      return NextResponse.json({ errorCode: "ERR_PASSWORD_LENGTH" }, { status: 400 });
    }

    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSymbol = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

    if (!hasUppercase || !hasLowercase || !hasNumber || !hasSymbol) {
      return NextResponse.json({ errorCode: "ERR_PASSWORD_COMPLEXITY" }, { status: 400 });
    }

    if (isSequentialPassword(password)) {
      return NextResponse.json({ errorCode: "ERR_PASSWORD_SEQUENTIAL" }, { status: 400 });
    }

    await dbConnect();

    const existingUser = await User.findOne({
      $or: [{ email: cleanEmail }, { username: cleanUsername }],
    });

    if (existingUser) {
      if (existingUser.email === cleanEmail) {
        return NextResponse.json({ errorCode: "ERR_EMAIL_EXISTS" }, { status: 400 });
      }
      if (existingUser.username === cleanUsername) {
        return NextResponse.json({ errorCode: "ERR_USERNAME_EXISTS" }, { status: 400 });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // Obtención del índice del último usuario para derivar wallet secuencial
    const lastUser = await User.findOne({}, { depositIndex: 1 }).sort({ depositIndex: -1 }).lean();
    const depositIndex = lastUser && typeof lastUser.depositIndex === "number" ? lastUser.depositIndex + 1 : 0;

    const xpub = process.env.NEXT_PUBLIC_MASTER_XPUB || process.env.MASTER_XPUB || "";
    let depositAddress = "";

    if (xpub) {
      try {
        depositAddress = deriveUserDepositAddress(xpub, depositIndex);
      } catch (err: any) {
        console.error("Error al derivar dirección en registro:", err.message);
      }
    } else {
      console.warn("ADVERTENCIA: No hay xPub configurada en las variables de entorno.");
    }

    const newDbUser = await User.create({
      username: cleanUsername,
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      role: "user",
      kyc: { status: "none", isVerified: false },
      ban: { isBanned: false, reason: "" },
      twoFactorEnabled: false,
      depositIndex,
      depositAddress,
    });

    // Registrar la dirección en Alchemy sin bloquear el registro si llega a fallar la API externa
    if (depositAddress) {
      try {
        await addWalletToAlchemyWebhook(depositAddress);
      } catch (alchemyErr: any) {
        console.error("[Alchemy Error no bloqueante]:", alchemyErr.message);
      }
    }

    return NextResponse.json(
      { message: "Usuario creado exitosamente", userId: newDbUser._id, depositAddress },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error crítico en /api/auth/register:", error);
    return NextResponse.json(
      { error: "Error interno del servidor", details: error.message },
      { status: 500 }
    );
  }
}
