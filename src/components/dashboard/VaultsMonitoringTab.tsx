"use client";

import { useState, useEffect } from "react";
import {
  Landmark,
  Coins,
  Fuel,
  Wallet,
  Play,
  RefreshCw,
  Check,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";

export default function VaultsMonitoringTab() {
  const [loading, setLoading] = useState(true);
  const [sweeping, setSweeping] = useState(false);
  const [sweepMessage, setSweepMessage] = useState<string | null>(null);
  const [sweepError, setSweepError] = useState<string | null>(null);

  const [vaultData, setVaultData] = useState({
    treasury: { address: "", usdtBalance: 0 },
    gasStation: { address: "", bnbBalance: 0 },
    userWallets: { totalUsdt: 0 },
  });

  const fetchVaultStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/vaults/status");
      const contentType = res.headers.get("content-type");

      if (!contentType || !contentType.includes("application/json")) {
        console.error("Respuesta no válida del servidor:", await res.text());
        return;
      }

      const data = await res.json();
      if (res.ok && data.success) {
        setVaultData(data.data);
      }
    } catch (err) {
      console.error("Error al cargar estado de Vaults:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVaultStatus();
  }, []);

  const handleRunSweeper = async () => {
    setSweeping(true);
    setSweepMessage(null);
    setSweepError(null);

    try {
      const res = await fetch("/api/cron/sweep", { method: "POST" });
      const contentType = res.headers.get("content-type");

      if (!contentType || !contentType.includes("application/json")) {
        setSweepError("Respuesta inesperada del servidor de sweeper.");
        return;
      }

      const data = await res.json();

      if (res.ok && data.success) {
        setSweepMessage(
          `Barrido ejecutado con éxito. Transacciones procesadas: ${data.processedCount || 0}.`
        );
        fetchVaultStatus();
      } else {
        setSweepError(data.error || "No se pudo completar el barrido manual.");
      }
    } catch (err: any) {
      setSweepError("Error de red o comunicación con el servidor del sweeper.");
    } finally {
      setSweeping(false);
    }
  };

  const formatAddress = (addr: string) => {
    if (!addr) return "No configurada";
    if (addr.length < 12) return addr;
    return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
  };

  // Formatea el valor numérico limitando a 8 decimales pero recortando ceros sobrantes
  const formatBnbBalance = (val: number) => {
    if (!val || val === 0) return "0";
    return parseFloat(val.toFixed(8)).toString();
  };

  return (
    <div className="space-y-6">
      {/* Encabezado Nivel Founder */}
      <div className="bg-purple-950/40 border border-purple-800/60 p-6 rounded-2xl backdrop-blur space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Landmark className="w-5 h-5 text-purple-400" />
            <h2 className="text-base font-bold text-purple-100">
              Custodia & Vaults — Monitoreo de Infraestructura
            </h2>
          </div>
          <button
            onClick={fetchVaultStatus}
            className="text-[10px] font-mono bg-purple-950/80 text-purple-300 border border-purple-800/80 px-2.5 py-1 rounded-full flex items-center gap-1 hover:bg-purple-900/60 transition cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} /> REFRESCAR DATOS
          </button>
        </div>
        <p className="text-xs text-purple-300/80">
          Supervisión en tiempo real de saldos on-chain, reserva de gas BNB y ejecución del sweeper.
        </p>
      </div>

      {/* Grid de Balances Reales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Treasury */}
        <div className="bg-gray-900/80 border border-purple-900/40 p-5 rounded-2xl backdrop-blur shadow-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-purple-300 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-emerald-400" /> Treasury System
            </span>
            <span className="text-[10px] font-mono text-purple-400 bg-purple-950/60 px-2 py-0.5 rounded-md border border-purple-800/40">
              Vault Principal
            </span>
          </div>
          {loading ? (
            <div className="h-8 w-28 bg-gray-800 animate-pulse rounded"></div>
          ) : (
            <p className="text-2xl font-mono font-bold text-emerald-400">
              ${vaultData.treasury.usdtBalance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 })} <span className="text-xs text-gray-400">USDT</span>
            </p>
          )}
          <p className="text-[11px] font-mono text-gray-400 truncate">
            {formatAddress(vaultData.treasury.address)}
          </p>
        </div>

        {/* Gas Station */}
        <div className="bg-gray-900/80 border border-purple-900/40 p-5 rounded-2xl backdrop-blur shadow-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-purple-300 flex items-center gap-1.5">
              <Fuel className="w-4 h-4 text-amber-400" /> Gas Station (BNB)
            </span>
            <span className="text-[10px] font-mono text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded-md border border-amber-800/40">
              Reserva de Red
            </span>
          </div>
          {loading ? (
            <div className="h-8 w-28 bg-gray-800 animate-pulse rounded"></div>
          ) : (
            <p className="text-2xl font-mono font-bold text-amber-400">
              {formatBnbBalance(vaultData.gasStation.bnbBalance)} <span className="text-xs text-gray-400">BNB</span>
            </p>
          )}
          <p className="text-[11px] font-mono text-gray-400 truncate">
            {formatAddress(vaultData.gasStation.address)}
          </p>
        </div>

        {/* Wallets DB Total */}
        <div className="bg-gray-900/80 border border-purple-900/40 p-5 rounded-2xl backdrop-blur shadow-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-purple-300 flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-cyan-400" /> Total Usuarios DB
            </span>
            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded-md border border-cyan-800/40">
              Custodia Total
            </span>
          </div>
          {loading ? (
            <div className="h-8 w-28 bg-gray-800 animate-pulse rounded"></div>
          ) : (
            <p className="text-2xl font-mono font-bold text-cyan-300">
              ${vaultData.userWallets.totalUsdt.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 })} <span className="text-xs text-gray-400">USDT</span>
            </p>
          )}
          <p className="text-[11px] text-gray-400">
            Suma de balances registrados en base de datos.
          </p>
        </div>
      </div>

      {/* Control Manual del Sweeper */}
      <div className="bg-gray-900/80 border border-purple-900/50 p-6 rounded-2xl backdrop-blur shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-900/40 pb-4">
          <div>
            <h3 className="text-sm font-bold text-purple-200 flex items-center gap-2">
              <RefreshCw className={`w-4 h-4 text-purple-400 ${sweeping ? "animate-spin" : ""}`} />
              Ejecución Manual del Sweeper
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Fuerza la ejecución del barrido desde wallets asignadas hacia la Bóveda Central.
            </p>
          </div>

          <button
            onClick={handleRunSweeper}
            disabled={sweeping}
            className="flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition shadow-lg shadow-purple-600/20 cursor-pointer shrink-0"
          >
            {sweeping ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Ejecutando Barrido...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Ejecutar Sweeper Ahora</span>
              </>
            )}
          </button>
        </div>

        {sweepMessage && (
          <div className="p-3 bg-emerald-950/60 border border-emerald-800/80 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{sweepMessage}</span>
          </div>
        )}

        {sweepError && (
          <div className="p-3 bg-rose-950/60 border border-rose-800/80 rounded-xl text-xs text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{sweepError}</span>
          </div>
        )}

        {/* Bóvedas Registradas con Links Directos */}
        <div className="pt-2">
          <h4 className="text-xs font-semibold text-purple-300 uppercase tracking-wider mb-3">
            Direcciones de Infraestructura On-Chain (BSC Testnet)
          </h4>
          <div className="space-y-2 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-gray-950/60 border border-gray-800 rounded-xl gap-2">
              <div>
                <span className="font-semibold text-white">Treasury Cold Vault</span>
                <p className="text-[11px] font-mono text-gray-400">
                  {vaultData.treasury.address || "No configurada"}
                </p>
              </div>
              {vaultData.treasury.address && (
                <a
                  href={`https://testnet.bscscan.com/address/${vaultData.treasury.address}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-purple-400 hover:text-purple-300 font-mono text-[11px]"
                >
                  Ver en BscScan <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-gray-950/60 border border-gray-800 rounded-xl gap-2">
              <div>
                <span className="font-semibold text-white">Gas Station Master Wallet</span>
                <p className="text-[11px] font-mono text-gray-400">
                  {vaultData.gasStation.address || "No configurada"}
                </p>
              </div>
              {vaultData.gasStation.address && vaultData.gasStation.address !== "No configurada" && (
                <a
                  href={`https://testnet.bscscan.com/address/${vaultData.gasStation.address}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-purple-400 hover:text-purple-300 font-mono text-[11px]"
                >
                  Ver en BscScan <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
