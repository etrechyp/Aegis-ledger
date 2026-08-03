"use client";

interface WalletSummaryProps {
  totalBalance: number;
}

export default function WalletSummary({ totalBalance }: WalletSummaryProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl shadow-xl">
        <p className="text-xs text-zinc-400">Saldo Disponible</p>
        <p className="text-2xl font-mono font-bold text-green-400 mt-1">
          ${totalBalance.toFixed(2)} USD
        </p>
        <p className="text-[10px] text-zinc-500 mt-1">Soporta depósitos en USDT y USDC (BSC)</p>
      </div>
      <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl shadow-xl">
        <p className="text-xs text-zinc-400">Saldo Retenido (Escrow)</p>
        <p className="text-2xl font-mono font-bold text-amber-400 mt-1">$0.00 USD</p>
        <p className="text-[10px] text-zinc-500 mt-1">Fondos bloqueados en operaciones activas</p>
      </div>
    </div>
  );
}
