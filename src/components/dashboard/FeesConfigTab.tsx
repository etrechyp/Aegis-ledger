"use client";

import { useState, useEffect } from "react";
import {
  Sliders,
  Percent,
  Save,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Coins,
  ShieldCheck,
  ArrowUpRight,
  DollarSign,
} from "lucide-react";

interface FeeState {
  minWithdrawalUsd: number | "";
  withdrawalFeePercent: number | "";
  currenciesFeePercent: number | "";
  itemsFeePercent: number | "";
  accountsFeePercent: number | "";
  giftCardsFeePercent: number | "";
  p2pEscrowFeePercent: number | "";
}

const DEFAULT_FEES: FeeState = {
  minWithdrawalUsd: 20.0,
  withdrawalFeePercent: 5.0,
  currenciesFeePercent: 1.5,
  itemsFeePercent: 2.5,
  accountsFeePercent: 5.0,
  giftCardsFeePercent: 3.0,
  p2pEscrowFeePercent: 1.0,
};

export default function FeesConfigTab() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [fees, setFees] = useState<FeeState>(DEFAULT_FEES);

  const fetchFees = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/fees");
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.fees) {
          setFees({
            minWithdrawalUsd: data.fees.minWithdrawalUsd ?? DEFAULT_FEES.minWithdrawalUsd,
            withdrawalFeePercent: data.fees.withdrawalFeePercent ?? DEFAULT_FEES.withdrawalFeePercent,
            currenciesFeePercent: data.fees.currenciesFeePercent ?? DEFAULT_FEES.currenciesFeePercent,
            itemsFeePercent: data.fees.itemsFeePercent ?? DEFAULT_FEES.itemsFeePercent,
            accountsFeePercent: data.fees.accountsFeePercent ?? DEFAULT_FEES.accountsFeePercent,
            giftCardsFeePercent: data.fees.giftCardsFeePercent ?? DEFAULT_FEES.giftCardsFeePercent,
            p2pEscrowFeePercent: data.fees.p2pEscrowFeePercent ?? DEFAULT_FEES.p2pEscrowFeePercent,
          });
        }
      } else {
        setMessage({ type: "error", text: "No se pudo cargar la configuración de tarifas." });
      }
    } catch {
      setMessage({ type: "error", text: "Error de conexión al cargar tarifas." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFees();
  }, []);

  const handleChange = (field: keyof FeeState, val: string) => {
    if (val === "") {
      setFees((prev) => ({ ...prev, [field]: "" }));
      return;
    }
    const parsed = parseFloat(val);
    setFees((prev) => ({
      ...prev,
      [field]: isNaN(parsed) ? "" : parsed,
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);

    const payload = {
      minWithdrawalUsd: Number(fees.minWithdrawalUsd) || 0,
      withdrawalFeePercent: Number(fees.withdrawalFeePercent) || 0,
      currenciesFeePercent: Number(fees.currenciesFeePercent) || 0,
      itemsFeePercent: Number(fees.itemsFeePercent) || 0,
      accountsFeePercent: Number(fees.accountsFeePercent) || 0,
      giftCardsFeePercent: Number(fees.giftCardsFeePercent) || 0,
      p2pEscrowFeePercent: Number(fees.p2pEscrowFeePercent) || 0,
    };

    try {
      const res = await fetch("/api/admin/fees", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setMessage({ type: "success", text: "¡Configuración de tarifas guardada exitosamente!" });
      } else {
        setMessage({ type: "error", text: data.message || "Error al guardar los cambios." });
      }
    } catch {
      setMessage({ type: "error", text: "Error al enviar la solicitud al servidor." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-900/60 border border-purple-900/40 p-8 rounded-2xl flex items-center justify-center gap-3 text-xs text-purple-300 backdrop-blur">
        <RefreshCw className="w-4 h-4 animate-spin text-purple-400" />
        <span>Cargando parámetros globales de tarifas...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gray-900/60 border border-purple-900/50 p-6 rounded-2xl backdrop-blur space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-purple-400" />
            <h2 className="text-base font-bold text-purple-300">
              Ajustes Globales de Comisiones y Tarifas (USD)
            </h2>
          </div>
          <button
            onClick={fetchFees}
            className="p-2 text-gray-400 hover:text-white bg-gray-800/60 rounded-xl border border-gray-700 transition"
            title="Recargar Tarifas"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="text-xs text-gray-400">
          Modifica los parámetros de cobro del protocolo. Todos los balances internos se mantienen en USD, y las reglas de retiro aplican por igual si el usuario elige cobrar en USDT o USDC.
        </p>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center gap-3 ${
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
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Parámetros de Retiro */}
        <div className="bg-gray-900/60 border border-gray-800 p-5 rounded-2xl space-y-4 backdrop-blur md:col-span-2">
          <div className="flex items-center justify-between border-b border-gray-800 pb-3">
            <div className="flex items-center gap-2">
              <ArrowUpRight className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Reglas y Comisiones de Salida / Retiro (USDT / USDC)
              </h3>
            </div>
            <span className="text-[10px] font-mono bg-emerald-950 text-emerald-400 border border-emerald-800/80 px-2 py-0.5 rounded-full">
              Retiro Crypto
            </span>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Campo 1: Retiro Mínimo */}
            <div className="bg-gray-950 border border-gray-800/80 p-4 rounded-xl space-y-2">
              <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                Monto Mínimo de Retiro
              </label>
              <p className="text-[11px] text-gray-400">
                Monto mínimo en USD que un usuario debe solicitar para procesar un retiro.
              </p>
              <div className="relative pt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-mono">
                  $
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={fees.minWithdrawalUsd ?? ""}
                  onChange={(e) => handleChange("minWithdrawalUsd", e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-7 pr-12 py-2 text-xs font-mono text-emerald-400 font-bold focus:outline-none focus:border-emerald-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-[10px] font-mono">
                  USD
                </span>
              </div>
            </div>

            {/* Campo 2: Porcentaje de Comisión */}
            <div className="bg-gray-950 border border-gray-800/80 p-4 rounded-xl space-y-2">
              <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-emerald-400" />
                Porcentaje Comisión de Retiro
              </label>
              <p className="text-[11px] text-gray-400">
                Porcentaje que se deducirá del monto total solicitado al retirar hacia la red.
              </p>
              <div className="relative pt-1">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={fees.withdrawalFeePercent ?? ""}
                  onChange={(e) => handleChange("withdrawalFeePercent", e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-xs font-mono text-emerald-400 font-bold focus:outline-none focus:border-emerald-500"
                />
                <Percent className="w-3.5 h-3.5 text-gray-500 absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          </div>
        </div>

        {/* Tarifas de Mercado Escrow (%) */}
        <div className="bg-gray-900/60 border border-gray-800 p-5 rounded-2xl space-y-4 backdrop-blur">
          <div className="flex items-center gap-2 border-b border-gray-800 pb-3">
            <Coins className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Comisiones Mercado Escrow P2P (%)
            </h3>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-400 block mb-1">
                Monedas & Divisas (Currencies)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={fees.currenciesFeePercent ?? ""}
                  onChange={(e) => handleChange("currenciesFeePercent", e.target.value)}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-xs font-mono text-amber-300 focus:outline-none focus:border-amber-500"
                />
                <Percent className="w-3.5 h-3.5 text-gray-500 absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div>
              <label className="text-xs text-gray-400 block mb-1">
                Items & Objetos Digitales
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={fees.itemsFeePercent ?? ""}
                  onChange={(e) => handleChange("itemsFeePercent", e.target.value)}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-xs font-mono text-amber-300 focus:outline-none focus:border-amber-500"
                />
                <Percent className="w-3.5 h-3.5 text-gray-500 absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div>
              <label className="text-xs text-gray-400 block mb-1">
                Cuentas de Juego & Perfiles
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={fees.accountsFeePercent ?? ""}
                  onChange={(e) => handleChange("accountsFeePercent", e.target.value)}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-xs font-mono text-amber-300 focus:outline-none focus:border-amber-500"
                />
                <Percent className="w-3.5 h-3.5 text-gray-500 absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          </div>
        </div>

        {/* Tarifas de GiftCards y Tratos Directos */}
        <div className="bg-gray-900/60 border border-gray-800 p-5 rounded-2xl space-y-4 backdrop-blur">
          <div className="flex items-center gap-2 border-b border-gray-800 pb-3">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Gift Cards & Tratos Personalizados (%)
            </h3>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-400 block mb-1">
                Gift Cards & Tarjetas de Regalo
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={fees.giftCardsFeePercent ?? ""}
                  onChange={(e) => handleChange("giftCardsFeePercent", e.target.value)}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-500"
                />
                <Percent className="w-3.5 h-3.5 text-gray-500 absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div>
              <label className="text-xs text-gray-400 block mb-1">
                Comisión Base Trato Directo Escrow P2P
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={fees.p2pEscrowFeePercent ?? ""}
                  onChange={(e) => handleChange("p2pEscrowFeePercent", e.target.value)}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-500"
                />
                <Percent className="w-3.5 h-3.5 text-gray-500 absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition shadow-lg shadow-purple-600/20"
        >
          {saving ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{saving ? "Guardando Tarifas..." : "Guardar Cambios de Tarifas"}</span>
        </button>
      </div>
    </div>
  );
}
