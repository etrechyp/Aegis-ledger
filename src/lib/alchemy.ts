export async function addWalletToAlchemyWebhook(walletAddress: string) {
  const authToken = process.env.ALCHEMY_AUTH_TOKEN || process.env.ALCHEMY_API_KEY;
  const webhookId = process.env.ALCHEMY_WEBHOOK_ID;

  if (!authToken || !webhookId) {
    console.error("[Alchemy API] Faltan variables: asegúrate de tener ALCHEMY_AUTH_TOKEN (o ALCHEMY_API_KEY) y ALCHEMY_WEBHOOK_ID en tu .env.local");
    return false;
  }

  if (!walletAddress || typeof walletAddress !== "string") {
    console.error("[Alchemy API] Dirección de wallet inválida para registrar en webhook:", walletAddress);
    return false;
  }

  const cleanAddress = walletAddress.trim();

  // Validar formato EVM address (0x + 40 caracteres hex)
  if (!/^0x[a-fA-F0-9]{40}$/.test(cleanAddress)) {
    console.error("[Alchemy API] Formato de dirección EVM inválido:", cleanAddress);
    return false;
  }

  try {
    const response = await fetch("https://dashboard.alchemy.com/api/update-webhook-addresses", {
      method: "PATCH",
      headers: {
        "X-Alchemy-Token": authToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        webhook_id: webhookId,
        addresses_to_add: [cleanAddress],
        addresses_to_remove: [],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("[Alchemy API Error HTTP]:", response.status, JSON.stringify(data, null, 2));
      return false;
    }

    console.log(`[Alchemy API] ✅ Wallet ${cleanAddress} agregada exitosamente al Webhook ${webhookId}`);
    return true;
  } catch (error: any) {
    console.error("[Alchemy API Network Error]:", error.message);
    return false;
  }
}
