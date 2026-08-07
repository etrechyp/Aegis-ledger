"use client";

interface WalletSummaryProps {
  totalBalance: number | string;
}

export default function WalletSummary({ totalBalance }: WalletSummaryProps) {
  const numericBalance = Number(totalBalance) || 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="bg-gray-900/80 border border-gray-800 p-5 rounded-2xl shadow-2xl backdrop-blur space-y-1">
        <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Saldo Disponible</p>
        <p className="text-2xl font-mono font-bold text-emerald-400">
          ${numericBalance.toFixed(2)} USD
        </p>
        <p className="text-[10px] text-gray-500">Soporta depósitos en USDT y USDC (BSC)</p>
      </div>

      <div className="bg-gray-900/80 border border-gray-800 p-5 rounded-2xl shadow-2xl backdrop-blur space-y-1">
        <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Saldo Retenido (Escrow)</p>
        <p className="text-2xl font-mono font-bold text-amber-400">$0.00 USD</p>
        <p className="text-[10px] text-gray-500">Fondos bloqueados en operaciones activas</p>
      </div>
    </div>
  );
}
