"use client";

import { useState } from "react";

interface UserReportTabProps {
  userId: string;
  transactions: any[];
}

export default function UserReportTab({ userId, transactions }: UserReportTabProps) {
  const [filterType, setFilterType] = useState<"ALL" | "DEPOSIT" | "WITHDRAWAL" | "ESCROW">("ALL");

  const filteredTx = transactions.filter((tx) => {
    if (filterType === "ALL") return true;
    return tx.type === filterType;
  });

  const totalDeposits = transactions
    .filter((tx) => tx.type === "DEPOSIT" && tx.status === "COMPLETED")
    .reduce((acc, curr) => acc + (curr.amount || 0), 0);

  const totalWithdrawals = transactions
    .filter((tx) => tx.type === "WITHDRAWAL" && tx.status === "COMPLETED")
    .reduce((acc, curr) => acc + (curr.amount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Resumen Financiero Personal */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl shadow-xl">
          <p className="text-xs text-zinc-400">Total Depositado</p>
          <p className="text-xl font-mono font-bold text-emerald-400 mt-1">
            +{totalDeposits.toFixed(2)} USDT
          </p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl shadow-xl">
          <p className="text-xs text-zinc-400">Total Retirado</p>
          <p className="text-xl font-mono font-bold text-rose-400 mt-1">
            -{totalWithdrawals.toFixed(2)} USDT
          </p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl shadow-xl">
          <p className="text-xs text-zinc-400">Comisiones Pagadas (Fees)</p>
          <p className="text-xl font-mono font-bold text-amber-400 mt-1">
            0.00 USDT
          </p>
        </div>
      </div>

      {/* Filtros de Estado de Cuenta */}
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-800 pb-4">
          <h2 className="text-base font-bold text-zinc-200">
            📊 Estado de Cuenta Personal
          </h2>
          <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-800 text-xs">
            {(["ALL", "DEPOSIT", "WITHDRAWAL", "ESCROW"] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 rounded-lg transition font-medium ${
                  filterType === type
                    ? "bg-zinc-800 text-white font-bold"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {type === "ALL" ? "Todos" : type === "DEPOSIT" ? "Depósitos" : type === "WITHDRAWAL" ? "Retiros" : "Escrow"}
              </button>
            ))}
          </div>
        </div>

        {/* Tabla de Movimientos */}
        {filteredTx.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-500">
            No hay registros para este filtro en el periodo seleccionado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-zinc-300">
              <thead className="bg-zinc-950 text-zinc-400 font-medium border-b border-zinc-800 uppercase">
                <tr>
                  <th className="p-3">Fecha</th>
                  <th className="p-3">Tipo</th>
                  <th className="p-3">Monto</th>
                  <th className="p-3">Estado</th>
                  <th className="p-3">Detalle / Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {filteredTx.map((tx) => (
                  <tr key={tx._id || tx.id} className="hover:bg-zinc-800/40 transition">
                    <td className="p-3 font-mono text-[11px] text-zinc-400">
                      {tx.createdAt ? new Date(tx.createdAt).toLocaleString() : "N/A"}
                    </td>
                    <td className="p-3 font-bold">
                      <span className={tx.type === "DEPOSIT" ? "text-emerald-400" : "text-rose-400"}>
                        {tx.type}
                      </span>
                    </td>
                    <td className="p-3 font-mono font-bold">
                      {tx.amount} {tx.currency || "USDT"}
                    </td>
                    <td className="p-3">
                      <span className="bg-emerald-950/80 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded-full text-[10px] font-semibold">
                        {tx.status || "COMPLETED"}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-[10px] text-zinc-500 break-all">
                      {tx.txHash || tx.reference || "N/A"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
