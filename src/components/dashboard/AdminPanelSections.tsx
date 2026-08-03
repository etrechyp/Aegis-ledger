"use client";

import { Scale, ShieldCheck, Ban, Sliders, BarChart3 } from "lucide-react";
import { TabType } from "./DashboardNav";

interface AdminPanelSectionsProps {
  activeTab: TabType;
  isStaff: boolean;
  isGod: boolean;
}

export default function AdminPanelSections({ activeTab, isStaff, isGod }: AdminPanelSectionsProps) {
  if (!isStaff) return null;

  return (
    <>
      {activeTab === "disputes" && (
        <div className="bg-gray-900/60 border border-amber-900/50 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
          <h3 className="text-sm font-bold text-amber-400 flex items-center gap-2">
            <Scale className="w-4 h-4" /> Panel de Arbitraje de Disputas Escrow
          </h3>
          <p className="text-gray-400">Sin disputas activas requiriendo intervención técnica.</p>
        </div>
      )}

      {activeTab === "kyc_reviews" && (
        <div className="bg-gray-900/60 border border-amber-900/50 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
          <h3 className="text-sm font-bold text-amber-400 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" /> Revisión de Solicitudes KYC
          </h3>
          <p className="text-gray-400">No hay verificaciones de identidad pendientes por revisar.</p>
        </div>
      )}

      {activeTab === "bans" && (
        <div className="bg-gray-900/60 border border-amber-900/50 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
          <h3 className="text-sm font-bold text-amber-400 flex items-center gap-2">
            <Ban className="w-4 h-4" /> Centro de Baneos & Moderación
          </h3>
          <p className="text-gray-400">Búsqueda de usuarios por email/username para aplicar sanciones.</p>
        </div>
      )}

      {isGod && (
        <>
          {activeTab === "fees_config" && (
            <div className="bg-gray-900/60 border border-cyan-900/50 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
              <h3 className="text-sm font-bold text-cyan-400 flex items-center gap-2">
                <Sliders className="w-4 h-4" /> Ajustes de Fees del Protocolo (God Only)
              </h3>
              <p className="text-gray-400">
                Configuración de comisiones P2P para Currencies, Items, Cuentas y Gift Cards.
              </p>
            </div>
          )}

          {activeTab === "global_stats" && (
            <div className="bg-gray-900/60 border border-cyan-900/50 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
              <h3 className="text-sm font-bold text-cyan-400 flex items-center gap-2">
                <BarChart3 className="w-4 h-4" /> Resumen Financiero Global del Sistema
              </h3>
              <p className="text-gray-400">
                Volumen P2P procesado, total recaudado en fees y balance global en custodia.
              </p>
            </div>
          )}
        </>
      )}
    </>
  );
}
