"use client";

import { useState, useEffect } from "react";
import HistoryTable from "./HistoryTable";
import { ArrowUpRight, RefreshCw, AlertCircle, CheckCircle2, ShieldCheck, DollarSign, Percent } from "lucide-react";

interface WithdrawSectionProps {
  userId: string;
  totalBalance: number;
  withdrawalsHistory: any[];
  fetchData: () => void;
}

export default function WithdrawSection({
  userId,
  totalBalance,
  withdrawalsHistory = [],
  fetchData,
}: WithdrawSectionProps) {
  const [currency, setCurrency] = useState<"USDT" | "USDC">("USDT");
  const [amount, setAmount] = useState("");
  const [toAddress, setToAddress] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [minWithdrawal, setMinWithdrawal] = useState(20.0);
  const [withdrawalFeePercent, setWithdrawalFeePercent] = useState(5.0);

  useEffect(() => {
    const fetchFees = async () => {
      try {
        const res = await fetch("/api/admin/fees");
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.fees) {
            setMinWithdrawal(data.fees.minWithdrawalUsd ?? 20.0);
            setWithdrawalFeePercent(data.fees.withdrawalFeePercent ?? 5.0);
          }
        }
      } catch (err) {
        console.error("Error al cargar tarifas de retiro:", err);
      }
    };
    fetchFees();
  }, []);

  const handleSetMaxAmount = () => {
    setAmount(totalBalance.toFixed(2));
  };

  const numericAmount = parseFloat(amount) || 0;
  const calculatedFee = (numericAmount * withdrawalFeePercent) / 100;
  const netReceiveAmount = Math.max(0, numericAmount - calculatedFee);

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (isNaN(numericAmount) || numericAmount < minWithdrawal) {
      setMessage({ type: "error", text: `El monto mínimo de retiro es de $${minWithdrawal.toFixed(2)} USD.` });
      return;
    }

    if (numericAmount > totalBalance) {
      setMessage({ type: "error", text: "Fondos insuficientes en tu balance disponible." });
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
      <div className="bg-gray-900/80 border border-gray-800 p-6 rounded-2xl backdrop-blur shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-gray-800/80 pb-3">
          <div className="flex items-center gap-2">
            <ArrowUpRight className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-gray-100">Solicitar Retiro On-Chain</h2>
          </div>
          <span className="text-[10px] font-mono bg-emerald-950/60 text-emerald-400 border border-emerald-800/80 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" /> BEP20 Network
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400">
          <span className="flex items-center gap-1 bg-gray-950 px-3 py-1.5 rounded-xl border border-gray-800">
            <DollarSign className="w-3.5 h-3.5 text-amber-400" />
            Retiro Mínimo: <strong className="text-amber-300 font-mono">${minWithdrawal.toFixed(2)} USD</strong>
          </span>
          <span className="flex items-center gap-1 bg-gray-950 px-3 py-1.5 rounded-xl border border-gray-800">
            <Percent className="w-3.5 h-3.5 text-emerald-400" />
            Comisión de Salida: <strong className="text-emerald-300 font-mono">{withdrawalFeePercent.toFixed(2)}%</strong>
          </span>
        </div>

        <form onSubmit={handleWithdraw} className="space-y-4 text-xs pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-400 mb-1 font-medium">Moneda a Recibir</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as "USDT" | "USDC")}
                className="w-full bg-gray-950 border border-gray-800 focus:border-emerald-500 rounded-xl p-3 text-white focus:outline-none transition"
              >
                <option value="USDT">USDT (BEP20 - BNB Chain)</option>
                <option value="USDC">USDC (BEP20 - BNB Chain)</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-gray-400 font-medium">Monto a Retirar</label>
                <button
                  type="button"
                  onClick={handleSetMaxAmount}
                  className="text-[10px] text-emerald-400 hover:text-emerald-300 transition font-bold font-mono cursor-pointer"
                >
                  MAX (${totalBalance.toFixed(2)})
                </button>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-mono text-xs">$</span>
                <input
                  type="number"
                  step="0.01"
                  min={minWithdrawal}
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  className="w-full bg-gray-950 border border-gray-800 focus:border-emerald-500 rounded-xl pl-7 pr-12 py-3 text-white font-mono focus:outline-none transition"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 font-mono text-[10px]">USD</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-gray-400 mb-1 font-medium">Dirección de Destino (BNB Chain / BEP20)</label>
            <input
              type="text"
              placeholder="0x..."
              value={toAddress}
              onChange={(e) => setToAddress(e.target.value)}
              required
              className="w-full bg-gray-950 border border-gray-800 focus:border-emerald-500 rounded-xl p-3 text-white font-mono focus:outline-none transition"
            />
          </div>

          {numericAmount > 0 && (
            <div className="bg-gray-950 p-4 rounded-xl border border-gray-800 space-y-2 font-mono text-[11px]">
              <div className="flex justify-between text-gray-400">
                <span>Monto Solicitado:</span>
                <span>${numericAmount.toFixed(2)} USD</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Comisión de Retiro ({withdrawalFeePercent.toFixed(2)}%):</span>
                <span className="text-amber-400">-${calculatedFee.toFixed(2)} USD</span>
              </div>
              <div className="flex justify-between text-emerald-400 font-bold border-t border-gray-800/80 pt-2 text-xs">
                <span>Neto a recibir en Wallet:</span>
                <span>{netReceiveAmount.toFixed(2)} {currency}</span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={withdrawing}
            className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-gray-950 font-bold py-3.5 rounded-xl transition shadow-lg shadow-emerald-500/20 disabled:opacity-50 cursor-pointer"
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
