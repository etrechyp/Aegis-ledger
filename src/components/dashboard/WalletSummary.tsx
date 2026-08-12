"use client";

import { RefreshCw, Eye, EyeOff } from "lucide-react";

interface BalanceItem {
  currency: string;
  balance: number;
}

interface WalletSummaryProps {
  totalBalance: number;
  balances?: BalanceItem[];
  isLoading?: boolean;
  onRefresh?: () => void;
  showBalance: boolean;
  onToggleShowBalance: () => void;
}

function formatBalance(value: number): string {
  if (isNaN(value) || value === 0) return "0.00";
  const truncated = Math.floor(value * 1000000) / 1000000;
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  }).format(truncated);
}

export default function WalletSummary({
  totalBalance,
  balances = [],
  isLoading = false,
  onRefresh,
  showBalance,
  onToggleShowBalance,
}: WalletSummaryProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {/* Card Saldo Disponible */}
      <div className="bg-gray-900/80 border border-gray-800 p-5 rounded-2xl shadow-2xl backdrop-blur space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">
            Saldo Total Estimado
          </p>
          <div className="flex items-center gap-1.5">
            {onRefresh && (
              <button
                onClick={onRefresh}
                disabled={isLoading}
                className="p-1.5 text-gray-400 hover:text-white bg-gray-800/60 hover:bg-gray-800 rounded-lg border border-gray-700/60 transition cursor-pointer disabled:opacity-50"
                title="Recargar balance"
                aria-label="Recargar balance"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    isLoading ? "animate-spin text-emerald-400" : ""
                  }`}
                />
              </button>
            )}

            <button
              onClick={onToggleShowBalance}
              className="p-1.5 text-gray-400 hover:text-white bg-gray-800/60 hover:bg-gray-800 rounded-lg border border-gray-700/60 transition cursor-pointer"
              title={showBalance ? "Ocultar saldo" : "Mostrar saldo"}
              aria-label={showBalance ? "Ocultar saldo" : "Mostrar saldo"}
            >
              {showBalance ? (
                <EyeOff className="w-3.5 h-3.5 text-gray-400 hover:text-white" />
              ) : (
                <Eye className="w-3.5 h-3.5 text-gray-400 hover:text-white" />
              )}
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="h-9 w-40 bg-gray-800 animate-pulse rounded-xl mt-1"></div>
        ) : (
          <p className="text-3xl font-mono font-bold text-emerald-400 tracking-tight">
            {showBalance ? `$${formatBalance(totalBalance)}` : "••••••"}{" "}
            <span className="text-sm font-normal text-emerald-500/80">USD</span>
          </p>
        )}
        <p className="text-[11px] text-gray-500 mt-1">
          Redes Soportadas: USDT / USDC (BEP20)
        </p>
      </div>

      {/* Card Escrow */}
      <div className="bg-gray-900/80 border border-gray-800 p-5 rounded-2xl shadow-2xl backdrop-blur space-y-2">
        <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">
          Saldo Retenido (Escrow)
        </p>
        {isLoading ? (
          <div className="h-9 w-40 bg-gray-800 animate-pulse rounded-xl mt-1"></div>
        ) : (
          <p className="text-3xl font-mono font-bold text-amber-400 tracking-tight">
            {showBalance ? "$0.00" : "••••••"}{" "}
            <span className="text-sm font-normal text-amber-500/80">USD</span>
          </p>
        )}
        <p className="text-[11px] text-gray-500 mt-1">
          Fondos en operaciones o disputas activas
        </p>
      </div>
    </div>
  );
}
