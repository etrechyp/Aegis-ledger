import { ethers } from "ethers";
import Decimal from "big.js";

const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function transfer(address to, uint256 value) returns (bool)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
];

export interface TokenConfig {
  symbol: string;
  address: string;
}

interface SweepSingleTokenParams {
  depositWalletPrivateKey: string;
  treasuryWalletAddress: string;
  tokenContractAddress: string;
  gasPayerPrivateKey: string;
  rpcUrl: string;
  minThreshold?: number;
  ignoreThreshold?: boolean;
}

export function getSupportedTokens(): TokenConfig[] {
  const tokens: TokenConfig[] = [];

  const usdtAddress = process.env.NEXT_PUBLIC_USDT_CONTRACT_ADDRESS || "0x55d398326f99059fF775485246999027B3197955";
  const usdcAddress = process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS || "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d";

  if (usdtAddress) {
    tokens.push({ symbol: "USDT", address: usdtAddress.trim() });
  }
  if (usdcAddress) {
    tokens.push({ symbol: "USDC", address: usdcAddress.trim() });
  }

  return tokens;
}

export async function sweepSingleToken({
  depositWalletPrivateKey,
  treasuryWalletAddress,
  tokenContractAddress,
  gasPayerPrivateKey,
  rpcUrl,
  minThreshold = 1,
  ignoreThreshold = false,
}: SweepSingleTokenParams) {
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const depositWallet = new ethers.Wallet(depositWalletPrivateKey, provider);
  const gasPayerWallet = new ethers.Wallet(gasPayerPrivateKey, provider);

  const cleanTokenAddress = ethers.getAddress(tokenContractAddress);
  const tokenContract = new ethers.Contract(cleanTokenAddress, ERC20_ABI, depositWallet);

  let decimals = 18;
  let symbol = "TOKEN";
  try {
    decimals = await tokenContract.decimals();
    symbol = await tokenContract.symbol();
  } catch (err: any) {
    console.warn(`[Sweeper Warning] No se pudieron obtener decimales/símbolo para ${cleanTokenAddress}:`, err.message);
  }

  const rawBalance = await tokenContract.balanceOf(depositWallet.address);
  if (rawBalance === BigInt(0)) {
    return { swept: false, symbol, balance: "0", reason: "Balance 0" };
  }

  const formattedBalanceStr = ethers.formatUnits(rawBalance, decimals);
  const decBalance = new Decimal(formattedBalanceStr);

  if (!ignoreThreshold && decBalance.lte(minThreshold)) {
    return {
      swept: false,
      symbol,
      balance: decBalance.toString(),
      reason: `Balance (${decBalance.toString()} ${symbol}) no supera el umbral mínimo (> ${minThreshold})`,
    };
  }

  // 1. Estimación de Gas (+15% margen)
  const bnbBalance = await provider.getBalance(depositWallet.address);
  const feeData = await provider.getFeeData();
  const gasPrice = feeData.gasPrice || ethers.parseUnits("3", "gwei");

  let estimatedGasLimit = BigInt(80000);
  try {
    const cleanTreasury = ethers.getAddress(treasuryWalletAddress);
    const estimated = await tokenContract.transfer.estimateGas(cleanTreasury, rawBalance);
    estimatedGasLimit = (estimated * BigInt(115)) / BigInt(100);
  } catch (e) {
    console.warn(`[Sweeper] Estimación dinámica falló para ${symbol}, usando límite predeterminado:`, (e as Error).message);
  }

  const requiredBnbForGas = gasPrice * estimatedGasLimit;

  // 2. Subsidio de Gas si la wallet carece de BNB suficiente
  if (bnbBalance < requiredBnbForGas) {
    const missingGas = requiredBnbForGas - bnbBalance;
    console.log(`[Sweeper] Fondeando ${ethers.formatEther(missingGas)} BNB para gas a ${depositWallet.address}...`);

    const gasTx = await gasPayerWallet.sendTransaction({
      to: depositWallet.address,
      value: missingGas,
    });

    await gasTx.wait(1);
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }

  // 3. Ejecución del barrido
  const cleanTreasury = ethers.getAddress(treasuryWalletAddress);
  console.log(`[Sweeper] Recolectando ${decBalance.toString()} ${symbol} desde ${depositWallet.address} -> Tesorería (${cleanTreasury})...`);

  const sweepTx = await tokenContract.transfer(cleanTreasury, rawBalance, {
    gasLimit: estimatedGasLimit,
    gasPrice: gasPrice,
  });

  const receipt = await sweepTx.wait(1);

  return {
    swept: true,
    symbol,
    amount: decBalance.toString(),
    txHash: receipt.hash,
  };
}

interface SweepUserWalletParams {
  depositWalletPrivateKey: string;
  treasuryWalletAddress: string;
  gasPayerPrivateKey: string;
  rpcUrl: string;
  tokens?: TokenConfig[];
  minThreshold?: number;
  ignoreThreshold?: boolean;
}

export async function sweepUserWallet({
  depositWalletPrivateKey,
  treasuryWalletAddress,
  gasPayerPrivateKey,
  rpcUrl,
  tokens = getSupportedTokens(),
  minThreshold = 1,
  ignoreThreshold = false,
}: SweepUserWalletParams) {
  const results = [];

  for (const token of tokens) {
    try {
      const res = await sweepSingleToken({
        depositWalletPrivateKey,
        treasuryWalletAddress,
        tokenContractAddress: token.address,
        gasPayerPrivateKey,
        rpcUrl,
        minThreshold,
        ignoreThreshold,
      });

      results.push(res);
    } catch (err: any) {
      console.error(`[Sweeper Token Error] ${token.symbol}:`, err.message);
      results.push({ swept: false, symbol: token.symbol, error: err.message });
    }
  }

  return results;
}
