"use client";

import { useState } from "react";
import HistoryTable from "./HistoryTable";
import { QrCode, Copy, Check, AlertCircle } from "lucide-react";

interface DepositSectionProps {
  assignedDepositAddress?: string;
  depositsHistory: any[];
  showBalance?: boolean;
}

export default function DepositSection({
  assignedDepositAddress = "",
  depositsHistory = [],
  showBalance = true,
}: DepositSectionProps) {
  const [copied, setCopied] = useState(false);
  const [showToast, setShowToast] = useState(false);

  const isValidEvmAddress =
    typeof assignedDepositAddress === "string" &&
    assignedDepositAddress.startsWith("0x") &&
    assignedDepositAddress.length === 42;

  const qrCodeUrl = isValidEvmAddress
    ? `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${assignedDepositAddress}&color=000000&bgcolor=ffffff`
    : "";

  const copyToClipboard = (text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setShowToast(true);

    setTimeout(() => {
      setCopied(false);
      setShowToast(false);
    }, 3000);
  };

  const renderHighlightedAddress = (addr: string) => {
    if (!addr || addr.length < 14) return addr;
    const prefix = addr.substring(0, 8);
    const middle = addr.substring(8, addr.length - 6);
    const suffix = addr.substring(addr.length - 6);

    return (
      <span className="break-all font-mono leading-relaxed tracking-tight">
        <strong className="font-bold text-emerald-300">{prefix}</strong>
        <span className="text-emerald-500/80">{middle}</span>
        <strong className="font-bold text-emerald-300">{suffix}</strong>
      </span>
    );
  };

  return (
    <div className="space-y-6 relative">
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2 bg-emerald-950 border border-emerald-800/80 text-emerald-300 text-xs px-3.5 py-2.5 rounded-xl shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>¡Dirección copiada al portapapeles!</span>
        </div>
      )}

      <div className="bg-gray-900/80 border border-gray-800 p-5 sm:p-6 rounded-2xl backdrop-blur shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-gray-800/80 pb-3">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-gray-100">Dirección de Depósito Única</h2>
          </div>
        </div>

        <p className="text-xs text-gray-400">
          Los depósitos se acreditarán en tu cuenta de forma automática tras ser detectados en la red.
        </p>

        <div className="bg-amber-950/40 border border-amber-900/60 p-3.5 rounded-xl text-xs text-amber-300 leading-relaxed flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
          <span>
            <strong>Importante:</strong> Envía únicamente <strong>USDT</strong> o <strong>USDC</strong> mediante la red <strong>BNB Smart Chain (BEP20)</strong>.
          </span>
        </div>

        {isValidEvmAddress ? (
          <>
            <div className="flex flex-col items-center justify-center my-4">
              <div className="bg-white p-3.5 rounded-2xl shadow-xl border border-gray-200 inline-block">
                <img src={qrCodeUrl} alt="QR Depósito" className="w-36 h-36" />
              </div>
            </div>

            <div className="bg-gray-950 px-2.5 py-3 sm:px-3.5 rounded-xl border border-gray-800 text-[11px] sm:text-xs text-emerald-400 text-center select-all overflow-hidden">
              {renderHighlightedAddress(assignedDepositAddress)}
            </div>

            <button
              onClick={() => copyToClipboard(assignedDepositAddress)}
              className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-gray-950 font-bold py-3 rounded-xl text-xs transition shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copiar Dirección de Depósito</span>
                </>
              )}
            </button>
          </>
        ) : (
          <div className="p-6 bg-gray-950 border border-gray-800 rounded-xl text-center space-y-2">
            <p className="text-xs font-semibold text-amber-400">Sin dirección asignada</p>
            <p className="text-[11px] text-gray-500">
              {assignedDepositAddress && !assignedDepositAddress.startsWith("0x")
                ? assignedDepositAddress
                : "Obteniendo dirección única de custodia de la base de datos..."}
            </p>
          </div>
        )}
      </div>

      <HistoryTable
        title="Historial de Depósitos"
        transactions={depositsHistory}
        emptyMessage="No hay depósitos registrados todavía."
        showBalance={showBalance}
      />
    </div>
  );
}
