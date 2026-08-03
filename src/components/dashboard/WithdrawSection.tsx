"use client";

import { useState } from "react";
import HistoryTable from "./HistoryTable";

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
  const [message, setMessage] = useState("");

  const WITHDRAWAL_FEE = 1.0;
  const MIN_WITHDRAWAL = 5.0;

  const handleSetMaxAmount = () => {
    setAmount(totalBalance.toFixed(2));
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);

    if (isNaN(numericAmount) || numericAmount < MIN_WITHDRAWAL) {
      setMessage(`Error: El monto mínimo de retiro es de $${MIN_WITHDRAWAL.toFixed(2)} USD.`);
      return;
    }

    if (numericAmount > totalBalance) {
      setMessage("Error: Fondos insuficientes en tu balance disponible.");
      return;
    }

    if (!toAddress.startsWith("0x") || toAddress.length !== 42) {
      setMessage("Error: Ingrese una dirección EVM válida en red BSC (0x...).");
      return;
    }

    setWithdrawing(true);
    setMessage("");

    try {
      const res = await fetch("/api/wallet/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, currency, toAddress, amount: numericAmount }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setMessage(`¡Retiro exitoso! Tx Hash: ${data.txHash}`);
        setAmount("");
        setToAddress("");
        fetchData();
      } else {
        setMessage(`Error: ${data.error || "No se pudo procesar el retiro"}`);
      }
    } catch (err: any) {
      setMessage(`Error de conexión: ${err.message}`);
    } finally {
      setWithdrawing(false);
    }
  };

  const netReceiveAmount = Math.max(0, (parseFloat(amount) || 0) - WITHDRAWAL_FEE);

  return (
    <div className="space-y-6">
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl space-y-4">
        <h2 className="text-base font-bold text-zinc-200">Solicitar Retiro On-Chain</h2>
        <p className="text-xs text-zinc-400">
          Monto mínimo de retiro: <strong className="text-amber-400">${MIN_WITHDRAWAL.toFixed(2)} USD</strong>.
          Comisión de red: <strong className="text-zinc-300">${WITHDRAWAL_FEE.toFixed(2)} USD</strong>.
        </p>

        <form onSubmit={handleWithdraw} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-zinc-400 mb-1">Moneda a Recibir</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as "USDT" | "USDC")}
                className="w-full bg-zinc-950 border border-zinc-800 p-3 rounded-xl text-white"
              >
                <option value="USDT">USDT (BEP20)</option>
                <option value="USDC">USDC (BEP20)</option>
              </select>
            </div>
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-zinc-400">Monto A Retirar</label>
                <button
                  type="button"
                  onClick={handleSetMaxAmount}
                  className="text-[10px] text-green-400 hover:underline font-bold"
                >
                  MAX (${totalBalance.toFixed(2)})
                </button>
              </div>
              <input
                type="number"
                step="0.01"
                min={MIN_WITHDRAWAL}
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full bg-zinc-950 border border-zinc-800 p-3 rounded-xl text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-zinc-400 mb-1">Dirección de Destino en BSC</label>
            <input
              type="text"
              placeholder="0x..."
              value={toAddress}
              onChange={(e) => setToAddress(e.target.value)}
              required
              className="w-full bg-zinc-950 border border-zinc-800 p-3 rounded-xl text-white font-mono"
            />
          </div>

          {parseFloat(amount) > 0 && (
            <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800 space-y-1 font-mono text-[11px]">
              <div className="flex justify-between text-zinc-400">
                <span>Monto Solicitado:</span>
                <span>${parseFloat(amount).toFixed(2)} USD</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Comisión (Fee):</span>
                <span>-${WITHDRAWAL_FEE.toFixed(2)} USD</span>
              </div>
              <div className="flex justify-between text-green-400 font-bold border-t border-zinc-800 pt-1">
                <span>Recibirás en Metamask:</span>
                <span>{netReceiveAmount.toFixed(2)} {currency}</span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={withdrawing}
            className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-xl transition disabled:opacity-50"
          >
            {withdrawing ? "Procesando Transacción On-Chain..." : "Confirmar y Enviar Retiro"}
          </button>

          {message && (
            <div
              className={`p-3 rounded-xl font-mono border text-xs break-all ${
                message.startsWith("Error")
                  ? "bg-red-950/50 border-red-900 text-red-300"
                  : "bg-green-950/50 border-green-900 text-green-300"
              }`}
            >
              {message}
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
