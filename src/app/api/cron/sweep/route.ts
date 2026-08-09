import { NextResponse } from "next/server";
import { auth } from "@/auth";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { sweepUserWallet, getSupportedTokens } from "@/lib/sweeper";
import { deriveUserPrivateKey } from "@/lib/crypto";

async function runSweeperProcess(ignoreThreshold = false) {
  const rpcUrl = process.env.BSC_RPC_URL;
  const treasuryWallet = process.env.TREASURY_WALLET_ADDRESS;
  const gasPayerPrivateKey = process.env.GAS_STATION_PRIVATE_KEY || process.env.TREASURY_PRIVATE_KEY;
  const tokens = getSupportedTokens();

  if (tokens.length === 0 || !rpcUrl || !treasuryWallet || !gasPayerPrivateKey) {
    throw new Error("Faltan variables de entorno requeridas para el barrido de tokens.");
  }

  const users = await User.find({
    depositIndex: { $exists: true, $ne: null },
  });

  const sweepResults = [];

  for (const user of users) {
    try {
      const userPrivateKey = deriveUserPrivateKey(user.depositIndex);

      const tokenStatusList = await sweepUserWallet({
        depositWalletPrivateKey: userPrivateKey,
        treasuryWalletAddress: treasuryWallet,
        gasPayerPrivateKey,
        rpcUrl,
        tokens,
        minThreshold: 1,
        ignoreThreshold,
      });

      const sweptTokens = tokenStatusList.filter((t) => t.swept);

      sweepResults.push({
        userId: user._id,
        username: user.username,
        depositAddress: user.depositAddress,
        tokenStatuses: tokenStatusList,
        swept: sweptTokens.length > 0,
      });
    } catch (err: any) {
      console.error(`[Cron Sweeper Error] User ${user._id} (${user.username}):`, err.message);
      sweepResults.push({
        userId: user._id,
        username: user.username,
        error: err.message,
      });
    }
  }

  return sweepResults;
}

export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    await dbConnect();
    const results = await runSweeperProcess(false);
    const totalSwept = results.filter((r) => r.swept).length;

    return NextResponse.json({
      success: true,
      scannedWallets: results.length,
      sweptCount: totalSwept,
      details: results,
    });
  } catch (error: any) {
    console.error("[Cron Sweeper Critical Error]:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST() {
  try {
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    if (!session || userRole !== "founder") {
      return NextResponse.json(
        { success: false, message: "No autorizado. Se requieren permisos de Founder." },
        { status: 403 }
      );
    }

    await dbConnect();
    const results = await runSweeperProcess(false);
    const totalSwept = results.filter((r) => r.swept).length;

    return NextResponse.json({
      success: true,
      message: `Barrido ejecuto. Billeteras con barrido efectivo: ${totalSwept} de ${results.length} escaneadas.`,
      scannedWallets: results.length,
      sweptCount: totalSwept,
      details: results,
    });
  } catch (error: any) {
    console.error("[Manual Sweeper Error]:", error.message);
    return NextResponse.json(
      { success: false, message: error.message || "Error al ejecutar el barrido manual." },
      { status: 500 }
    );
  }
}
