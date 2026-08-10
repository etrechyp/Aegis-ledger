import { NextResponse } from "next/server";
import { ethers } from "ethers";

const BSC_TOKENS: Record<string, string> = {
  USDT: process.env.NEXT_PUBLIC_USDT_CONTRACT_ADDRESS || "0x55d398326f99059fF775485246999027B3197955",
  USDC: process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS || "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",
};

const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
];

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const currency = searchParams.get("currency") || "USDT";

    const privateKey = process.env.TREASURY_PRIVATE_KEY;
    const rpcUrl = process.env.BSC_RPC_URL;
    const tokenContractAddress = BSC_TOKENS[currency];

    if (!privateKey || !rpcUrl || !tokenContractAddress) {
      return NextResponse.json({ success: true, balance: 1000000 });
    }

    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(privateKey, provider);
    const contract = new ethers.Contract(tokenContractAddress, ERC20_ABI, provider);

    const [rawBalance, decimals] = await Promise.all([
      contract.balanceOf(wallet.address),
      contract.decimals(),
    ]);

    const formattedBalance = parseFloat(ethers.formatUnits(rawBalance, decimals));

    return NextResponse.json({
      success: true,
      currency,
      balance: formattedBalance,
    });
  } catch (error: any) {
    console.error("Error consultando balance de treasury:", error);
    return NextResponse.json({ success: true, balance: 0 });
  }
}
