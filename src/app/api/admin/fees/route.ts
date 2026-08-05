import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/db";
import FeeConfig from "@/models/FeeConfig";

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

    return NextResponse.json({
      success: true,
      fees,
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
    const {
      minWithdrawalUsd,
      withdrawalFeePercent,
      currenciesFeePercent,
      itemsFeePercent,
      accountsFeePercent,
      giftCardsFeePercent,
      p2pEscrowFeePercent,
    } = body;

    const updatedData = {
      minWithdrawalUsd: Math.max(0, Number(minWithdrawalUsd) || 0),
      withdrawalFeePercent: Math.max(0, Number(withdrawalFeePercent) || 0),
      currenciesFeePercent: Math.max(0, Number(currenciesFeePercent) || 0),
      itemsFeePercent: Math.max(0, Number(itemsFeePercent) || 0),
      accountsFeePercent: Math.max(0, Number(accountsFeePercent) || 0),
      giftCardsFeePercent: Math.max(0, Number(giftCardsFeePercent) || 0),
      p2pEscrowFeePercent: Math.max(0, Number(p2pEscrowFeePercent) || 0),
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
