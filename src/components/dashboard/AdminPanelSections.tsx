"use client";

import {
  Scale,
  ShieldCheck,
  Ban,
  Sliders,
  BarChart3,
  Users,
  LineChart,
  Landmark,
  AlertTriangle,
  ScrollText,
  ArrowUpRight,
  LifeBuoy,
} from "lucide-react";
import { TabType } from "./DashboardNav";

interface AdminPanelSectionsProps {
  activeTab: TabType;
  isStaff: boolean;
  isSuperAdmin: boolean;
  userRole: string;
}

export default function AdminPanelSections({
  activeTab,
  isStaff,
  isSuperAdmin,
  userRole,
}: AdminPanelSectionsProps) {
  if (!isStaff) return null;

  return (
    <>
      {/* SECCIONES NIVEL STAFF / ADMIN */}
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
          <p className="text-gray-400">
            Búsqueda de usuarios por email/username para aplicar sanciones.
            {userRole === "co-founder" && (
              <span className="block mt-1 text-cyan-400/80 text-[11px]">
                * Nota de privilegios: Como Co-Founder no tienes permisos para sancionar o editar a usuarios con el rol Founder.
              </span>
            )}
          </p>
        </div>
      )}

      {activeTab === "withdraw_queue" && (
        <div className="bg-gray-900/60 border border-amber-900/50 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
          <h3 className="text-sm font-bold text-amber-400 flex items-center gap-2">
            <ArrowUpRight className="w-4 h-4" /> Cola de Retiros de Alto Valor / Riesgo
          </h3>
          <p className="text-gray-400">No hay solicitudes de retiro pendientes de aprobación manual por el equipo.</p>
        </div>
      )}

      {activeTab === "support_tickets" && (
        <div className="bg-gray-900/60 border border-amber-900/50 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
          <h3 className="text-sm font-bold text-amber-400 flex items-center gap-2">
            <LifeBuoy className="w-4 h-4" /> Centro de Atención de Tickets y Soporte
          </h3>
          <p className="text-gray-400">Gestión de consultas de usuarios, reajuste de 2FA y asistencia técnica.</p>
        </div>
      )}

      {/* SECCIONES NIVEL SUPERADMIN (CO-FOUNDER & FOUNDER) */}
      {isSuperAdmin && (
        <>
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

          {activeTab === "analytics" && (
            <div className="bg-gray-900/60 border border-cyan-900/50 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
              <h3 className="text-sm font-bold text-cyan-400 flex items-center gap-2">
                <LineChart className="w-4 h-4" /> Métricas & Analíticas de Usuario
              </h3>
              <p className="text-gray-400">
                Gráficos de registros diarios, volumen transaccionado por categoría y tasa de conversión.
              </p>
            </div>
          )}

          {activeTab === "staff_mgmt" && (
            <div className="bg-gray-900/60 border border-cyan-900/50 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
              <h3 className="text-sm font-bold text-cyan-400 flex items-center gap-2">
                <Users className="w-4 h-4" /> Administración de Personal & Jerarquías
              </h3>
              <p className="text-gray-400">
                Asignación de roles de Staff (Admin, Moderador) y consulta de permisos del equipo.
              </p>
            </div>
          )}

          {activeTab === "vaults_monitoring" && (
            <div className="bg-gray-900/60 border border-cyan-900/50 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
              <h3 className="text-sm font-bold text-cyan-400 flex items-center gap-2">
                <Landmark className="w-4 h-4" /> Monitoreo de Vaults & Hot/Cold Wallets
              </h3>
              <p className="text-gray-400">
                Supervisión de balances acumulados en direcciones de depósito y comisiones de red gastadas.
              </p>
            </div>
          )}

          {activeTab === "system_audit" && (
            <div className="bg-gray-900/60 border border-cyan-900/50 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
              <h3 className="text-sm font-bold text-cyan-400 flex items-center gap-2">
                <ScrollText className="w-4 h-4" /> Historial de Auditoría Interna (Logs)
              </h3>
              <p className="text-gray-400">
                Registro inmutable de acciones de moderación, liberaciones manuales de fondos y cambios administrativos.
              </p>
            </div>
          )}
        </>
      )}

      {/* SECCIONES EXCLUSIVAS NIVEL FOUNDER */}
      {userRole === "founder" && (
        <>
          {activeTab === "fees_config" && (
            <div className="bg-gray-900/60 border border-purple-900/50 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
              <h3 className="text-sm font-bold text-purple-400 flex items-center gap-2">
                <Sliders className="w-4 h-4" /> Ajustes de Fees del Protocolo (FOUNDER)
              </h3>
              <p className="text-gray-400">
                Configuración de comisiones P2P para Currencies, Items, Cuentas, Gift Cards y fees de salida.
              </p>
            </div>
          )}

          {activeTab === "emergency_breaker" && (
            <div className="bg-red-950/30 border border-red-900/60 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
              <h3 className="text-sm font-bold text-red-400 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500" /> Switch de Emergencia / Circuit Breaker
              </h3>
              <p className="text-gray-400">
                Pausado global inmediato de retiros, ingesta de depósitos o creación de tratos Escrow en caso de incidentes técnicos.
              </p>
            </div>
          )}
        </>
      )}
    </>
  );
}
