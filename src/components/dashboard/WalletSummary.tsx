"use client";

interface BalanceItem {
  currency: string;
  balance: number;
  formattedBalance?: string;
}

interface WalletSummaryProps {
  totalBalance: number;
  balances?: BalanceItem[];
  isLoading?: boolean;
}

function formatCryptoAmount(amount: number): string {
  if (isNaN(amount)) return "0.00";
  // Mostrar hasta 6 decimales significativos sin ceros colindantes sobrantes
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  }).format(amount);
}

export default function WalletSummary({
  totalBalance,
  balances = [],
  isLoading = false,
}: WalletSummaryProps) {
  return (
    <div className="space-y-4">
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
              ${totalBalance.toFixed(2)} <span className="text-sm text-emerald-500 font-normal">USD</span>
            </p>
          )}
          <p className="text-[10px] text-gray-500">Soporta depósitos en USDT y USDC (BSC)</p>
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
          <p className="text-[10px] text-gray-500">Fondos en operaciones o disputas activas</p>
        </div>
      </div>

      {/* Desglose de Tokens con precisión hasta 6 decimales */}
      {!isLoading && balances.length > 0 && (
        <div className="bg-gray-900/50 border border-gray-800/80 p-4 rounded-2xl backdrop-blur">
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-3">
            Desglose de Activos
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {balances.map((b) => (
              <div key={b.currency} className="bg-gray-950/60 p-3 rounded-xl border border-gray-800/60">
                <p className="text-[10px] text-gray-400 font-bold">{b.currency}</p>
                <p className="text-sm font-mono font-semibold text-white mt-0.5">
                  {formatCryptoAmount(Number(b.balance))}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
