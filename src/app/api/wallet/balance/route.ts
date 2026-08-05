import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { LedgerAccount } from "@/models/Ledger";
import { parseDecimal128 } from "@/lib/ledger";

export async function GET(req: Request) {
  try {
    await dbConnect();

    const url = new URL(req.url);
    const userId = url.searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "UserId no proporcionado" }, { status: 400 });
    }

    const accounts = await LedgerAccount.find({
      userId,
      accountType: "USER_BALANCE",
    });

    const balances = accounts.map((acc) => ({
      currency: acc.currency,
      balance: parseDecimal128(acc.balance).toFixed(2),
      rawBalance: acc.balance.toString(),
      updatedAt: acc.updatedAt,
    }));

    return NextResponse.json({ success: true, balances });
  } catch (error: any) {
    console.error("Error obteniendo balances:", error);
    return NextResponse.json({ error: error.message || "Error interno del servidor" }, { status: 500 });
  }
}
