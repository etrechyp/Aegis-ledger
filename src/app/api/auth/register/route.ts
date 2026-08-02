import { NextResponse } from "next/server";
import clientPromise from "@/lib/db/mongoClient";
import bcrypt from "bcryptjs";
import { deriveUserDepositAddress } from "@/lib/crypto";

export async function POST(request: Request) {
  try {
    const { username, name, email, password } = await request.json();

    if (!username || !name || !email || !password) {
      return NextResponse.json(
        { error: "Faltan datos obligatorios" },
        { status: 400 }
      );
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    const client = await clientPromise;
    const db = client.db();

    // Validar si el email o el username ya están en uso
    const existingUser = await db.collection("users").findOne({
      $or: [{ email: cleanEmail }, { username: cleanUsername }],
    });

    if (existingUser) {
      if (existingUser.email === cleanEmail) {
        return NextResponse.json(
          { error: "El correo electrónico ya está registrado" },
          { status: 400 }
        );
      }
      if (existingUser.username === cleanUsername) {
        return NextResponse.json(
          { error: "El nombre de usuario ya está en uso" },
          { status: 400 }
        );
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Obtener número actual para índice secuencial
    const userCount = await db.collection("users").countDocuments();
    const depositIndex = userCount;

    // Derivar la dirección de depósito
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
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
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
