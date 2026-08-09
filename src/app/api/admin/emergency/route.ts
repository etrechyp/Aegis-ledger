import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/db";
import SystemState from "@/models/SystemState";
import User from "@/models/User";
import { sweepUserWallet, getSupportedTokens } from "@/lib/sweeper";
import { deriveUserPrivateKey } from "@/lib/crypto";

const DEFAULT_STATE = {
  key: "global_system_state",
  emergencyPaused: false,
  pauseReason: "",
  updatedBy: "system",
};

export async function GET() {
  try {
    await connectDB();
    let state = await SystemState.findOne({ key: "global_system_state" }).lean();

    if (!state) {
      state = await SystemState.create(DEFAULT_STATE);
    }

    return NextResponse.json({
      success: true,
      state,
    });
  } catch (error: any) {
    console.error("Error GET /api/admin/emergency:", error);
    return NextResponse.json(
      { success: false, message: "Error al consultar estado de emergencia.", error: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const session = await auth();
    const user = session?.user as any;

    if (!user || user.role !== "founder") {
      return NextResponse.json(
        { success: false, message: "Acceso denegado: Se requieren privilegios de Founder." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { emergencyPaused, pauseReason } = body;

    const updatedData = {
      key: "global_system_state",
      emergencyPaused: Boolean(emergencyPaused),
      pauseReason: String(pauseReason || "").trim(),
      updatedBy: user.email || user.id || "founder",
    };

    await connectDB();

    const updatedState = await SystemState.findOneAndUpdate(
      { key: "global_system_state" },
      { $set: updatedData },
      { new: true, upsert: true, runValidators: true }
    );

    return NextResponse.json({
      success: true,
      message: emergencyPaused ? "¡Sistema pausado por emergencia exitosamente!" : "¡Sistema reanudado y operando con normalidad!",
      state: updatedState,
    });
  } catch (error: any) {
    console.error("Error PUT /api/admin/emergency:", error);
    return NextResponse.json(
      { success: false, message: "Error interno al actualizar el estado de emergencia.", error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    const user = session?.user as any;

    if (!user || user.role !== "founder") {
      return NextResponse.json(
        { success: false, message: "Acceso denegado: Se requieren privilegios de Founder." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { action, targetUserId, depositIndex } = body;

    if (action !== "emergency_sweep") {
      return NextResponse.json(
        { success: false, message: "Acción no válida enviada al endpoint de emergencia." },
        { status: 400 }
      );
    }

    await connectDB();

    const rpcUrl = process.env.BSC_RPC_URL;
    const treasuryWallet = process.env.TREASURY_WALLET_ADDRESS;
    const gasPayerPrivateKey = process.env.GAS_STATION_PRIVATE_KEY || process.env.TREASURY_PRIVATE_KEY;
    const tokens = getSupportedTokens();

    if (tokens.length === 0 || !rpcUrl || !treasuryWallet || !gasPayerPrivateKey) {
      return NextResponse.json(
        { success: false, message: "Faltan variables de entorno requeridas para el barrido de emergencia." },
        { status: 500 }
      );
    }

    let filter: any = {};
    if (targetUserId) {
      filter._id = targetUserId;
    } else if (depositIndex !== undefined && depositIndex !== null) {
      filter.depositIndex = depositIndex;
    } else {
      filter.depositIndex = { $exists: true, $ne: null };
    }

    const targetUsers = await User.find(filter);
    const sweepResults = [];

    for (const u of targetUsers) {
      try {
        if (typeof u.depositIndex !== "number") {
          continue;
        }

        const userPrivateKey = deriveUserPrivateKey(u.depositIndex);

        const sweptTokens = await sweepUserWallet({
          depositWalletPrivateKey: userPrivateKey,
          treasuryWalletAddress: treasuryWallet,
          gasPayerPrivateKey,
          rpcUrl,
          tokens,
          minThreshold: 0,
          ignoreThreshold: true,
        });

        if (sweptTokens.length > 0) {
          sweepResults.push({
            userId: u._id,
            username: u.username,
            depositAddress: u.depositAddress,
            sweptTokens,
          });
        }
      } catch (err: any) {
        console.error(`[Emergency Sweep Error] User ${u._id}:`, err.message);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Barrido TOTAL de emergencia completado. Billeteras procesadas: ${sweepResults.length}`,
      sweptCount: sweepResults.length,
      details: sweepResults,
    });
  } catch (error: any) {
    console.error("Error POST /api/admin/emergency:", error);
    return NextResponse.json(
      { success: false, message: "Error al ejecutar el barrido de emergencia.", error: error.message },
      { status: 500 }
    );
  }
}
