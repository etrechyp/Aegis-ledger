"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Users, Percent, ShieldAlert, LayoutDashboard } from "lucide-react";

import StaffMgmtTab from "@/components/dashboard/StaffMgmtTab";
import FeesConfigTab from "@/components/dashboard/FeesConfigTab";

type AdminTab = "staff" | "fees";

export default function AdminDashboardPage() {
  const { data: session, status } = useSession();
  const [activeTab, setActiveTab] = useState<AdminTab>("fees");

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center text-xs font-mono">
        Cargando Panel de Administración...
      </div>
    );
  }

  const userRole = (session?.user as any)?.role || "user";
  const isAuthorized = userRole === "founder" || userRole === "co-founder";

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center p-4">
        <div className="bg-red-950/40 border border-red-800 p-6 rounded-2xl max-w-md text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-red-500 mx-auto" />
          <h2 className="text-lg font-bold text-red-400">Acceso Restringido</h2>
          <p className="text-xs text-gray-400">
            No tienes los permisos necesarios (`FOUNDER` o `CO-FOUNDER`) para acceder a este panel.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white p-4 sm:p-8 space-y-6">
      {/* Header Principal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-800 pb-6">
        <div>
          <h1 className="text-xl font-bold text-cyan-400 flex items-center gap-2">
            <LayoutDashboard className="w-6 h-6" /> Panel de Control Administrativo
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Gestión global de parámetros, personal y comisiones de la plataforma.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-gray-900 border border-gray-800 px-3 py-1.5 rounded-xl text-xs font-mono">
          <span className="text-gray-400">Rol Activo:</span>
          <span className="text-cyan-400 font-bold uppercase">{userRole}</span>
        </div>
      </div>

      {/* Navegación por Pestañas */}
      <div className="flex items-center gap-2 border-b border-gray-800/80 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab("fees")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
            activeTab === "fees"
              ? "bg-cyan-950 text-cyan-300 border border-cyan-800"
              : "text-gray-400 hover:text-white hover:bg-gray-900"
          }`}
        >
          <Percent className="w-4 h-4" /> Comisiones & Tarifas
        </button>

        <button
          onClick={() => setActiveTab("staff")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
            activeTab === "staff"
              ? "bg-cyan-950 text-cyan-300 border border-cyan-800"
              : "text-gray-400 hover:text-white hover:bg-gray-900"
          }`}
        >
          <Users className="w-4 h-4" /> Personal & Staff
        </button>
      </div>

      {/* Renderizado de Pestañas */}
      <div className="pt-2">
        {activeTab === "fees" && <FeesConfigTab />}
        {activeTab === "staff" && <StaffMgmtTab userRole={userRole} />}
      </div>
    </div>
  );
}
