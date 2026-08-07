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
    console.log("[Alchemy Webhook] Raw Body recibido:", rawBody);
    console.log("[Alchemy Webhook] Header x-alchemy-signature:", signature);
    console.log("[Alchemy Webhook] Signing Key configurada:", signingKey ? "SÍ (Existe)" : "NO (Falta env)");

    if (signingKey && signature) {
      const valid = isValidSignature(rawBody, signature, signingKey);
      console.log(`[Alchemy Webhook] Validación de firma HMAC: ${valid ? "VÁLIDA ✅" : "INVÁLIDA ❌"}`);
      if (!valid) {
        console.warn("[Alchemy Webhook] Firma de seguridad HMAC inválida. Abortando.");
        return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
      }
    } else if (signingKey && !signature) {
      console.log("[Alchemy Webhook] Petición sin firma header (Simulación manual / Test)");
    }

    let payload: any;
    try {
      payload = JSON.parse(rawBody);
    } catch (e) {
      console.error("[Alchemy Webhook] Error parseando JSON:", e);
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const event = payload?.event;

    if (!event || !event.activity || !Array.isArray(event.activity)) {
      console.log("[Alchemy Webhook] Evento recibido sin actividades procesables.");
      return NextResponse.json({ success: true, message: "Sin actividades en el evento" });
    }

    await dbConnect();

    const usdtAddress = (process.env.NEXT_PUBLIC_USDT_CONTRACT_ADDRESS || "").toLowerCase();
    const rpcUrl = process.env.BSC_RPC_URL;
    const treasuryWallet = process.env.TREASURY_WALLET_ADDRESS;
    const gasPayerPrivateKey = process.env.GAS_STATION_PRIVATE_KEY || process.env.TREASURY_PRIVATE_KEY;

    console.log(`[Alchemy Webhook] Contract Address USDT Esperado: "${usdtAddress}"`);

    for (const activity of event.activity) {
      console.log("[Alchemy Webhook] Procesando actividad:", JSON.stringify(activity, null, 2));

      const rawContract = (activity.rawContract?.address || "").toLowerCase();

      if (usdtAddress && rawContract && rawContract !== usdtAddress) {
        console.log(`[Alchemy Webhook] Omitiendo contrato no deseado. Recibido: "${rawContract}" | Esperado: "${usdtAddress}"`);
        continue;
      }

      const toAddress = (activity.toAddress || "").toLowerCase();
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
        console.log(`[Alchemy Webhook] Monto inválido u omitido: ${parsedAmountStr}`);
        continue;
      }

      console.log(`[Alchemy Webhook] Buscando usuario asociado a la wallet: ${toAddress}`);

      const user = await User.findOne({
        $or: [
          { depositAddress: { $regex: new RegExp(`^${toAddress}$`, "i") } },
          { walletAddress: { $regex: new RegExp(`^${toAddress}$`, "i") } }
        ]
      });

      if (!user) {
        console.warn(`[Alchemy Webhook] No se encontró usuario en MongoDB para la dirección destinataria: ${toAddress}`);
        continue;
      }

      const existingTx = await Transaction.findOne({ txHash });
      if (existingTx) {
        console.log(`[Alchemy Webhook] Transacción ${txHash} ya fue procesada anteriormente.`);
        continue;
      }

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

      await Transaction.create({
        userId: user._id,
        type: "DEPOSIT",
        currency: "USDT",
        amount: numericAmount,
        txHash,
        status: "CONFIRMED",
      });

      console.log(`[Alchemy Webhook Exitoso] Acreditados ${parsedAmountStr} USDT al usuario ${user._id}. Tx: ${txHash}`);

      const userPrivateKey = user.depositPrivateKey || user.depositWalletPrivateKey;
      if (userPrivateKey && treasuryWallet && gasPayerPrivateKey && rpcUrl) {
        sweepDepositWallet({
          depositWalletPrivateKey: userPrivateKey,
          treasuryWalletAddress: treasuryWallet,
          tokenContractAddress: usdtAddress,
          gasPayerPrivateKey,
          rpcUrl,
          minThresholdUsd: 5,
        }).catch((err) => console.error("[Sweeper Error]:", err.message));
      }
    }

    console.log("==================== [FIN INTERCEPTOR] ====================");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[Alchemy Webhook Critical Error]:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
