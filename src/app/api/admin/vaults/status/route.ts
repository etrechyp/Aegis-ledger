import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { ethers } from "ethers";
import dbConnect from "@/lib/db";
import { LedgerAccount } from "@/models/Ledger";

const BSC_RPC_URL = process.env.BSC_RPC_URL || "https://data-seed-prebsc-1-s1.binance.org:8545/";
const USDT_CONTRACT = process.env.NEXT_PUBLIC_USDT_CONTRACT_ADDRESS || "";
const USDC_CONTRACT = process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS || "";
const TREASURY_ADDRESS = process.env.TREASURY_WALLET_ADDRESS || "";
const GAS_STATION_PK = process.env.GAS_STATION_PRIVATE_KEY || "";

const ERC20_ABI = [
  "function balanceOf(address account) view returns (uint256)",
  "function decimals() view returns (uint8)",
];

async function getTokenBalance(provider: ethers.JsonRpcProvider, tokenAddress: string, walletAddress: string): Promise<number> {
  if (!tokenAddress || !walletAddress) return 0;
  try {
    const contract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
    const rawBalance = await contract.balanceOf(walletAddress);
    let decimals = 18;
    try {
      decimals = await contract.decimals();
    } catch {
      decimals = 18;
    }
    return Number(ethers.formatUnits(rawBalance, decimals));
  } catch (e: any) {
    console.error(`[Vaults Status API] Error obteniendo balance para ${tokenAddress}:`, e?.message || e);
    return 0;
  }
}

export async function GET() {
  try {
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    if (!session || userRole !== "founder") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const provider = new ethers.JsonRpcProvider(BSC_RPC_URL);

    // 1. Balance BNB en Gas Station
    let gasStationAddress = "No configurada";
    let gasStationBnbBalance = 0;

    if (GAS_STATION_PK) {
      try {
        const gasWallet = new ethers.Wallet(GAS_STATION_PK, provider);
        gasStationAddress = gasWallet.address;
        const bnbBalWei = await provider.getBalance(gasStationAddress);
        gasStationBnbBalance = Number(ethers.formatEther(bnbBalWei));
      } catch (e: any) {
        console.error("[Vaults Status API] Error obteniendo balance BNB de Gas Station:", e?.message || e);
      }
    }

    // 2. Balances On-Chain en Treasury (USDT y USDC)
    let treasuryUsdtBalance = 0;
    let treasuryUsdcBalance = 0;

    if (TREASURY_ADDRESS) {
      [treasuryUsdtBalance, treasuryUsdcBalance] = await Promise.all([
        getTokenBalance(provider, USDT_CONTRACT, TREASURY_ADDRESS),
        getTokenBalance(provider, USDC_CONTRACT, TREASURY_ADDRESS),
      ]);
    }

    const treasuryTotalUsd = treasuryUsdtBalance + treasuryUsdcBalance;

    // 3. Sumar balances de usuarios desde la colección LedgerAccount
    await dbConnect();
    const aggregateRes = await LedgerAccount.aggregate([
      {
        $match: {
          accountType: "USER_BALANCE",
        },
      },
      {
        $group: {
          _id: null,
          totalBalance: {
            $sum: "$balance",
          },
        },
      },
    ]);

    const rawTotal = aggregateRes[0]?.totalBalance;
    const userWalletsTotalUsdt = rawTotal ? parseFloat(rawTotal.toString()) : 0;

    return NextResponse.json({
      success: true,
      data: {
        treasury: {
          address: TREASURY_ADDRESS,
          totalUsd: treasuryTotalUsd,
          usdtBalance: treasuryUsdtBalance,
          usdcBalance: treasuryUsdcBalance,
        },
        gasStation: {
          address: gasStationAddress,
          bnbBalance: gasStationBnbBalance,
        },
        userWallets: {
          totalUsdt: userWalletsTotalUsdt,
        },
      },
    });
  } catch (error: any) {
    console.error("Error al obtener estado de vaults:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
