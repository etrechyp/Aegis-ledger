import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { processWithdrawal } from "@/lib/withdrawal";
import FeeConfig from "@/models/FeeConfig";
import { checkIfSystemPaused } from "@/lib/checkEmergency";

const BSC_TOKENS: Record<string, string> = {
  USDT: process.env.NEXT_PUBLIC_USDT_CONTRACT_ADDRESS || "0x55d398326f99059fF775485246999027B3197955",
  USDC: process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS || "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",
};

export async function POST(req: Request) {
  try {
    await dbConnect();

    // 1. Validar si el Switch de Emergencia está activo
    const emergency = await checkIfSystemPaused();
    if (emergency.isPaused) {
      return NextResponse.json(
        { 
          success: false, 
          error: `[SISTEMA PAUSADO POR EMERGENCIA] ${emergency.reason}` 
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { userId, currency, toAddress, amount } = body;

    if (!userId || !currency || !toAddress || !amount) {
      return NextResponse.json({ error: "Faltan parámetros obligatorios para el retiro." }, { status: 400 });
    }

    const tokenContractAddress = BSC_TOKENS[currency];
    if (!tokenContractAddress) {
      return NextResponse.json({ error: "Moneda de retiro no soportada." }, { status: 400 });
    }

    const feeDoc = await FeeConfig.findOne().lean();
    const minWithdrawalUsd = feeDoc?.minWithdrawalUsd ?? 20.0;
    const withdrawalFeePercent = feeDoc?.withdrawalFeePercent ?? 5.0;

    const numericAmount = Number(amount);
    if (isNaN(numericAmount) || numericAmount < minWithdrawalUsd) {
      return NextResponse.json(
        { error: `El monto mínimo de retiro es de $${minWithdrawalUsd.toFixed(2)} USD.` },
        { status: 400 }
      );
    }

    const feeAmount = (numericAmount * withdrawalFeePercent) / 100;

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
      amount: numericAmount,
      feeAmount,
      privateKey,
      rpcUrl,
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    console.error("Error procesando retiro:", error);
    return NextResponse.json({ error: error.message || "Error interno al procesar el retiro." }, { status: 400 });
  }
}
