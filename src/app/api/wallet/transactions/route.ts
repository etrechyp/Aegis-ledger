import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Transaction from "@/models/Transaction";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ success: false, error: "userId requerido" }, { status: 400 });
    }

    await dbConnect();

    const transactions = await Transaction.find({ userId })
      .sort({ createdAt: -1 })
      .limit(50);

    const formattedTx = transactions.map((tx) => {
      const statusLower = String(tx.status || "").toLowerCase();
      const mappedStatus = statusLower === "confirmed" ? "completed" : statusLower;

      return {
        id: tx._id.toString(),
        type: tx.type,
        currency: tx.currency,
        amount: tx.amount ? tx.amount.toString() : "0.00",
        hash: tx.txHash || null,
        status: mappedStatus,
        date: new Date(tx.createdAt).toLocaleString("es-ES"),
      };
    });

    return NextResponse.json({
      success: true,
      transactions: formattedTx,
    });
  } catch (error: any) {
    return NextResponse.json({ success: true, transactions: [] });
  }
}
