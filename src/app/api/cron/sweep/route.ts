import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { sweepDepositWallet } from "@/lib/sweeper";

export async function GET(req: Request) {
  // Verificación de seguridad para evitar invocaciones no autorizadas
  const authHeader = req.headers.get("authorization");
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    await dbConnect();

    const usdtAddress = process.env.NEXT_PUBLIC_USDT_CONTRACT_ADDRESS;
    const rpcUrl = process.env.BSC_RPC_URL;
    const treasuryWallet = process.env.TREASURY_WALLET_ADDRESS;
    const gasPayerPrivateKey = process.env.GAS_STATION_PRIVATE_KEY || process.env.TREASURY_PRIVATE_KEY;

    if (!usdtAddress || !rpcUrl || !treasuryWallet || !gasPayerPrivateKey) {
      return NextResponse.json({ error: "Faltan variables de entorno requeridas" }, { status: 500 });
    }

    // Obtener todos los usuarios con claves de depósito registradas
    const users = await User.find({
      $or: [
        { depositPrivateKey: { $exists: true, $ne: "" } },
        { depositWalletPrivateKey: { $exists: true, $ne: "" } },
      ],
    });

    const sweepResults = [];

    for (const user of users) {
      const userPrivateKey = user.depositPrivateKey || user.depositWalletPrivateKey;
      if (!userPrivateKey) continue;

      try {
        const result = await sweepDepositWallet({
          depositWalletPrivateKey: userPrivateKey,
          treasuryWalletAddress: treasuryWallet,
          tokenContractAddress: usdtAddress,
          gasPayerPrivateKey,
          rpcUrl,
          minThresholdUsd: 5, // Barre cualquier acumulado que haya alcanzado $5 USDT
        });

        if (result.swept) {
          sweepResults.push({ userId: user._id, amount: result.amount, txHash: result.txHash });
        }
      } catch (err: any) {
        console.error(`[Cron Sweeper Error] User ${user._id}:`, err.message);
      }
    }

    return NextResponse.json({
      success: true,
      sweptCount: sweepResults.length,
      details: sweepResults,
    });
  } catch (error: any) {
    console.error("[Cron Sweeper Critical Error]:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
