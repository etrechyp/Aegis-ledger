"use client";

export interface TransactionItem {
  id: string;
  type: "DEPOSIT" | "WITHDRAWAL" | "TRANSFER" | "FEE";
  currency: "USDT" | "USDC";
  amount: number;
  status: "PENDING" | "CONFIRMED" | "REJECTED" | "FAILED";
  txHash?: string;
  createdAt: string;
}

interface HistoryTableProps {
  transactions: TransactionItem[];
  isLoading?: boolean;
}

function formatAmount(value: number): string {
  if (isNaN(value) || value === 0) return "0.00";
  
  const truncated = Math.floor(value * 1000000) / 1000000;

  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  }).format(truncated);
}

export default function HistoryTable({ transactions, isLoading = false }: HistoryTableProps) {
  if (isLoading) {
    return (
      <div className="bg-gray-900/80 border border-gray-800 rounded-2xl p-6 shadow-2xl backdrop-blur">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-800 rounded w-1/4"></div>
          <div className="h-10 bg-gray-800/50 rounded"></div>
          <div className="h-10 bg-gray-800/50 rounded"></div>
        </div>
      </div>
    );
  }

  if (!transactions || transactions.length === 0) {
    return (
      <div className="bg-gray-900/80 border border-gray-800 rounded-2xl p-8 text-center text-gray-400 backdrop-blur">
        No hay transacciones registradas todavía.
      </div>
    );
  }

  return (
    <div className="bg-gray-900/80 border border-gray-800 rounded-2xl shadow-2xl backdrop-blur overflow-hidden">
      <div className="p-5 border-b border-gray-800">
        <h3 className="text-lg font-bold text-white">Historial de Transacciones</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-300">
          <thead className="bg-gray-950/60 text-xs uppercase text-gray-400 font-semibold tracking-wider">
            <tr>
              <th className="py-3.5 px-5">Tipo</th>
              <th className="py-3.5 px-5">Monto</th>
              <th className="py-3.5 px-5">Moneda</th>
              <th className="py-3.5 px-5">Estado</th>
              <th className="py-3.5 px-5">Fecha</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/60 font-mono text-xs">
            {transactions.map((tx) => (
              <tr key={tx.id} className="hover:bg-gray-800/40 transition-colors">
                <td className="py-4 px-5">
                  <span
                    className={`font-semibold px-2.5 py-1 rounded-md ${
                      tx.type === "DEPOSIT"
                        ? "bg-emerald-950/60 text-emerald-400 border border-emerald-800/50"
                        : "bg-amber-950/60 text-amber-400 border border-amber-800/50"
                    }`}
                  >
                    {tx.type}
                  </span>
                </td>
                <td className="py-4 px-5 font-bold text-white">
                  {formatAmount(tx.amount)}
                </td>
                <td className="py-4 px-5 text-gray-400">{tx.currency}</td>
                <td className="py-4 px-5">
                  <span
                    className={`text-[11px] ${
                      tx.status === "CONFIRMED"
                        ? "text-emerald-400"
                        : tx.status === "PENDING"
                        ? "text-amber-400"
                        : "text-red-400"
                    }`}
                  >
                    {tx.status}
                  </span>
                </td>
                <td className="py-4 px-5 text-gray-500 font-sans">
                  {new Date(tx.createdAt).toLocaleDateString("es-ES", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
