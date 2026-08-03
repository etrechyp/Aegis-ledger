import { ethers } from "ethers";

const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function transfer(address to, uint256 value) returns (bool)",
  "function decimals() view returns (uint8)"
];

interface SweepParams {
  depositWalletPrivateKey: string;
  treasuryWalletAddress: string;
  tokenContractAddress: string;
  gasPayerPrivateKey: string; // Wallet Tesorería/GasStation que envía BNB
  rpcUrl: string;
  minThresholdUsd?: number;   // Umbral mínimo para barrer (default $20)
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
  const decimals = await tokenContract.decimals();
  const rawBalance = await tokenContract.balanceOf(depositWallet.address);
  const formattedBalance = parseFloat(ethers.formatUnits(rawBalance, decimals));

  if (formattedBalance < minThresholdUsd) {
    return {
      swept: false,
      reason: `Balance (${formattedBalance}) menor al umbral mínimo de sweeping ($${minThresholdUsd})`,
    };
  }

  // 1. Verificar si la deposit wallet tiene BNB suficiente para el gas fee
  const bnbBalance = await provider.getBalance(depositWallet.address);
  const estimatedGasBnb = ethers.parseEther("0.0005"); // ~0.0005 BNB para un ERC20 transfer

  if (bnbBalance < estimatedGasBnb) {
    console.log(`[Sweeper] Fondeando BNB de gas para ${depositWallet.address}...`);
    const gasTx = await gasPayerWallet.sendTransaction({
      to: depositWallet.address,
      value: estimatedGasBnb,
    });
    await gasTx.wait();
  }

  // 2. Mover la totalidad de los tokens ERC20 a la Tesorería
  console.log(`[Sweeper] Recolectando ${formattedBalance} tokens de ${depositWallet.address} -> Tesorería...`);
  const sweepTx = await tokenContract.transfer(treasuryWalletAddress, rawBalance);
  const receipt = await sweepTx.wait();

  return {
    swept: true,
    amount: formattedBalance,
    txHash: receipt.hash,
  };
}
