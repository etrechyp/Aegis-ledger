import { NextResponse } from "next/server";
import crypto from "crypto";
import { ethers } from "ethers";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import Transaction from "@/models/Transaction";
import { getOrCreateAccount, recordDoubleEntryTransaction } from "@/lib/ledger";
import { sweepDepositWallet } from "@/lib/sweeper";

function isValidSignature(rawBody: string, signature: string | null, signingKey: string): boolean {
  if (!signature) return false;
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

    // 1. Verificación Estricta de Firma HMAC de Alchemy
    if (signingKey) {
      if (!isValidSignature(rawBody, signature, signingKey)) {
        console.warn("[Alchemy Webhook] Firma de seguridad HMAC inválida.");
        return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
      }
    }

    const payload = JSON.parse(rawBody);
    const event = payload?.event;

    if (!event || !event.activity || !Array.isArray(event.activity)) {
      return NextResponse.json({ success: true, message: "Sin actividades en el evento" });
    }

    await dbConnect();

    const usdtAddress = (process.env.NEXT_PUBLIC_USDT_CONTRACT_ADDRESS || "").toLowerCase();
    const rpcUrl = process.env.BSC_RPC_URL;
    const treasuryWallet = process.env.TREASURY_WALLET_ADDRESS;
    const gasPayerPrivateKey = process.env.GAS_STATION_PRIVATE_KEY || process.env.TREASURY_PRIVATE_KEY;

    for (const activity of event.activity) {
      // Filtrar únicamente el contrato objetivo
      const rawContract = (activity.rawContract?.address || "").toLowerCase();
      if (usdtAddress && rawContract !== usdtAddress) {
        continue;
      }

      const toAddress = (activity.toAddress || "").toLowerCase();
      const txHash = activity.hash;

      // Determinación precisa del monto
      let parsedAmountStr = "0";
      if (activity.rawContract?.value) {
        const decimals = Number(activity.rawContract.decimals || 18);
        parsedAmountStr = ethers.formatUnits(activity.rawContract.value, decimals);
      } else {
        parsedAmountStr = activity.value.toString();
      }

      const numericAmount = Number(parsedAmountStr);
      if (numericAmount <= 0) continue;

      // Buscar si la dirección pertenece a un usuario en MongoDB
      const user = await User.findOne({
        depositAddress: { $regex: new RegExp(`^${toAddress}$`, "i") },
      });

      if (!user) continue;

      // Idempotencia: Verificar si la transacción ya fue procesada anteriormente
      const existingTx = await Transaction.findOne({ txHash });
      if (existingTx) continue;

      // Registrar partida doble en el Ledger Off-Chain
      const userAccount = await getOrCreateAccount("USDT", "USER_BALANCE", user._id.toString());
      const gatewayAccount = await getOrCreateAccount("USDT", "BLOCKCHAIN_GATEWAY");

      await recordDoubleEntryTransaction({
        transactionId: `DEPOSIT-${txHash}`,
        type: "DEPOSIT",
        currency: "USDT",
        amount: parsedAmountStr,
        fromAccountId: gatewayAccount._id.toString(),
        toAccountId: userAccount._id.toString(),
        description: `Depósito verificado vía Alchemy: ${txHash}`,
      });

      // Crear registro en colección de Transacciones para la UI
      await Transaction.create({
        userId: user._id,
        type: "DEPOSIT",
        currency: "USDT",
        amount: numericAmount,
        txHash,
        status: "COMPLETED",
      });

      console.log(`[Alchemy Webhook] Acreditados ${parsedAmountStr} USDT al usuario ${user._id}. Tx: ${txHash}`);

      // Ejecutar Sweeper en tiempo real solo si el acumulado en la wallet alcanza el umbral ($5 USD)
      const userPrivateKey = user.depositPrivateKey || user.depositWalletPrivateKey;
      if (userPrivateKey && treasuryWallet && gasPayerPrivateKey && rpcUrl) {
        sweepDepositWallet({
          depositWalletPrivateKey: userPrivateKey,
          treasuryWalletAddress: treasuryWallet,
          tokenContractAddress: usdtAddress,
          gasPayerPrivateKey,
          rpcUrl,
          minThresholdUsd: 5, // Umbral mínimo fijado en $5 USDT
        }).catch((err) => console.error("[Sweeper Execution/Skipped Error]:", err.message));
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[Alchemy Webhook Critical Error]:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
