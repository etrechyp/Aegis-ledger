"use client";

import { useState, useMemo } from "react";
import { Copy, CheckCircle2, Clock, XCircle, ChevronLeft, ChevronRight } from "lucide-react";

interface Transaction {
  id: string;
  type: "DEPOSIT" | "WITHDRAWAL" | "ESCROW";
  amount: any;
  currency?: string;
  hash?: string;
  status?: "pending" | "completed" | "failed" | "CONFIRMED" | "PENDING" | "FAILED";
  date: string;
}

interface HistoryTableProps {
  title: string;
  transactions: Transaction[];
  emptyMessage: string;
  showBalance?: boolean;
  pageSize?: number;
  enablePagination?: boolean;
}

const CRYPTO_ICONS: Record<string, string> = {
  USDT: "https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@master/svg/color/usdt.svg",
  USDC: "https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@master/svg/color/usdc.svg",
  BNB: "https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@master/svg/color/bnb.svg",
};

function formatFechaUTC(dateString: string): string {
  if (!dateString) return "-";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;

  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const year = date.getUTCFullYear();
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");

  return `${day}/${month}/${year} ${hours}:${minutes} UTC`;
}

export default function HistoryTable({
  title,
  transactions = [],
  emptyMessage,
  showBalance = true,
  pageSize = 5,
  enablePagination = true,
}: HistoryTableProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = useMemo(() => {
    if (!enablePagination || !transactions.length) return 1;
    return Math.ceil(transactions.length / pageSize);
  }, [transactions, pageSize, enablePagination]);

  const displayedTransactions = useMemo(() => {
    if (!enablePagination) return transactions;
    const startIndex = (currentPage - 1) * pageSize;
    return transactions.slice(startIndex, startIndex + pageSize);
  }, [transactions, currentPage, pageSize, enablePagination]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("¡TxHash copiado al portapapeles!");
  };

  const formatAmount = (val: any): string => {
    if (val === null || val === undefined) return "0.00";
    let rawStr = String(val);

    if (typeof val === "object" && val.$numberDecimal) {
      rawStr = String(val.$numberDecimal);
    } else if (typeof val === "object" && typeof val.toString === "function") {
      rawStr = val.toString();
    }

    const num = parseFloat(rawStr);
    if (isNaN(num) || num === 0) return "0.00";

    const truncated = Math.floor(num * 1000000) / 1000000;

    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 6,
    }).format(truncated);
  };

  return (
    <div className="bg-gray-900/80 border border-gray-800 rounded-2xl p-4 sm:p-6 backdrop-blur shadow-2xl space-y-4">
      <div className="flex items-center justify-between border-b border-gray-800/80 pb-3">
        <h3 className="text-sm sm:text-base font-semibold text-gray-100">{title}</h3>
        <span className="text-[10px] text-gray-400 bg-gray-950 px-2.5 py-1 rounded-md border border-gray-800 font-mono">
          En vivo
        </span>
      </div>

      {!transactions || transactions.length === 0 ? (
        <p className="text-gray-500 text-xs py-6 text-center">{emptyMessage}</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="text-gray-400 bg-gray-950 border-b border-gray-800">
                <tr>
                  <th className="py-2.5 px-3 rounded-l-lg font-medium">Moneda</th>
                  <th className="py-2.5 px-3 font-medium">Red</th>
                  <th className="py-2.5 px-3 font-medium">Cantidad</th>
                  <th className="py-2.5 px-3 font-medium">TxHash</th>
                  <th className="py-2.5 px-3 font-medium">Fecha</th>
                  <th className="py-2.5 px-3 rounded-r-lg font-medium">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60">
                {displayedTransactions.map((tx) => {
                  const normalizedStatus = String(tx.status || "").toLowerCase();
                  const isCompleted = normalizedStatus === "completed" || normalizedStatus === "confirmed";
                  const isFailed = normalizedStatus === "failed";
                  const displayAmount = formatAmount(tx.amount);

                  const rawCurrency = (tx.currency || "").toUpperCase();
                  const isUsdt = rawCurrency === "USDT" || rawCurrency === "";
                  const currencyKey = isUsdt ? "USDT" : rawCurrency;
                  const currencyIcon = CRYPTO_ICONS[currencyKey] || CRYPTO_ICONS.USDT;

                  return (
                    <tr key={tx.id} className="hover:bg-gray-800/40 transition">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <img
                            src={currencyIcon}
                            alt={currencyKey}
                            className="w-4 h-4 rounded-full shrink-0"
                          />
                          <span className="font-mono font-bold text-gray-200">{currencyKey}</span>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5" title="BNB Smart Chain (BEP20)">
                          <img
                            src={CRYPTO_ICONS.BNB}
                            alt="BNB Chain"
                            className="w-4 h-4 rounded-full shrink-0"
                          />
                          <span className="font-mono text-[11px] text-gray-400">BEP20</span>
                        </div>
                      </td>

                      <td className="py-3 px-3 font-mono font-bold text-white">
                        <span className={tx.type === "DEPOSIT" ? "text-emerald-400" : "text-amber-400"}>
                          {tx.type === "DEPOSIT" ? "+" : "-"}
                          {showBalance ? `$${displayAmount}` : "••••••"}
                        </span>
                      </td>

                      <td className="py-3 px-3 font-mono text-gray-400">
                        {tx.hash ? (
                          <button
                            onClick={() => copyToClipboard(tx.hash!)}
                            className="hover:text-emerald-400 transition flex items-center gap-1.5 bg-gray-950 px-2.5 py-1 rounded-lg border border-gray-800 cursor-pointer text-[11px]"
                            title="Copiar Hash"
                          >
                            <span>{tx.hash.substring(0, 6)}...{tx.hash.substring(tx.hash.length - 4)}</span>
                            <Copy className="w-3 h-3 text-gray-500" />
                          </button>
                        ) : (
                          <span className="text-gray-600">-</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-gray-400 text-[11px]">
                        {formatFechaUTC(tx.date)}
                      </td>

                      <td className="py-3 px-3">
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-medium bg-emerald-950/50 text-emerald-400 border border-emerald-800/60">
                            <CheckCircle2 className="w-3 h-3" />
                            Exitoso
                          </span>
                        ) : isFailed ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-medium bg-red-950/50 text-red-400 border border-red-800/60">
                            <XCircle className="w-3 h-3" />
                            Fallido
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-medium bg-amber-950/50 text-amber-400 border border-amber-800/60 animate-pulse">
                            <Clock className="w-3 h-3" />
                            Procesando
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Controles de Paginación */}
          {enablePagination && totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-gray-800/80 pt-3 text-xs text-gray-400 font-mono">
              <span>
                Página <strong className="text-gray-200">{currentPage}</strong> de{" "}
                <strong className="text-gray-200">{totalPages}</strong>
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-lg bg-gray-950 border border-gray-800 text-gray-300 hover:text-white hover:bg-gray-800 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="Página Anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-lg bg-gray-950 border border-gray-800 text-gray-300 hover:text-white hover:bg-gray-800 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="Página Siguiente"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
