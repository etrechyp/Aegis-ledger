"use client";

interface WalletSummaryProps {
  totalBalance: number;
  isLoading?: boolean;
}

export default function WalletSummary({
  totalBalance,
  isLoading = false,
}: WalletSummaryProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {/* Card Saldo Disponible */}
      <div className="bg-gray-900/80 border border-gray-800 p-5 rounded-2xl shadow-2xl backdrop-blur space-y-1">
        <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">
          Saldo Total Estimado
        </p>
        {isLoading ? (
          <div className="h-8 w-36 bg-gray-800 animate-pulse rounded-lg mt-1"></div>
        ) : (
          <p className="text-2xl font-mono font-bold text-emerald-400">
            ${totalBalance.toFixed(2)}{" "}
            <span className="text-sm text-emerald-500 font-normal">USD</span>
          </p>
        )}
        <p className="text-[10px] text-gray-500">
          Soporta depósitos en USDT y USDC (BEP20)
        </p>
      </div>

      {/* Card Escrow */}
      <div className="bg-gray-900/80 border border-gray-800 p-5 rounded-2xl shadow-2xl backdrop-blur space-y-1">
        <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">
          Saldo Retenido (Escrow)
        </p>
        {isLoading ? (
          <div className="h-8 w-36 bg-gray-800 animate-pulse rounded-lg mt-1"></div>
        ) : (
          <p className="text-2xl font-mono font-bold text-amber-400">
            $0.00 <span className="text-sm text-amber-500 font-normal">USD</span>
          </p>
        )}
        <p className="text-[10px] text-gray-500">
          Fondos en operaciones o disputas activas
        </p>
      </div>
    </div>
  );
}
