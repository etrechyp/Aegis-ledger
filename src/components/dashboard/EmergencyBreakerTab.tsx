"use client";

import { useState, useEffect } from "react";
import { AlertTriangle, Power, ShieldAlert, CheckCircle2, RefreshCw } from "lucide-react";

export default function EmergencyBreakerTab() {
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [emergencyPaused, setEmergencyPaused] = useState(false);
  const [pauseReason, setPauseReason] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchState = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/emergency");
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.state) {
          setEmergencyPaused(data.state.emergencyPaused);
          setPauseReason(data.state.pauseReason || "");
        }
      }
    } catch {
      setMessage({ type: "error", text: "Error al conectar con el servidor de emergencia." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
  }, []);

  const handleToggle = async () => {
    const newState = !emergencyPaused;
    if (newState && !pauseReason.trim()) {
      setMessage({ type: "error", text: "Debes especificar una razón o motivo para activar el switch de emergencia." });
      return;
    }

    if (!confirm(newState ? "¿Estás seguro de PAUSAR todo el sistema globalmente?" : "¿Estás seguro de REANUDAR las operaciones del sistema?")) {
      return;
    }

    setUpdating(true);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/emergency", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emergencyPaused: newState,
          pauseReason: newState ? pauseReason : "",
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setEmergencyPaused(data.state.emergencyPaused);
        setPauseReason(data.state.pauseReason || "");
        setMessage({ type: "success", text: data.message });
      } else {
        setMessage({ type: "error", text: data.message || "Error al actualizar el estado." });
      }
    } catch {
      setMessage({ type: "error", text: "Error de red al procesar la solicitud de emergencia." });
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-red-950/20 border border-red-900/40 p-8 rounded-2xl flex items-center justify-center gap-3 text-xs text-red-300 backdrop-blur">
        <RefreshCw className="w-4 h-4 animate-spin text-red-400" />
        <span>Verificando estado del Circuit Breaker global...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-red-950/30 border border-red-900/60 p-6 rounded-2xl backdrop-blur space-y-3 shadow-2xl">
        <div className="flex items-center justify-between border-b border-red-900/50 pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-500 animate-pulse" />
            <h2 className="text-base font-bold text-red-400">
              Switch de Emergencia / Circuit Breaker Global
            </h2>
          </div>
          <span
            className={`text-[10px] font-mono px-3 py-1 rounded-full border flex items-center gap-1.5 font-bold ${
              emergencyPaused
                ? "bg-red-950 text-red-400 border-red-700 animate-pulse"
                : "bg-emerald-950 text-emerald-400 border-emerald-800"
            }`}
          >
            <ShieldAlert className="w-3 h-3" />
            {emergencyPaused ? "SISTEMA PAUSADO (EMERGENCIA)" : "SISTEMA OPERATIVO"}
          </span>
        </div>

        <p className="text-xs text-gray-400 leading-relaxed">
          Este interruptor maestro permite congelar de forma inmediata y global la ingesta de nuevos depósitos, las solicitudes de retiro y la creación de tratos Escrow ante incidentes críticos de seguridad o brechas técnicas detectadas.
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
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <div className="bg-gray-900/80 border border-gray-800 p-6 rounded-2xl backdrop-blur space-y-4">
        <div className="space-y-2">
          <label className="text-xs font-bold text-gray-300 block">
            Motivo de Pausa / Incidente Crítico (Obligatorio para activar pausa)
          </label>
          <input
            type="text"
            placeholder="Ej: Mantenimiento extraordinario de nodos BSC o revisión de seguridad en pasarela..."
            value={pauseReason}
            onChange={(e) => setPauseReason(e.target.value)}
            disabled={emergencyPaused && !updating}
            className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2.5 text-xs text-gray-200 focus:outline-none focus:border-red-500 font-sans"
          />
        </div>

        <div className="pt-2 flex items-center justify-between border-t border-gray-800/80 pt-4">
          <div className="text-[11px] text-gray-400">
            Acción exclusiva y restringida para el rol <strong className="text-red-400 font-mono">Founder</strong>.
          </div>

          <button
            onClick={handleToggle}
            disabled={updating}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-xs transition shadow-lg cursor-pointer ${
              emergencyPaused
                ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20"
                : "bg-red-600 hover:bg-red-500 text-white shadow-red-600/20"
            } disabled:opacity-50`}
          >
            {updating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Power className="w-4 h-4" />
            )}
            <span>
              {updating
                ? "Procesando Estado..."
                : emergencyPaused
                ? "Reanudar Operaciones del Sistema"
                : "¡Activar Switch de Emergencia!"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
