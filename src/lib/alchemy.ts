export async function addWalletToAlchemyWebhook(walletAddress: string) {
  const apiKey = process.env.ALCHEMY_API_KEY;
  const webhookId = process.env.ALCHEMY_WEBHOOK_ID;

  if (!apiKey || !webhookId) {
    console.error("[Alchemy API] Faltan variables ALCHEMY_API_KEY o ALCHEMY_WEBHOOK_ID");
    return;
  }

  try {
    const response = await fetch("https://dashboard.alchemy.com/api/update-webhook-addresses", {
      method: "PATCH",
      headers: {
        "X-Alchemy-Token": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        webhook_id: webhookId,
        addresses_to_add: [walletAddress.toLowerCase()],
        addresses_to_remove: [],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("[Alchemy API Error]:", data);
    } else {
      console.log(`[Alchemy API] Wallet ${walletAddress} agregada exitosamente al Webhook ${webhookId}`);
    }
  } catch (error: any) {
    console.error("[Alchemy API Error]:", error.message);
  }
}
