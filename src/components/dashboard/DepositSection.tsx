"use client";

import HistoryTable from "./HistoryTable";

interface DepositSectionProps {
  assignedDepositAddress?: string;
  depositsHistory: any[];
}

export default function DepositSection({
  assignedDepositAddress = "",
  depositsHistory = [],
}: DepositSectionProps) {
  // Validar si es una dirección EVM válida (empieza con 0x y tiene 42 caracteres)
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
    alert("¡Dirección copiada!");
  };

  return (
    <div className="space-y-6">
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl space-y-4">
        <h2 className="text-base font-bold text-zinc-200 border-b border-zinc-800 pb-2">
          Dirección de Depósito Única (BEP20)
        </h2>
        <p className="text-xs text-zinc-400">Depósitos procesados tras 12 confirmaciones en red.</p>

        <div className="bg-amber-950/40 border border-amber-900/60 p-3.5 rounded-xl text-xs text-amber-300 leading-relaxed">
          ⚠️ <strong>Importante:</strong> Envía únicamente <strong>USDT</strong> o <strong>USDC</strong> mediante la red <strong>BNB Smart Chain (BEP20)</strong>.
        </div>

        {isValidEvmAddress ? (
          <>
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
          </>
        ) : (
          <div className="p-6 bg-zinc-950 border border-zinc-800 rounded-xl text-center space-y-2">
            <p className="text-xs font-semibold text-amber-400">Sin dirección asignada</p>
            <p className="text-[11px] text-zinc-400">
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
