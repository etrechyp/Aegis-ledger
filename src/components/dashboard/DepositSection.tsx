"use client";
import HistoryTable from "./HistoryTable";
import { QrCode, Copy, ShieldCheck, AlertCircle } from "lucide-react";

interface DepositSectionProps {
  assignedDepositAddress?: string;
  depositsHistory: any[];
}

export default function DepositSection({
  assignedDepositAddress = "",
  depositsHistory = [],
}: DepositSectionProps) {
  const isValidEvmAddress =
    typeof assignedDepositAddress === "string" &&
    assignedDepositAddress.startsWith("0x") &&
    assignedDepositAddress.length === 42;

  const qrCodeUrl = isValidEvmAddress
    ? `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${assignedDepositAddress}&color=ffffff&bgcolor=090d16`
    : "";

  const copyToClipboard = (text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    alert("¡Dirección copiada!");
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-900/80 border border-gray-800 p-6 rounded-2xl backdrop-blur shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-gray-800/80 pb-3">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-gray-100">Dirección de Depósito Única (BEP20)</h2>
          </div>
          <span className="text-[10px] font-mono bg-emerald-950/60 text-emerald-400 border border-emerald-800/80 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" /> Red BSC
          </span>
        </div>

        <p className="text-xs text-gray-400">Depósitos procesados automáticamente tras 12 confirmaciones en red.</p>

        <div className="bg-amber-950/40 border border-amber-900/60 p-3.5 rounded-xl text-xs text-amber-300 leading-relaxed flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
          <span>
            <strong>Importante:</strong> Envía únicamente <strong>USDT</strong> o <strong>USDC</strong> mediante la red <strong>BNB Smart Chain (BEP20)</strong>.
          </span>
        </div>

        {isValidEvmAddress ? (
          <>
            <div className="flex flex-col items-center justify-center my-4">
              <div className="bg-gray-950 p-3 rounded-2xl border border-gray-800 shadow-inner">
                <img src={qrCodeUrl} alt="QR Depósito" className="w-36 h-36 rounded-xl" />
              </div>
            </div>

            <div className="bg-gray-950 p-3.5 rounded-xl border border-gray-800 font-mono text-xs text-emerald-400 break-all text-center select-all">
              {assignedDepositAddress}
            </div>

            <button
              onClick={() => copyToClipboard(assignedDepositAddress)}
              className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-gray-950 font-bold py-3 rounded-xl text-xs transition shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              <span>Copiar Dirección de Depósito</span>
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
      />
    </div>
  );
}
