import { NextResponse } from "next/server";
import crypto from "crypto";
import { ethers } from "ethers";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import Transaction from "@/models/Transaction";
import { getOrCreateAccount, recordDoubleEntryTransaction } from "@/lib/ledger";
import { sweepDepositWallet } from "@/lib/sweeper";

function truncateTo6Decimals(value: number): number {
  return Math.floor(value * 1000000) / 1000000;
}

function isValidSignature(rawBody: string, signature: string | null, signingKey: string): boolean {
  if (!signature || !signingKey) return false;
  try {
    const hmac = crypto.createHmac("sha256", signingKey);
    hmac.update(rawBody, "utf8");
    const digest = hmac.digest("hex");

    const bufSignature = Buffer.from(signature);
    const bufDigest = Buffer.from(digest);

    if (bufSignature.length !== bufDigest.length) {
      return false;
    }

    return crypto.timingSafeEqual(bufSignature, bufDigest);
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-alchemy-signature");
    const signingKey = process.env.ALCHEMY_WEBHOOK_SIGNING_KEY;

    // Validación estricta: Si falta la clave en .env o la firma es inválida, se rechaza.
    if (!signingKey) {
      console.error("[Webhook Error] ALCHEMY_WEBHOOK_SIGNING_KEY no está configurada en las variables de entorno.");
      return NextResponse.json({ error: "Configuración de seguridad incompleta" }, { status: 500 });
    }

    const valid = isValidSignature(rawBody, signature, signingKey);
    if (!valid) {
      return NextResponse.json({ error: "Acceso denegado: Firma inválida" }, { status: 401 });
    }

    let payload: any;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const event = payload?.event;
    if (!event || !event.activity || !Array.isArray(event.activity)) {
      return NextResponse.json({ success: true, message: "Sin actividades que procesar" });
    }

    await dbConnect();

    const usdtContract = (process.env.NEXT_PUBLIC_USDT_CONTRACT_ADDRESS || "").trim().toLowerCase();
    const usdcContract = (process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS || "").trim().toLowerCase();

    const validContracts = [
      usdtContract,
      usdcContract,
      "0x337610d27c682e347c9cd60bd4b3b107c9d34ddd",
      "0x64544969ed7ebf5f083679233325356ebe738930"
    ].filter(Boolean);

    const rpcUrl = process.env.BSC_RPC_URL;
    const treasuryWallet = process.env.TREASURY_WALLET_ADDRESS;
    const gasPayerPrivateKey = process.env.GAS_STATION_PRIVATE_KEY || process.env.TREASURY_PRIVATE_KEY;

    for (const activity of event.activity) {
      const rawContract = (
        activity.rawContract?.address ||
        activity.contractAddress ||
        ""
      ).trim().toLowerCase();

      if (rawContract && validContracts.length > 0 && !validContracts.includes(rawContract)) {
        continue;
      }

      let currency: "USDT" | "USDC" = "USDT";
      if (rawContract === usdcContract || rawContract === "0x337610d27c682e347c9cd60bd4b3b107c9d34ddd") {
        currency = "USDC";
      }

      const toAddress = (activity.toAddress || "").trim().toLowerCase();
      const txHash = activity.hash;

      let rawAmountNum = 0;
      if (activity.rawContract?.value) {
        const decimals = Number(activity.rawContract.decimals || 18);
        rawAmountNum = Number(ethers.formatUnits(activity.rawContract.value, decimals));
      } else if (activity.value) {
        rawAmountNum = Number(activity.value);
      }

      const safeAmount = truncateTo6Decimals(rawAmountNum);
      if (safeAmount <= 0) {
        continue;
      }

      const user = await User.findOne({
        $or: [
          { depositAddress: { $regex: new RegExp(`^${toAddress}$`, "i") } },
          { walletAddress: { $regex: new RegExp(`^${toAddress}$`, "i") } }
        ]
      });

      if (!user) {
        continue;
      }

      const existingTx = await Transaction.findOne({ txHash });
      if (existingTx) {
        continue;
      }

      const amountStr = safeAmount.toFixed(6);

      const userAccount = await getOrCreateAccount(currency, "USER_BALANCE", user._id.toString());
      const gatewayAccount = await getOrCreateAccount(currency, "BLOCKCHAIN_GATEWAY");

      await recordDoubleEntryTransaction({
        transactionId: `DEPOSIT-${txHash}`,
        type: "DEPOSIT",
        currency,
        amount: amountStr,
        fromAccountId: gatewayAccount._id.toString(),
        toAccountId: userAccount._id.toString(),
        description: `Depósito ${currency} vía Alchemy: ${txHash}`,
      });

      await Transaction.create({
        userId: user._id,
        type: "DEPOSIT",
        currency,
        amount: safeAmount,
        txHash,
        status: "CONFIRMED",
      });

      const userPrivateKey = user.depositPrivateKey || user.depositWalletPrivateKey;
      if (userPrivateKey && treasuryWallet && gasPayerPrivateKey && rpcUrl) {
        sweepDepositWallet({
          depositWalletPrivateKey: userPrivateKey,
          treasuryWalletAddress: treasuryWallet,
          tokenContractAddress: rawContract,
          gasPayerPrivateKey,
          rpcUrl,
          minThresholdUsd: 5,
        }).catch(() => {});
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Error" }, { status: 500 });
  }
}
