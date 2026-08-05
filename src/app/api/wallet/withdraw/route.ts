import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { processWithdrawal } from "@/lib/withdrawal";

export async function POST(req: Request) {
  try {
    await dbConnect();
    const body = await req.json();

    const { userId, currency, tokenContractAddress, toAddress, amount, feeAmount } = body;

    if (!userId || !currency || !tokenContractAddress || !toAddress || !amount) {
      return NextResponse.json({ error: "Faltan parámetros obligatorios para el retiro." }, { status: 400 });
    }

    const privateKey = process.env.TREASURY_PRIVATE_KEY;
    const rpcUrl = process.env.BSC_RPC_URL;

    if (!privateKey || !rpcUrl) {
      return NextResponse.json(
        { error: "Variables de entorno de Blockchain no configuradas en el servidor." },
        { status: 500 }
      );
    }

    const result = await processWithdrawal({
      userId,
      currency,
      tokenContractAddress,
      toAddress,
      amount,
      feeAmount: feeAmount || 0,
      privateKey,
      rpcUrl,
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    console.error("Error procesando retiro:", error);
    return NextResponse.json({ error: error.message || "Error interno al procesar el retiro." }, { status: 400 });
  }
}
