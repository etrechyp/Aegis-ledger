"use client";

import { useState } from "react";
import HistoryTable from "./HistoryTable";
import { BarChart3 } from "lucide-react";

interface UserReportTabProps {
  userId: string;
  transactions?: any[];
  isLoading?: boolean;
}

export default function UserReportTab({
  userId,
  transactions = [],
  isLoading = false,
}: UserReportTabProps) {
  const [filterType, setFilterType] = useState<"ALL" | "DEPOSIT" | "WITHDRAWAL" | "ESCROW">("ALL");

  const filteredTx = (transactions || []).filter((tx) => {
    if (filterType === "ALL") return true;
    return tx.type === filterType;
  });

  const totalDeposits = (transactions || [])
    .filter((tx) => tx.type === "DEPOSIT" && (tx.status === "completed" || tx.status === "confirmed" || tx.status === "COMPLETED"))
    .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  const totalWithdrawals = (transactions || [])
    .filter((tx) => tx.type === "WITHDRAWAL" && (tx.status === "completed" || tx.status === "confirmed" || tx.status === "COMPLETED"))
    .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  const totalFees = (transactions || [])
    .filter((tx) => tx.status === "completed" || tx.status === "confirmed" || tx.status === "COMPLETED")
    .reduce((acc, curr) => acc + (Number(curr.fee || curr.feeAmount) || 0), 0);

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Skeleton Tarjetas de Resumen */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-gray-900/80 border border-gray-800 p-5 rounded-2xl shadow-2xl space-y-3">
              <div className="h-3 w-28 bg-gray-800 rounded-md" />
              <div className="h-7 w-36 bg-gray-800 rounded-lg" />
            </div>
          ))}
        </div>

        {/* Skeleton Contenedor Filtros */}
        <div className="bg-gray-900/80 border border-gray-800 p-4 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-2">
            <div className="h-5 w-48 bg-gray-800 rounded-md" />
            <div className="h-3 w-64 bg-gray-800/60 rounded-md" />
          </div>
          <div className="h-9 w-64 bg-gray-950/80 border border-gray-800 rounded-xl" />
        </div>

        {/* Skeleton Tabla de Movimientos */}
        <div className="bg-gray-900/80 border border-gray-800 rounded-2xl p-5 space-y-4">
          <div className="h-5 w-32 bg-gray-800 rounded-md" />
          <div className="space-y-3 pt-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 w-full bg-gray-950/60 rounded-xl border border-gray-800/40" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Resumen Financiero Personal */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gray-900/80 border border-gray-800 p-5 rounded-2xl shadow-2xl backdrop-blur">
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">
            Total Depositado
          </p>
          <p className="text-xl font-mono font-bold text-emerald-400 mt-1">
            +${totalDeposits.toFixed(2)} <span className="text-xs font-normal text-emerald-500">USD</span>
          </p>
        </div>

        <div className="bg-gray-900/80 border border-gray-800 p-5 rounded-2xl shadow-2xl backdrop-blur">
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">
            Total Retirado
          </p>
          <p className="text-xl font-mono font-bold text-rose-400 mt-1">
            -${totalWithdrawals.toFixed(2)} <span className="text-xs font-normal text-rose-500">USD</span>
          </p>
        </div>

        <div className="bg-gray-900/80 border border-gray-800 p-5 rounded-2xl shadow-2xl backdrop-blur">
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">
            Comisiones Pagadas
          </p>
          <p className="text-xl font-mono font-bold text-amber-400 mt-1">
            ${totalFees.toFixed(2)} <span className="text-xs font-normal text-amber-500">USD</span>
          </p>
        </div>
      </div>

      {/* Contenedor de Filtros y Tabla */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gray-900/80 border border-gray-800 p-4 rounded-2xl backdrop-blur">
          <div>
            <h2 className="text-base font-bold text-gray-100 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-400" />
              <span>Estado de Cuenta Personal</span>
            </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Registro detallado de todos tus movimientos financieros
            </p>
          </div>

          {/* Botones de Filtro en Gray */}
          <div className="flex bg-gray-950/80 p-1 rounded-xl border border-gray-800 text-xs">
            {(["ALL", "DEPOSIT", "WITHDRAWAL", "ESCROW"] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 rounded-lg transition font-medium cursor-pointer ${
                  filterType === type
                    ? "bg-emerald-500 text-gray-950 font-bold shadow-md shadow-emerald-500/20"
                    : "text-gray-400 hover:text-gray-100 hover:bg-gray-800/60"
                }`}
              >
                {type === "ALL"
                  ? "Todos"
                  : type === "DEPOSIT"
                  ? "Depósitos"
                  : type === "WITHDRAWAL"
                  ? "Retiros"
                  : "En Garantía"}
              </button>
            ))}
          </div>
        </div>

        {/* Tabla de Historial Reutilizable */}
        <HistoryTable
          title={`Movimientos (${filteredTx.length})`}
          transactions={filteredTx}
          emptyMessage="No hay registros para este filtro en el periodo seleccionado."
        />
      </div>
    </div>
  );
}
