import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/db";
import FeeConfig from "@/models/FeeConfig";
import { LedgerAccount } from "@/models/Ledger";
import User from "@/models/User";
import { parseDecimal128 } from "@/lib/ledger";

const DEFAULT_FEES = {
  minWithdrawalUsd: 20.0,
  withdrawalFeePercent: 5.0,
  currenciesFeePercent: 1.5,
  itemsFeePercent: 2.5,
  accountsFeePercent: 5.0,
  giftCardsFeePercent: 3.0,
  p2pEscrowFeePercent: 1.0,
  updatedBy: "system",
};

export async function GET() {
  try {
    await connectDB();
    let fees = await FeeConfig.findOne().lean();

    if (!fees) {
      fees = await FeeConfig.create(DEFAULT_FEES);
    }

    let feeRevenueUsd = 0;
    const feeAccount = await LedgerAccount.findOne({
      accountType: { $in: ["PLATFORM_FEE", "FEE_REVENUE"] },
    }).lean();

    if (feeAccount) {
      feeRevenueUsd = parseDecimal128(feeAccount.balance).toNumber();
    }

    return NextResponse.json({
      success: true,
      fees,
      feeRevenueUsd,
    });
  } catch (error: any) {
    console.error("Error GET /api/admin/fees:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Error al consultar las tarifas.",
        error: error.message,
      },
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
        {
          success: false,
          message: "Acceso denegado: Se requieren permisos de Founder.",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const updatedData = {
      minWithdrawalUsd: Math.max(0, Number(body.minWithdrawalUsd) || 0),
      withdrawalFeePercent: Math.max(0, Number(body.withdrawalFeePercent) || 0),
      currenciesFeePercent: Math.max(0, Number(body.currenciesFeePercent) || 0),
      itemsFeePercent: Math.max(0, Number(body.itemsFeePercent) || 0),
      accountsFeePercent: Math.max(0, Number(body.accountsFeePercent) || 0),
      giftCardsFeePercent: Math.max(0, Number(body.giftCardsFeePercent) || 0),
      p2pEscrowFeePercent: Math.max(0, Number(body.p2pEscrowFeePercent) || 0),
      updatedBy: user.email || user.id || "founder",
    };

    await connectDB();

    const updatedConfig = await FeeConfig.findOneAndUpdate(
      {},
      { $set: updatedData },
      { new: true, upsert: true, runValidators: true }
    );

    return NextResponse.json({
      success: true,
      message: "Tarifas actualizadas correctamente.",
      fees: updatedConfig,
    });
  } catch (error: any) {
    console.error("Error PUT /api/admin/fees:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Error interno al actualizar las tarifas.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const session = await auth();
    const user = session?.user as any;

    if (!user || user.role !== "founder") {
      return NextResponse.json(
        {
          success: false,
          message: "Acceso denegado: Se requieren permisos de Founder.",
        },
        { status: 403 }
      );
    }

    await connectDB();

    const feeAccount = await LedgerAccount.findOne({
      accountType: { $in: ["PLATFORM_FEE", "FEE_REVENUE"] },
    });

    if (!feeAccount) {
      return NextResponse.json(
        { success: false, message: "No existe cuenta de comisiones acumuladas." },
        { status: 400 }
      );
    }

    const currentBalance = parseDecimal128(feeAccount.balance).toNumber();
    if (currentBalance <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "No hay comisiones acumuladas disponibles para canjear.",
        },
        { status: 400 }
      );
    }

    // Descontar del Ledger de comisiones
    feeAccount.balance = "0.00" as any;
    await feeAccount.save();

    // Acreditar la cuenta Founder
    await User.findByIdAndUpdate(user.id, {
      $inc: { balance: currentBalance },
    });

    return NextResponse.json({
      success: true,
      message: `¡Ganancias canjeadas con éxito! $${currentBalance.toFixed(2)} USD transferidos a tu balance.`,
      redeemedAmount: currentBalance,
      feeRevenueUsd: 0,
    });
  } catch (error: any) {
    console.error("Error POST /api/admin/fees (Redeem):", error);
    return NextResponse.json(
      {
        success: false,
        message: "Error al procesar la liquidación de comisiones.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}
