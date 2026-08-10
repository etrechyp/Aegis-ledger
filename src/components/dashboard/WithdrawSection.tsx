"use client";

import { useState, useEffect } from "react";
import HistoryTable from "./HistoryTable";
import { ArrowUpRight, RefreshCw, AlertCircle, CheckCircle2, DollarSign, Percent, History } from "lucide-react";

interface WithdrawSectionProps {
  userId: string;
  totalBalance: number;
  withdrawalsHistory: any[];
  fetchData: () => void;
}

const CRYPTO_ICONS: Record<string, string> = {
  USDT: "https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@master/svg/color/usdt.svg",
  USDC: "https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@master/svg/color/usdc.svg",
  BNB: "https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@master/svg/color/bnb.svg",
};

export default function WithdrawSection({
  userId,
  totalBalance,
  withdrawalsHistory = [],
  fetchData,
}: WithdrawSectionProps) {
  const [currency, setCurrency] = useState<"USDT" | "USDC">("USDT");
  const [network, setNetwork] = useState("BEP20");
  const [amount, setAmount] = useState("");
  const [toAddress, setToAddress] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Tarifas sin valores por defecto estáticos para permitir Skeletons
  const [minWithdrawal, setMinWithdrawal] = useState<number | null>(null);
  const [withdrawalFeePercent, setWithdrawalFeePercent] = useState<number | null>(null);
  const [treasuryBalance, setTreasuryBalance] = useState<number | null>(null);
  const [loadingFees, setLoadingFees] = useState(true);

  // Dirección guardada en localStorage
  const [savedAddress, setSavedAddress] = useState<string | null>(null);

  useEffect(() => {
    // Cargar última dirección usada desde localStorage
    const lastAddr = localStorage.getItem(`last_withdraw_addr_${userId}`);
    if (lastAddr) {
      setSavedAddress(lastAddr);
    }

    const fetchFees = async () => {
      setLoadingFees(true);
      try {
        const res = await fetch("/api/admin/fees");
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.fees) {
            setMinWithdrawal(Number(data.fees.minWithdrawalUsd ?? 0));
            setWithdrawalFeePercent(Number(data.fees.withdrawalFeePercent ?? 0));
          }
        }
      } catch (err) {
        console.error("Error al cargar tarifas de retiro:", err);
      } finally {
        setLoadingFees(false);
      }
    };

    fetchFees();
  }, [userId]);

  // Consultar balance del Treasury para la moneda seleccionada
  useEffect(() => {
    const fetchTreasuryBalance = async () => {
      try {
        const res = await fetch(`/api/wallet/treasury-balance?currency=${currency}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setTreasuryBalance(Number(data.balance ?? 0));
          }
        }
      } catch (err) {
        console.error("Error obteniendo balance de Treasury:", err);
      }
    };

    fetchTreasuryBalance();
  }, [currency]);

  // Límite máximo disponible (El menor entre el saldo del usuario y el del Treasury)
  const effectiveMaxAmount = treasuryBalance !== null 
    ? Math.min(totalBalance, treasuryBalance) 
    : totalBalance;

  const handleSetMaxAmount = () => {
    setAmount(effectiveMaxAmount.toFixed(2));
  };

  const numericAmount = parseFloat(amount) || 0;
  const effectiveFeePercent = withdrawalFeePercent ?? 0;
  const effectiveMin = minWithdrawal ?? 0;
  const calculatedFee = (numericAmount * effectiveFeePercent) / 100;
  const netReceiveAmount = Math.max(0, numericAmount - calculatedFee);

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (minWithdrawal !== null && numericAmount < minWithdrawal) {
      setMessage({ type: "error", text: `El monto mínimo de retiro es de $${minWithdrawal.toFixed(2)} USD.` });
      return;
    }

    if (numericAmount > totalBalance) {
      setMessage({ type: "error", text: "Fondos insuficientes en tu balance disponible." });
      return;
    }

    if (treasuryBalance !== null && numericAmount > treasuryBalance) {
      setMessage({ type: "error", text: `El retiro supera la liquidez disponible en Treasury ($${treasuryBalance.toFixed(2)} ${currency}).` });
      return;
    }

    if (!toAddress.startsWith("0x") || toAddress.length !== 42) {
      setMessage({ type: "error", text: "Ingrese una dirección EVM válida en la red BNB Chain (0x...)." });
      return;
    }

    setWithdrawing(true);

    try {
      const res = await fetch("/api/wallet/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, currency, toAddress, amount: numericAmount }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        // Guardar dirección reciente
        localStorage.setItem(`last_withdraw_addr_${userId}`, toAddress);
        setSavedAddress(toAddress);

        setMessage({ type: "success", text: `¡Retiro procesado con éxito! Tx Hash: ${data.txHash}` });
        setAmount("");
        setToAddress("");
        fetchData();
      } else {
        setMessage({ type: "error", text: data.error || "No se pudo procesar la solicitud de retiro." });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: `Error de conexión: ${err.message}` });
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-900/80 border border-gray-800 p-5 sm:p-6 rounded-2xl backdrop-blur shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-gray-800/80 pb-3">
          <div className="flex items-center gap-2">
            <ArrowUpRight className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-gray-100">Solicitar Retiro On-Chain</h2>
          </div>
        </div>

        {/* Informes de Retiro Mínimo y Comisión mediante Skeletons */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
          <div className="flex items-center gap-1.5 text-gray-300">
            <DollarSign className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Retiro Mínimo:</span>
            {loadingFees || minWithdrawal === null ? (
              <div className="h-4 w-16 bg-gray-800 animate-pulse rounded" />
            ) : (
              <strong className="text-amber-300 font-mono font-bold">${minWithdrawal.toFixed(2)} USD</strong>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-gray-300">
            <Percent className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Comisión de Salida:</span>
            {loadingFees || withdrawalFeePercent === null ? (
              <div className="h-4 w-12 bg-gray-800 animate-pulse rounded" />
            ) : (
              <strong className="text-emerald-300 font-mono font-bold">{withdrawalFeePercent.toFixed(2)}%</strong>
            )}
          </div>
        </div>

        <form onSubmit={handleWithdraw} className="space-y-4 text-xs pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Moneda a Recibir */}
            <div>
              <label className="block text-gray-400 mb-1 font-medium">Moneda a Recibir</label>
              <div className="relative flex items-center">
                <div className="absolute left-3 flex items-center pointer-events-none">
                  <img
                    src={CRYPTO_ICONS[currency]}
                    alt={currency}
                    className="w-5 h-5 shrink-0 rounded-full"
                  />
                </div>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as "USDT" | "USDC")}
                  className="w-full bg-gray-950 border border-gray-800 focus:border-emerald-500 rounded-xl pl-10 pr-3 py-3 text-white focus:outline-none transition appearance-none cursor-pointer font-medium"
                >
                  <option value="USDT">USDT (Tether USD)</option>
                  <option value="USDC">USDC (USD Coin)</option>
                </select>
              </div>
            </div>

            {/* Red de Destino */}
            <div>
              <label className="block text-gray-400 mb-1 font-medium">Red de Destino</label>
              <div className="relative flex items-center">
                <div className="absolute left-3 flex items-center pointer-events-none">
                  <img
                    src={CRYPTO_ICONS.BNB}
                    alt="BNB Chain"
                    className="w-5 h-5 shrink-0 rounded-full"
                  />
                </div>
                <select
                  value={network}
                  onChange={(e) => setNetwork(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-800 focus:border-emerald-500 rounded-xl pl-10 pr-3 py-3 text-white focus:outline-none transition appearance-none cursor-pointer font-medium"
                >
                  <option value="BEP20">BNB Smart Chain (BEP20)</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-gray-400 font-medium">Monto a Retirar</label>
              <button
                type="button"
                onClick={handleSetMaxAmount}
                className="text-[10px] text-emerald-400 hover:text-emerald-300 transition font-bold font-mono cursor-pointer"
              >
                MAX (${effectiveMaxAmount.toFixed(2)})
              </button>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-mono text-xs">$</span>
              <input
                type="number"
                step="0.01"
                min={effectiveMin}
                max={effectiveMaxAmount}
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full bg-gray-950 border border-gray-800 focus:border-emerald-500 rounded-xl pl-7 pr-12 py-3 text-white font-mono focus:outline-none transition"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 font-mono text-[10px]">USD</span>
            </div>
            {treasuryBalance !== null && totalBalance > treasuryBalance && (
              <p className="text-[10px] text-amber-400 mt-1">
                Límite de retiro temporalmente ajustado al disponible en Treasury (${treasuryBalance.toFixed(2)} {currency}).
              </p>
            )}
          </div>

          <div>
            <label className="block text-gray-400 mb-1 font-medium">Dirección de Destino (EVM)</label>
            <input
              type="text"
              placeholder="0x..."
              value={toAddress}
              onChange={(e) => setToAddress(e.target.value)}
              required
              className="w-full bg-gray-950 border border-gray-800 focus:border-emerald-500 rounded-xl p-3 text-white font-mono focus:outline-none transition"
            />

            {/* Tarjeta de Dirección Reciente / Usada */}
            {savedAddress && (
              <div className="mt-2 p-2.5 bg-gray-950/80 border border-gray-800/80 rounded-xl flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-2 overflow-hidden">
                  <History className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="text-gray-400 truncate">
                    Última usada: <strong className="text-gray-200 font-mono">{savedAddress}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setToAddress(savedAddress)}
                  className="text-emerald-400 hover:text-emerald-300 font-semibold shrink-0 cursor-pointer text-[10px] bg-emerald-950/50 px-2 py-1 rounded border border-emerald-800/50"
                >
                  Usar
                </button>
              </div>
            )}
          </div>

          {numericAmount > 0 && (
            <div className="bg-gray-950 p-4 rounded-xl border border-gray-800 space-y-2 font-mono text-[11px]">
              <div className="flex justify-between text-gray-400">
                <span>Monto Solicitado:</span>
                <span>${numericAmount.toFixed(2)} USD</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Comisión de Retiro ({effectiveFeePercent.toFixed(2)}%):</span>
                <span className="text-amber-400">-${calculatedFee.toFixed(2)} USD</span>
              </div>
              <div className="flex justify-between text-emerald-400 font-bold border-t border-gray-800/80 pt-2 text-xs">
                <span>Neto a recibir en Wallet:</span>
                <span className="flex items-center gap-1.5">
                  <img src={CRYPTO_ICONS[currency]} alt={currency} className="w-3.5 h-3.5 rounded-full inline" />
                  {netReceiveAmount.toFixed(2)} {currency}
                </span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={withdrawing || loadingFees}
            className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-gray-950 font-bold py-3 rounded-xl transition shadow-lg shadow-emerald-500/20 disabled:opacity-50 cursor-pointer text-xs"
          >
            {withdrawing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-gray-950" />
                <span>Procesando Transacción On-Chain...</span>
              </>
            ) : (
              <>
                <ArrowUpRight className="w-4 h-4 text-gray-950" />
                <span>Confirmar y Enviar Retiro</span>
              </>
            )}
          </button>

          {message && (
            <div
              className={`p-4 rounded-xl border text-xs flex items-center gap-3 font-mono ${
                message.type === "success"
                  ? "bg-emerald-950/40 border-emerald-800 text-emerald-300"
                  : "bg-red-950/40 border-red-800 text-red-300"
              }`}
            >
              {message.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              )}
              <span className="break-all">{message.text}</span>
            </div>
          )}
        </form>
      </div>

      <HistoryTable
        title="Historial de Retiros"
        transactions={withdrawalsHistory}
        emptyMessage="No hay retiros registrados todavía."
      />
    </div>
  );
}
