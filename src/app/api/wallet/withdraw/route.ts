import { NextResponse } from "next/server";
import { processWithdrawal } from "@/lib/withdrawal";

// Direcciones de contratos en BSC Mainnet
const TOKENS: Record<string, string> = {
  USDT: "0x55d398326f99059ff775485246999027b3197955",
  USDC: "0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d",
};

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, currency, toAddress, amount } = body;

    if (!userId || !currency || !toAddress || !amount) {
      return NextResponse.json({ error: "Faltan parámetros obligatorios" }, { status: 400 });
    }

    if (!TOKENS[currency]) {
      return NextResponse.json({ error: "Moneda no soportada" }, { status: 400 });
    }

    const tokenContractAddress = TOKENS[currency];
    const rpcUrl = process.env.BSC_RPC_URL || "https://bsc-dataseed.binance.org/";
    const privateKey = process.env.HOT_WALLET_PRIVATE_KEY || "";

    if (!privateKey) {
      return NextResponse.json({ error: "Configuración de billetera caliente ausente en el servidor" }, { status: 500 });
    }

    // Ejecutar el retiro
    const result = await processWithdrawal({
      userId,
      currency,
      tokenContractAddress,
      toAddress,
      amount: Number(amount),
      privateKey,
      rpcUrl,
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    console.error("Error en la API de retiros:", error);
    return NextResponse.json({ error: error.message || "Error interno al procesar el retiro" }, { status: 500 });
  }
}
