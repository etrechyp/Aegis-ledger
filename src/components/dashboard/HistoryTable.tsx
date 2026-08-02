"use client";

interface Transaction {
  id: string;
  type: "DEPOSIT" | "WITHDRAWAL";
  amount: number | string;
  currency: string;
  hash?: string;
  confirmations?: number;
  maxConfirmations?: number;
  status?: "pending" | "completed" | "failed";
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
    alert("¡TxHash copiado!");
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-6 shadow-xl space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
        <h3 className="text-sm sm:text-base font-semibold text-zinc-100">{title}</h3>
        <span className="text-[10px] text-zinc-400 bg-zinc-950 px-2 py-1 rounded-md border border-zinc-800">
          En vivo
        </span>
      </div>

      {transactions.length === 0 ? (
        <p className="text-zinc-500 text-xs py-4 text-center">{emptyMessage}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="text-zinc-400 bg-zinc-950 border-b border-zinc-800">
              <tr>
                <th className="py-2.5 px-3 rounded-l-lg">Cantidad</th>
                <th className="py-2.5 px-3">TxHash</th>
                <th className="py-2.5 px-3">Estado</th>
                <th className="py-2.5 px-3 rounded-r-lg">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {transactions.map((tx) => {
                const confs = tx.confirmations ?? (tx.status === "completed" ? 12 : 2);
                const maxConfs = tx.maxConfirmations ?? 12;
                const isPending = tx.status === "pending" || confs < maxConfs;

                return (
                  <tr key={tx.id} className="hover:bg-zinc-800/40 transition">
                    {/* Cantidad */}
                    <td className="py-3 px-3 font-mono font-bold text-white">
                      {tx.type === "DEPOSIT" ? "+" : "-"}{tx.amount}{" "}
                      <span className="text-[10px] text-green-400 font-sans">{tx.currency}</span>
                    </td>

                    {/* TxHash */}
                    <td className="py-3 px-3 font-mono text-zinc-400">
                      {tx.hash ? (
                        <button
                          onClick={() => copyToClipboard(tx.hash!)}
                          className="hover:text-green-400 transition flex items-center gap-1 bg-zinc-950 px-2 py-1 rounded border border-zinc-800"
                          title="Copiar Hash"
                        >
                          {tx.hash.substring(0, 6)}...{tx.hash.substring(tx.hash.length - 4)} 📋
                        </button>
                      ) : (
                        <span className="text-zinc-600">-</span>
                      )}
                    </td>

                    {/* Badge con Confirmaciones */}
                    <td className="py-3 px-3">
                      {isPending ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-950/60 text-amber-400 border border-amber-800/80 animate-pulse">
                          🟡 Pendiente ({confs}/{maxConfs})
                        </span>
                      ) : tx.status === "failed" ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-950/60 text-red-400 border border-red-800/80">
                          🔴 Fallido
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-green-950/60 text-green-400 border border-green-800/80">
                          🟢 Exitoso
                        </span>
                      )}
                    </td>

                    {/* Fecha */}
                    <td className="py-3 px-3 text-zinc-400 text-[11px]">{tx.date}</td>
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
