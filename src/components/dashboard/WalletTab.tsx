"use client";

import { useState } from "react";
import HistoryTable from "./HistoryTable";

interface WalletTabProps {
  assignedDepositAddress: string;
  balances: any[];
  depositsHistory: any[];
  withdrawalsHistory: any[];
  userId: string;
  fetchData: () => void;
}

export default function WalletTab({
  assignedDepositAddress,
  balances,
  depositsHistory,
  withdrawalsHistory,
  userId,
  fetchData,
}: WalletTabProps) {
  const [subTab, setSubTab] = useState<"deposit" | "withdraw">("deposit");

  // Retiros state
  const [currency, setCurrency] = useState("USDT");
  const [amount, setAmount] = useState("");
  const [toAddress, setToAddress] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);
  const [message, setMessage] = useState("");

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${assignedDepositAddress}&color=000000&bgcolor=ffffff`;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("¡Dirección copiada!");
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (numericAmount < 5) {
      setMessage("Error: El monto mínimo de retiro es de 5.00 USDT/USDC.");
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
        setMessage(`¡Retiro exitoso! Hash: ${data.txHash}`);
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

  return (
    <div className="space-y-6">
      {/* Cards de Balances Rápidos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl shadow-xl">
          <p className="text-xs text-zinc-400">Saldo Disponible</p>
          <p className="text-2xl font-mono font-bold text-green-400 mt-1">
            {balances.length > 0 ? `${balances[0].balance.toFixed(2)} USDT` : "0.00 USDT"}
          </p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl shadow-xl">
          <p className="text-xs text-zinc-400">Saldo Retenido (Escrow)</p>
          <p className="text-2xl font-mono font-bold text-amber-400 mt-1">0.00 USDT</p>
        </div>
      </div>

      {/* Tabs Depósito / Retiro */}
      <div className="flex bg-zinc-900 p-1.5 rounded-2xl border border-zinc-800 gap-2">
        <button
          onClick={() => setSubTab("deposit")}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition ${
            subTab === "deposit" ? "bg-green-600 text-white shadow" : "text-zinc-400 hover:text-white"
          }`}
        >
          📥 Depósitos (BEP20)
        </button>
        <button
          onClick={() => setSubTab("withdraw")}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition ${
            subTab === "withdraw" ? "bg-green-600 text-white shadow" : "text-zinc-400 hover:text-white"
          }`}
        >
          📤 Retiros On-Chain
        </button>
      </div>

      {/* Sección Depósito */}
      {subTab === "deposit" && (
        <div className="space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl space-y-4">
            <h2 className="text-base font-bold text-zinc-200 border-b border-zinc-800 pb-2">
              Dirección de Depósito (BEP20)
            </h2>
            <p className="text-xs text-zinc-400">Depósitos libres de monto mínimo.</p>

            <div className="bg-amber-950/40 border border-amber-900/60 p-3.5 rounded-xl text-xs text-amber-300 leading-relaxed">
              ⚠️ <strong>Advertencia importante:</strong> Solo debe enviar tokens <strong>USDT</strong> o <strong>USDC</strong> por la red BEP20.
            </div>

            <div className="flex flex-col items-center justify-center my-4">
              <div className="bg-white p-2 rounded-xl border border-zinc-700 shadow">
                <img src={qrCodeUrl} alt="QR Depósito" className="w-32 h-32 rounded" />
              </div>
            </div>

            <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800 font-mono text-xs text-green-300 break-all text-center">
              {assignedDepositAddress}
            </div>

            <button
              onClick={() => copyToClipboard(assignedDepositAddress)}
              className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-medium py-2.5 rounded-xl text-xs transition"
            >
              📋 Copiar Dirección
            </button>
          </div>

          {/* Tabla de Historial abajo */}
          <HistoryTable
            title="Historial de Depósitos"
            transactions={depositsHistory}
            emptyMessage="No hay depósitos registrados todavía."
          />
        </div>
      )}

      {/* Sección Retiro */}
      {subTab === "withdraw" && (
        <div className="space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl space-y-4">
            <h2 className="text-base font-bold text-zinc-200">Solicitar Retiro On-Chain</h2>
            <p className="text-xs text-zinc-400">
              El <strong className="text-amber-400">monto mínimo de retiro es 5.00 USDT o USDC</strong>.
            </p>

            <form onSubmit={handleWithdraw} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-zinc-400 mb-1">Moneda</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 p-3 rounded-xl text-white"
                  >
                    <option value="USDT">USDT</option>
                    <option value="USDC">USDC</option>
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Monto (Mínimo 5.00)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="5"
                    placeholder="5.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 p-3 rounded-xl text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Dirección de Destino (BEP20)</label>
                <input
                  type="text"
                  placeholder="0x..."
                  value={toAddress}
                  onChange={(e) => setToAddress(e.target.value)}
                  required
                  className="w-full bg-zinc-950 border border-zinc-800 p-3 rounded-xl text-white font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={withdrawing}
                className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-xl transition disabled:opacity-50"
              >
                {withdrawing ? "Procesando Transacción..." : "Confirmar y Enviar Retiro"}
              </button>

              {message && (
                <div
                  className={`p-3 rounded-xl font-mono border ${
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

          {/* Tabla de Historial abajo */}
          <HistoryTable
            title="Historial de Retiros"
            transactions={withdrawalsHistory}
            emptyMessage="No hay retiros registrados todavía."
          />
        </div>
      )}
    </div>
  );
}
