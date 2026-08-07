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

    // Contratos de USDT y USDC configurados
    const usdtContract = (process.env.NEXT_PUBLIC_USDT_CONTRACT_ADDRESS || "").trim().toLowerCase();
    const usdcContract = (process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS || "").trim().toLowerCase();

    // Lista de contratos permitidos
    const validContracts = [usdtContract, usdcContract, "0x337610d27c682e347c9cd60bd4b3b107c9d34ddd", "0x64544969ed7ebf5f083679233325356ebe738930"].filter(Boolean);

    const rpcUrl = process.env.BSC_RPC_URL;
    const treasuryWallet = process.env.TREASURY_WALLET_ADDRESS;
    const gasPayerPrivateKey = process.env.GAS_STATION_PRIVATE_KEY || process.env.TREASURY_PRIVATE_KEY;

    for (const activity of event.activity) {
      console.log("[Alchemy Webhook] Objeto Activity:", JSON.stringify(activity, null, 2));

      const rawContract = (
        activity.rawContract?.address ||
        activity.contractAddress ||
        ""
      ).trim().toLowerCase();

      console.log(`[Alchemy Webhook] Contrato recibido: "${rawContract}"`);

      // Verificar si el contrato está en la lista de permitidos
      if (rawContract && validContracts.length > 0 && !validContracts.includes(rawContract)) {
        console.log(`[Alchemy Webhook] ❌ OMITIDO: El contrato recibido (${rawContract}) no está en la lista permitida.`);
        continue;
      }

      // Determinar la moneda según el contrato
      let currency = "USDT";
      if (rawContract === usdcContract || rawContract === "0x337610d27c682e347c9cd60bd4b3b107c9d34ddd") {
        currency = "USDC";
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
        console.warn(`[Alchemy Webhook] ❌ NO ENCONTRADO: Billetera ${toAddress} no pertenece a ningún usuario en DB.`);
        continue;
      }

      const existingTx = await Transaction.findOne({ txHash });
      if (existingTx) {
        console.log(`[Alchemy Webhook] Transacción ${txHash} ya fue procesada anteriormente.`);
        continue;
      }

      const userAccount = await getOrCreateAccount(currency, "USER_BALANCE", user._id.toString());
      const gatewayAccount = await getOrCreateAccount(currency, "BLOCKCHAIN_GATEWAY");

      await recordDoubleEntryTransaction({
        transactionId: `DEPOSIT-${txHash}`,
        type: "DEPOSIT",
        currency,
        amount: parsedAmountStr,
        fromAccountId: gatewayAccount._id.toString(),
        toAccountId: userAccount._id.toString(),
        description: `Depósito ${currency} vía Alchemy: ${txHash}`,
      });

      await Transaction.create({
        userId: user._id,
        type: "DEPOSIT",
        currency,
        amount: numericAmount,
        txHash,
        status: "CONFIRMED",
      });

      console.log(`[Alchemy Webhook ✅ ÉXITO] Acreditados ${parsedAmountStr} ${currency} a usuario ${user._id}`);

      const userPrivateKey = user.depositPrivateKey || user.depositWalletPrivateKey;
      if (userPrivateKey && treasuryWallet && gasPayerPrivateKey && rpcUrl) {
        sweepDepositWallet({
          depositWalletPrivateKey: userPrivateKey,
          treasuryWalletAddress: treasuryWallet,
          tokenContractAddress: rawContract,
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
