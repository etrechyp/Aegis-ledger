import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { LedgerAccount } from "@/models/Ledger";

export async function GET(req: Request) {
  try {
    await dbConnect();
    
    // Extraer el userId (por simplicidad lo leemos de los headers o query params por ahora)
    const url = new URL(req.url);
    const userId = url.searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "UserId no proporcionado" }, { status: 400 });
    }

    // Buscar todas las cuentas de tipo USER_BALANCE para este usuario
    const accounts = await LedgerAccount.find({
      userId,
      accountType: "USER_BALANCE",
    });

    const balances = accounts.map((acc) => ({
      currency: acc.currency,
      balance: acc.balance,
      updatedAt: acc.updatedAt,
    }));

    return NextResponse.json({ success: true, balances });
  } catch (error: any) {
    console.error("Error obteniendo balances:", error);
    return NextResponse.json({ error: error.message || "Error interno del servidor" }, { status: 500 });
  }
}
