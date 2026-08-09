import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Transaction from "@/models/Transaction";
import { Types } from "mongoose";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ success: false, error: "userId requerido" }, { status: 400 });
    }

    await dbConnect();

    const isObjectId = Types.ObjectId.isValid(userId);
    const transactions = await Transaction.find({
      $or: [
        { userId: userId },
        ...(isObjectId ? [{ userId: new Types.ObjectId(userId) }] : []),
      ],
    })
      .sort({ createdAt: -1 })
      .limit(50);

    const formattedTx = transactions
      .filter((tx) => {
        const amt = Number(tx.amount || 0);
        // Filtrar micro-transacciones/dust (menores a $0.001 USD)
        return amt >= 0.001;
      })
      .map((tx) => {
        const statusLower = String(tx.status || "").toLowerCase();
        let mappedStatus = statusLower;
        if (["confirmed", "executed", "completed", "success"].includes(statusLower)) {
          mappedStatus = "completed";
        } else if (["pending", "processing"].includes(statusLower)) {
          mappedStatus = "pending";
        }

        const rawType = String(tx.type || "").toUpperCase();
        const mappedType = rawType.includes("WITHDRAW") ? "WITHDRAWAL" : "DEPOSIT";

        return {
          id: tx._id.toString(),
          type: mappedType,
          currency: tx.currency || "USDT",
          amount: tx.amount ? tx.amount.toString() : "0.00",
          hash: tx.txHash || tx.hash || null,
          status: mappedStatus,
          date: tx.createdAt ? new Date(tx.createdAt).toISOString() : new Date().toISOString(),
        };
      });

    return NextResponse.json({
      success: true,
      transactions: formattedTx,
    });
  } catch (error: any) {
    console.error("Error al obtener transacciones:", error);
    return NextResponse.json({ success: true, transactions: [] });
  }
}
