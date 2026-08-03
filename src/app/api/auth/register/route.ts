import { NextResponse } from "next/server";
import clientPromise from "@/lib/db/mongoClient";
import bcrypt from "bcryptjs";
import { deriveUserDepositAddress } from "@/lib/crypto";

const RESERVED_USERNAMES = [
  "admin", "god", "support", "root", "system", "moderator", 
  "api", "null", "undefined", "aegis", "lootia", "help", "official"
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

    const client = await clientPromise;
    const db = client.db();

    const existingUser = await db.collection("users").findOne({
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

    const hashedPassword = await bcrypt.hash(password, 10);
    const userCount = await db.collection("users").countDocuments();
    const depositIndex = userCount;

    const xpub = process.env.MASTER_XPUB || "";
    let depositAddress = "";

    if (xpub) {
      try {
        depositAddress = deriveUserDepositAddress(xpub, depositIndex);
      } catch (err) {
        console.error("Error al derivar dirección en registro:", err);
      }
    }

    const result = await db.collection("users").insertOne({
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
      emailVerified: null,
      image: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return NextResponse.json(
      { message: "Usuario creado exitosamente", userId: result.insertedId, depositAddress },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: "Error interno del servidor", details: error.message },
      { status: 500 }
    );
  }
}
