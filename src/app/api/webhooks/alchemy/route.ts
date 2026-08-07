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

    console.log("==================== [ALCHEMY WEBHOOK INTERCEPTOR] ====================");
    console.log("[Alchemy Webhook] Body Raw recibido:", rawBody);
    console.log("[Alchemy Webhook] Signature:", signature);

    if (signingKey && signature) {
      const valid = isValidSignature(rawBody, signature, signingKey);
      console.log(`[Alchemy Webhook] Firma HMAC: ${valid ? "VÁLIDA ✅" : "INVÁLIDA ❌"}`);
      if (!valid) {
        console.warn("[Alchemy Webhook] Firma HMAC inválida.");
        return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
      }
    }

    let payload: any;
    try {
      payload = JSON.parse(rawBody);
    } catch (e) {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const event = payload?.event;

    if (!event || !event.activity || !Array.isArray(event.activity)) {
      console.log("[Alchemy Webhook] No hay lista de actividades en el payload.");
      return NextResponse.json({ success: true, message: "Sin actividades" });
    }

    await dbConnect();

    const envContract = (
      process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS ||
      process.env.NEXT_PUBLIC_USDT_CONTRACT_ADDRESS ||
      ""
    ).trim().toLowerCase();

    const rpcUrl = process.env.BSC_RPC_URL;
    const treasuryWallet = process.env.TREASURY_WALLET_ADDRESS;
    const gasPayerPrivateKey = process.env.GAS_STATION_PRIVATE_KEY || process.env.TREASURY_PRIVATE_KEY;

    console.log(`[Alchemy Webhook] Contrato en ENV: "${envContract}"`);

    for (const activity of event.activity) {
      console.log("[Alchemy Webhook] Objeto Activity:", JSON.stringify(activity, null, 2));

      // Extraer dirección del contrato desde múltiples posibles campos de Alchemy
      const rawContract = (
        activity.rawContract?.address ||
        activity.contractAddress ||
        ""
      ).trim().toLowerCase();

      console.log(`[Alchemy Webhook] Contrato recibido en evento: "${rawContract}"`);

      // Si hay un contrato en .env y viene un contrato en el evento, verificar match
      if (envContract && rawContract && rawContract !== envContract) {
        console.log(`[Alchemy Webhook] ❌ OMITIDO: El contrato recibido (${rawContract}) no coincide con el ENV (${envContract})`);
        continue;
      }

      const toAddress = (activity.toAddress || "").trim().toLowerCase();
      const txHash = activity.hash;

      let parsedAmountStr = "0";
      if (activity.rawContract?.value) {
        const decimals = Number(activity.rawContract.decimals || 18);
        parsedAmountStr = ethers.formatUnits(activity.rawContract.value, decimals);
      } else if (activity.value) {
        parsedAmountStr = activity.value.toString();
      }

      const numericAmount = Number(parsedAmountStr);
      if (numericAmount <= 0) {
        console.log(`[Alchemy Webhook] Monto inválido: ${parsedAmountStr}`);
        continue;
      }

      console.log(`[Alchemy Webhook] Buscando usuario para wallet destinataria: ${toAddress}`);

      const user = await User.findOne({
        $or: [
          { depositAddress: { $regex: new RegExp(`^${toAddress}$`, "i") } },
          { walletAddress: { $regex: new RegExp(`^${toAddress}$`, "i") } }
        ]
      });

      if (!user) {
        console.warn(`[Alchemy Webhook] ❌ NO ENCONTRADO: Billetera ${toAddress} no pertenece a ningún usuario registrado en DB.`);
        continue;
      }

      const existingTx = await Transaction.findOne({ txHash });
      if (existingTx) {
        console.log(`[Alchemy Webhook] Transacción ${txHash} ya procesada.`);
        continue;
      }

      const userAccount = await getOrCreateAccount("USDC", "USER_BALANCE", user._id.toString());
      const gatewayAccount = await getOrCreateAccount("USDC", "BLOCKCHAIN_GATEWAY");

      await recordDoubleEntryTransaction({
        transactionId: `DEPOSIT-${txHash}`,
        type: "DEPOSIT",
        currency: "USDC",
        amount: parsedAmountStr,
        fromAccountId: gatewayAccount._id.toString(),
        toAccountId: userAccount._id.toString(),
        description: `Depósito USDC vía Alchemy: ${txHash}`,
      });

      await Transaction.create({
        userId: user._id,
        type: "DEPOSIT",
        currency: "USDC",
        amount: numericAmount,
        txHash,
        status: "CONFIRMED",
      });

      console.log(`[Alchemy Webhook ✅ ÉXITO] Acreditados ${parsedAmountStr} USDC a usuario ${user._id}`);

      const userPrivateKey = user.depositPrivateKey || user.depositWalletPrivateKey;
      if (userPrivateKey && treasuryWallet && gasPayerPrivateKey && rpcUrl) {
        sweepDepositWallet({
          depositWalletPrivateKey: userPrivateKey,
          treasuryWalletAddress: treasuryWallet,
          tokenContractAddress: envContract,
          gasPayerPrivateKey,
          rpcUrl,
          minThresholdUsd: 5,
        }).catch((err) => console.error("[Sweeper Error]:", err.message));
      }
    }

    console.log("==================== [FIN WEBHOOK] ====================");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[Alchemy Webhook Error]:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
