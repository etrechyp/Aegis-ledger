"use client";

import { Copy, CheckCircle2, Clock, XCircle } from "lucide-react";

interface Transaction {
  id: string;
  type: "DEPOSIT" | "WITHDRAWAL";
  amount: any;
  currency: string;
  hash?: string;
  status?: "pending" | "completed" | "failed" | "CONFIRMED" | "PENDING" | "FAILED";
  date: string;
}

interface HistoryTableProps {
  title: string;
  transactions: Transaction[];
  emptyMessage: string;
}

export default function HistoryTable({ title, transactions, emptyMessage }: HistoryTableProps) {
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("¡TxHash copiado al portapapeles!");
  };

  const formatAmount = (val: any): string => {
    if (val === null || val === undefined) return "0.00";
    if (typeof val === "object" && val.$numberDecimal) return val.$numberDecimal;
    if (typeof val === "object" && typeof val.toString === "function") return val.toString();
    return String(val);
  };

  return (
    <div className="bg-gray-900/80 border border-gray-800 rounded-2xl p-4 sm:p-6 backdrop-blur shadow-2xl space-y-4">
      <div className="flex items-center justify-between border-b border-gray-800/80 pb-3">
        <h3 className="text-sm sm:text-base font-semibold text-gray-100">{title}</h3>
        <span className="text-[10px] text-gray-400 bg-gray-950 px-2.5 py-1 rounded-md border border-gray-800 font-mono">
          En vivo
        </span>
      </div>

      {transactions.length === 0 ? (
        <p className="text-gray-500 text-xs py-6 text-center">{emptyMessage}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="text-gray-400 bg-gray-950 border-b border-gray-800">
              <tr>
                <th className="py-2.5 px-3 rounded-l-lg font-medium">Cantidad</th>
                <th className="py-2.5 px-3 font-medium">TxHash</th>
                <th className="py-2.5 px-3 font-medium">Estado</th>
                <th className="py-2.5 px-3 rounded-r-lg font-medium">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {transactions.map((tx) => {
                const normalizedStatus = String(tx.status).toLowerCase();
                const isCompleted = normalizedStatus === "completed" || normalizedStatus === "confirmed";
                const isFailed = normalizedStatus === "failed";
                const displayAmount = formatAmount(tx.amount);

                return (
                  <tr key={tx.id} className="hover:bg-gray-800/40 transition">
                    <td className="py-3 px-3 font-mono font-bold text-white">
                      {tx.type === "DEPOSIT" ? "+" : "-"}{displayAmount}{" "}
                      <span className="text-[10px] text-emerald-400 font-sans">{tx.currency}</span>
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

                    <td className="py-3 px-3 text-gray-400 text-[11px]">{tx.date}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
