import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { ethers } from "ethers";
import dbConnect from "@/lib/db";
import { LedgerAccount } from "@/models/Ledger";

const BSC_RPC_URL = process.env.BSC_RPC_URL || "https://data-seed-prebsc-1-s1.binance.org:8545/";
const USDT_CONTRACT = process.env.NEXT_PUBLIC_USDT_CONTRACT_ADDRESS || "";
const TREASURY_ADDRESS = process.env.TREASURY_WALLET_ADDRESS || "";
const GAS_STATION_PK = process.env.GAS_STATION_PRIVATE_KEY || "";

const ERC20_ABI = ["function balanceOf(address account) view returns (uint256)"];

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
      } catch (e) {
        console.error("Error obteniendo balance de Gas Station:", e);
      }
    }

    // 2. Balance USDT en Treasury
    let treasuryUsdtBalance = 0;
    if (TREASURY_ADDRESS && USDT_CONTRACT) {
      try {
        const usdtContract = new ethers.Contract(USDT_CONTRACT, ERC20_ABI, provider);
        const usdtBalRaw = await usdtContract.balanceOf(TREASURY_ADDRESS);
        treasuryUsdtBalance = Number(ethers.formatUnits(usdtBalRaw, 18));
      } catch (e) {
        console.error("Error obteniendo balance de Treasury:", e);
      }
    }

    // 3. Sumar balances de todos los usuarios desde la colección LedgerAccount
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

    // $sum en MongoDB convierte campos Decimal128 a valores numéricos en la agregación
    const rawTotal = aggregateRes[0]?.totalBalance;
    const userWalletsTotalUsdt = rawTotal ? parseFloat(rawTotal.toString()) : 0;

    return NextResponse.json({
      success: true,
      data: {
        treasury: {
          address: TREASURY_ADDRESS,
          usdtBalance: treasuryUsdtBalance,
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
