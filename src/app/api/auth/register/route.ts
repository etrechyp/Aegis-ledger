import { NextResponse } from "next/server";
import clientPromise from "@/lib/db/mongoClient";
import bcrypt from "bcryptjs";
import { deriveUserDepositAddress } from "@/lib/crypto";

export async function POST(request: Request) {
  try {
    const { name, email, password } = await request.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Faltan datos obligatorios" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db();
    
    const existingUser = await db.collection("users").findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { error: "El correo electrónico ya está registrado" },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Obtener el número actual de usuarios para usarlo como índice secuencial único
    const userCount = await db.collection("users").countDocuments();
    const depositIndex = userCount;

    // Derivar la dirección única usando MASTER_XPUB del .env.local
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
      name,
      email,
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
