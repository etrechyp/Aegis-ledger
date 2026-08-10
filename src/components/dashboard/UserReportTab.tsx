"use client";

import { useState, useMemo } from "react";
import HistoryTable from "./HistoryTable";
import { BarChart3, RefreshCw, Download } from "lucide-react";
import * as XLSX from "xlsx";

export type TimeRange = "1d" | "7d" | "30d" | "1y" | "total";

interface UserReportTabProps {
  userId: string;
  transactions?: any[];
  isLoading?: boolean;
  onRefresh?: () => void;
}

const RANGES: { id: TimeRange; label: string }[] = [
  { id: "1d", label: "1D" },
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "1y", label: "1Y" },
  { id: "total", label: "Total" },
];

export default function UserReportTab({
  userId,
  transactions = [],
  isLoading = false,
  onRefresh,
}: UserReportTabProps) {
  const [filterType, setFilterType] = useState<"ALL" | "DEPOSIT" | "WITHDRAWAL" | "ESCROW">("ALL");
  const [timeRange, setTimeRange] = useState<TimeRange>("total");

  // Helper para extraer y validar la fecha del objeto transacción
  const parseTxDate = (tx: any): Date | null => {
    const rawDate = tx.createdAt || tx.date || tx.timestamp || tx.created_at;
    if (!rawDate) return null;
    const parsed = new Date(rawDate);
    return isNaN(parsed.getTime()) ? null : parsed;
  };

  // Helper robusto para extraer la red buscando en múltiples ubicaciones y niveles
  const parseNetwork = (tx: any): string => {
    if (!tx || typeof tx !== "object") return "N/A";

    // 1. Campos directos o comunes
    const directNetwork =
      tx.network ||
      tx.chain ||
      tx.blockchain ||
      tx.chainName ||
      tx.networkName ||
      tx.chain_id ||
      tx.chainId;

    if (directNetwork) return String(directNetwork);

    // 2. Buscar dentro de subobjetos frecuentes (metadata, details, asset, token, etc.)
    const nestedSources = [
      tx.metadata,
      tx.details,
      tx.asset,
      tx.token,
      tx.paymentMethod,
      tx.method,
      tx.wallet,
    ];

    for (const source of nestedSources) {
      if (source && typeof source === "object") {
        const found =
          source.network ||
          source.chain ||
          source.blockchain ||
          source.chainName ||
          source.networkName ||
          source.name ||
          source.symbol;
        if (found) return String(found);
      } else if (typeof source === "string" && source.trim() !== "") {
        return source;
      }
    }

    // 3. Fallback: Buscar cualquier propiedad cuya llave contenga 'net' o 'chain'
    for (const key of Object.keys(tx)) {
      const lowerKey = key.toLowerCase();
      if ((lowerKey.includes("net") || lowerKey.includes("chain")) && typeof tx[key] === "string") {
        return tx[key];
      }
    }

    return "N/A";
  };

  // 1. Filtrar por Rango de Tiempo
  const timeFilteredTx = useMemo(() => {
    const list = transactions || [];
    if (timeRange === "total") return list;

    const now = Date.now();
    const rangeMsMap: Record<Exclude<TimeRange, "total">, number> = {
      "1d": 24 * 60 * 60 * 1000,
      "7d": 7 * 24 * 60 * 60 * 1000,
      "30d": 30 * 24 * 60 * 60 * 1000,
      "1y": 365 * 24 * 60 * 60 * 1000,
    };

    const limitMs = rangeMsMap[timeRange];
    return list.filter((tx) => {
      const txDate = parseTxDate(tx);
      if (!txDate) return true;
      return now - txDate.getTime() <= limitMs;
    });
  }, [transactions, timeRange]);

  // 2. Filtrar por Tipo
  const filteredTx = useMemo(() => {
    return timeFilteredTx.filter((tx) => {
      if (filterType === "ALL") return true;
      return tx.type === filterType;
    });
  }, [timeFilteredTx, filterType]);

  // 3. Totales
  const totalDeposits = useMemo(() => {
    return timeFilteredTx
      .filter((tx) => tx.type === "DEPOSIT" && (tx.status === "completed" || tx.status === "confirmed" || tx.status === "COMPLETED"))
      .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  }, [timeFilteredTx]);

  const totalWithdrawals = useMemo(() => {
    return timeFilteredTx
      .filter((tx) => tx.type === "WITHDRAWAL" && (tx.status === "completed" || tx.status === "confirmed" || tx.status === "COMPLETED"))
      .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  }, [timeFilteredTx]);

  const totalFees = useMemo(() => {
    return timeFilteredTx
      .filter((tx) => tx.status === "completed" || tx.status === "confirmed" || tx.status === "COMPLETED")
      .reduce((acc, curr) => acc + (Number(curr.fee || curr.feeAmount) || 0), 0);
  }, [timeFilteredTx]);

  // Exportar a Excel con detección de Red profunda
  const exportToExcel = () => {
    if (!filteredTx || filteredTx.length === 0) return;

    const excelData = filteredTx.map((tx) => {
      const txDate = parseTxDate(tx);
      return {
        ID: tx._id || tx.id || "N/A",
        Fecha: txDate ? txDate.toLocaleString("es-ES") : "N/A",
        Tipo: tx.type || "N/A",
        Red: parseNetwork(tx),
        Monto: Number(tx.amount) || 0,
        Comisión: Number(tx.fee || tx.feeAmount) || 0,
        Estado: tx.status || "N/A",
        Hash: tx.txHash || tx.hash || "N/A",
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Movimientos");

    const fileName = `Estado_de_Cuenta_${timeRange.toUpperCase()}_${new Date().toISOString().split("T")[0]}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-gray-900/80 border border-gray-800 p-5 rounded-2xl shadow-2xl space-y-3">
              <div className="h-3 w-28 bg-gray-800 rounded-md" />
              <div className="h-7 w-36 bg-gray-800 rounded-lg" />
            </div>
          ))}
        </div>

        <div className="bg-gray-900/80 border border-gray-800 p-4 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-2">
            <div className="h-5 w-48 bg-gray-800 rounded-md" />
            <div className="h-3 w-64 bg-gray-800/60 rounded-md" />
          </div>
          <div className="h-9 w-64 bg-gray-950/80 border border-gray-800 rounded-xl" />
        </div>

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
            Total Depositado ({timeRange.toUpperCase()})
          </p>
          <p className="text-xl font-mono font-bold text-emerald-400 mt-1">
            +${totalDeposits.toFixed(2)} <span className="text-xs font-normal text-emerald-500">USD</span>
          </p>
        </div>

        <div className="bg-gray-900/80 border border-gray-800 p-5 rounded-2xl shadow-2xl backdrop-blur">
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">
            Total Retirado ({timeRange.toUpperCase()})
          </p>
          <p className="text-xl font-mono font-bold text-rose-400 mt-1">
            -${totalWithdrawals.toFixed(2)} <span className="text-xs font-normal text-rose-500">USD</span>
          </p>
        </div>

        <div className="bg-gray-900/80 border border-gray-800 p-5 rounded-2xl shadow-2xl backdrop-blur">
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">
            Comisiones Pagadas ({timeRange.toUpperCase()})
          </p>
          <p className="text-xl font-mono font-bold text-amber-400 mt-1">
            ${totalFees.toFixed(2)} <span className="text-xs font-normal text-amber-500">USD</span>
          </p>
        </div>
      </div>

      {/* Contenedor de Filtros, Acciones y Tabla */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gray-900/80 border border-gray-800 p-4 rounded-2xl backdrop-blur">
          <div>
            <h2 className="text-base font-bold text-gray-100 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-400" />
              <span>Estado de Cuenta Personal</span>
            </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Registro detallado de todos tus movimientos financieros
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-between md:justify-end">
            {/* Filtros de Rango de Tiempo */}
            <div className="flex bg-gray-950/80 p-1 rounded-xl border border-gray-800 text-xs">
              {RANGES.map((r) => {
                const isActive = timeRange === r.id;
                return (
                  <button
                    key={r.id}
                    onClick={() => setTimeRange(r.id)}
                    className={`px-2.5 py-1 rounded-lg transition font-medium cursor-pointer ${
                      isActive
                        ? "bg-emerald-500 text-gray-950 font-bold shadow-md shadow-emerald-500/20"
                        : "text-gray-400 hover:text-gray-100 hover:bg-gray-800/60"
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>

            {/* Filtros de Tipo de Transacción */}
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

            {/* Botón Descargar Excel */}
            <button
              onClick={exportToExcel}
              disabled={isLoading || filteredTx.length === 0}
              title="Descargar Excel"
              aria-label="Descargar Excel"
              className="p-2 text-emerald-400 hover:text-emerald-300 bg-emerald-950/40 hover:bg-emerald-900/60 rounded-xl border border-emerald-800/60 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1 text-xs font-semibold px-3"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Excel</span>
            </button>

            {/* Botón Refresco */}
            {onRefresh && (
              <button
                onClick={onRefresh}
                disabled={isLoading}
                title="Actualizar estado de cuenta"
                aria-label="Actualizar estado de cuenta"
                className="p-2 text-gray-400 hover:text-white bg-gray-950/80 hover:bg-gray-800 rounded-xl border border-gray-800 transition cursor-pointer disabled:opacity-50 flex items-center justify-center"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-emerald-400" : ""}`} />
              </button>
            )}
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
