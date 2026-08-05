import { ethers } from "ethers";
import Decimal from "big.js";

const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function transfer(address to, uint256 value) returns (bool)",
  "function decimals() view returns (uint8)",
];

interface SweepParams {
  depositWalletPrivateKey: string;
  treasuryWalletAddress: string;
  tokenContractAddress: string;
  gasPayerPrivateKey: string;
  rpcUrl: string;
  minThresholdUsd?: number;
}

export async function sweepDepositWallet({
  depositWalletPrivateKey,
  treasuryWalletAddress,
  tokenContractAddress,
  gasPayerPrivateKey,
  rpcUrl,
  minThresholdUsd = 20,
}: SweepParams) {
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const depositWallet = new ethers.Wallet(depositWalletPrivateKey, provider);
  const gasPayerWallet = new ethers.Wallet(gasPayerPrivateKey, provider);

  const tokenContract = new ethers.Contract(tokenContractAddress, ERC20_ABI, depositWallet);
  const decimals: number = await tokenContract.decimals();
  const rawBalance = await tokenContract.balanceOf(depositWallet.address);
  const formattedBalanceStr = ethers.formatUnits(rawBalance, decimals);
  const decBalance = new Decimal(formattedBalanceStr);

  if (decBalance.lt(minThresholdUsd)) {
    return {
      swept: false,
      reason: `Balance (${decBalance.toString()}) menor al umbral mínimo ($${minThresholdUsd})`,
    };
  }

  // Estimación dinámica de Gas en la red
  const bnbBalance = await provider.getBalance(depositWallet.address);
  const feeData = await provider.getFeeData();
  const gasPrice = feeData.gasPrice || ethers.parseUnits("3", "gwei");
  const estimatedGasLimit = BigInt(60000);
  const requiredBnbForGas = gasPrice * estimatedGasLimit;

  if (bnbBalance < requiredBnbForGas) {
    console.log(`[Sweeper] Fondeando BNB para gas a ${depositWallet.address}...`);
    const gasTx = await gasPayerWallet.sendTransaction({
      to: depositWallet.address,
      value: requiredBnbForGas - bnbBalance,
    });
    await gasTx.wait();
  }

  console.log(`[Sweeper] Recolectando ${decBalance.toString()} tokens de ${depositWallet.address} -> Tesorería...`);
  const sweepTx = await tokenContract.transfer(treasuryWalletAddress, rawBalance);
  const receipt = await sweepTx.wait();

  return {
    swept: true,
    amount: decBalance.toString(),
    txHash: receipt.hash,
  };
}
