import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/db";
import FeeConfig from "@/models/FeeConfig";
import { LedgerAccount } from "@/models/Ledger";
import { parseDecimal128, getOrCreateAccount, recordDoubleEntryTransaction } from "@/lib/ledger";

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
    const feeAccounts = await LedgerAccount.find({
      accountType: { $in: ["FEE_REVENUE", "SYSTEM_FEES"] },
    }).lean();

    if (feeAccounts && feeAccounts.length > 0) {
      feeRevenueUsd = feeAccounts.reduce((acc, accDoc) => {
        return acc + parseDecimal128(accDoc.balance).toNumber();
      }, 0);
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

    const feeAccounts = await LedgerAccount.find({
      accountType: { $in: ["FEE_REVENUE", "SYSTEM_FEES"] },
    });

    if (!feeAccounts || feeAccounts.length === 0) {
      return NextResponse.json(
        { success: false, message: "No hay fondos de comisiones disponibles para canjear." },
        { status: 400 }
      );
    }

    let totalRedeemed = 0;
    const founderUserId = user.id || user._id;

    for (const feeAcc of feeAccounts) {
      const balanceNum = parseDecimal128(feeAcc.balance).toNumber();
      if (balanceNum > 0) {
        const currency = feeAcc.currency as "USDT" | "USDC";
        const founderAccount = await getOrCreateAccount(currency, "USER_BALANCE", founderUserId);

        await recordDoubleEntryTransaction({
          transactionId: `FEEREDEEM-${Date.now()}-${feeAcc._id}`,
          type: "FEE",
          currency,
          amount: balanceNum.toString(),
          fromAccountId: feeAcc._id,
          toAccountId: founderAccount._id,
          description: `Canje de comisiones acumuladas a cuenta Founder (${user.email || founderUserId})`,
        });

        totalRedeemed += balanceNum;
      }
    }

    if (totalRedeemed <= 0) {
      return NextResponse.json(
        { success: false, message: "El saldo acumulado de comisiones es cero." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `¡Se han transferido $${totalRedeemed.toFixed(2)} USD a tu cuenta personal de Founder!`,
      amountRedeemed: totalRedeemed,
    });
  } catch (error: any) {
    console.error("Error POST /api/admin/fees:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Error al procesar el canje de comisiones.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}
