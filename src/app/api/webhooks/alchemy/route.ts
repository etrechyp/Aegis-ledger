import { NextResponse } from "next/server";
import crypto from "crypto";

// Helper para truncar a 6 decimales sin redondear hacia arriba
function truncateTo6Decimals(value: number): number {
  return Math.floor(value * 1000000) / 1000000;
}

function isValidAlchemySignature(
  bodyText: string,
  signature: string | null,
  signingKey: string
): boolean {
  if (!signature || !signingKey) return false;
  const hmac = crypto.createHmac("sha256", signingKey);
  hmac.update(bodyText, "utf8");
  const digest = hmac.digest("hex");
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest));
}

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-alchemy-signature");
    const signingKey = process.env.ALCHEMY_WEBHOOK_SIGNING_KEY || "";

    // Rechazar inmediatamente si la firma de Alchemy no es válida
    if (!isValidAlchemySignature(rawBody, signature, signingKey)) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody);

    // Procesar únicamente si event/activity existe
    const activity = payload?.event?.activity?.[0];
    if (!activity) {
      return NextResponse.json({ success: true, message: "No activity found" });
    }

    const rawValue = parseFloat(activity.value || "0");
    const safeAmount = truncateTo6Decimals(rawValue);

    if (safeAmount <= 0) {
      return NextResponse.json({ success: true, message: "Zero amount ignored" });
    }

    // AQUÍ TU LÓGICA DE BASE DE DATOS (SIN CONSOLE.LOGS DE PAYLOAD)
    // Guardar transacción y actualizar saldo del usuario con `safeAmount`

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request" },
      { status: 400 }
    );
  }
}
