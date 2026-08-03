"use client";

import {
  LayoutDashboard,
  Wallet,
  ShoppingBag,
  Tag,
  ShoppingCart,
  FileSpreadsheet,
  User,
  Scale,
  ShieldCheck,
  Ban,
  Sliders,
  BarChart3,
  Menu,
  X,
  Crown,
  ShieldAlert,
} from "lucide-react";

export type TabType =
  | "dashboard"
  | "wallet"
  | "listings"
  | "sales"
  | "purchases"
  | "reports"
  | "profile"
  | "disputes"
  | "kyc_reviews"
  | "bans"
  | "fees_config"
  | "global_stats";

interface DashboardNavProps {
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  isStaff: boolean;
  isGod: boolean;
  dict: any;
}

export default function DashboardNav({
  activeTab,
  onSelectTab,
  mobileMenuOpen,
  setMobileMenuOpen,
  isStaff,
  isGod,
  dict,
}: DashboardNavProps) {
  const traderNav = [
    { id: "dashboard", label: dict.tabs?.dashboard || "Dashboard", icon: LayoutDashboard },
    { id: "wallet", label: dict.tabs?.wallet || "Billetera", icon: Wallet },
    { id: "listings", label: dict.tabs?.listings || "Publicaciones", icon: Tag },
    { id: "sales", label: dict.tabs?.sales || "Mis Ventas", icon: ShoppingBag },
    { id: "purchases", label: dict.tabs?.purchases || "Mis Compras", icon: ShoppingCart },
    { id: "reports", label: "Estado de Cuenta", icon: FileSpreadsheet },
    { id: "profile", label: dict.tabs?.profile || "Mi Perfil", icon: User },
  ];

  const adminNav = [
    { id: "disputes", label: "Disputas Escrow", icon: Scale },
    { id: "kyc_reviews", label: "Aprobación KYC", icon: ShieldCheck },
    { id: "bans", label: "Baneos & Moderación", icon: Ban },
  ];

  const godNav = [
    { id: "fees_config", label: "Tarifas / Fees", icon: Sliders },
    { id: "global_stats", label: "Finanzas Globales", icon: BarChart3 },
  ];

  return (
    <div className="bg-gray-900/80 border border-gray-800 rounded-2xl p-3 backdrop-blur shadow-2xl">
      {/* Header Móvil */}
      <div className="flex lg:hidden items-center justify-between px-2 py-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Menú del Sistema
          </span>
          {isGod ? (
            <span className="text-[10px] font-mono bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded-full flex items-center gap-1">
              <Crown className="w-3 h-3" /> GOD
            </span>
          ) : isStaff ? (
            <span className="text-[10px] font-mono bg-amber-950 text-amber-400 border border-amber-800 px-2 py-0.5 rounded-full flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" /> MOD
            </span>
          ) : null}
        </div>

        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 text-gray-400 hover:text-white bg-gray-800/60 rounded-xl border border-gray-700 transition"
          aria-label="Toggle Menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5 text-emerald-400" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Menú de Navegación */}
      <div className={`${mobileMenuOpen ? "block" : "hidden"} lg:block space-y-4 pt-3 lg:pt-0`}>
        {/* Trader */}
        <div className="flex flex-wrap items-center gap-1.5 border-b lg:border-b-0 border-gray-800 pb-3 lg:pb-0">
          {traderNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id as TabType)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition w-full sm:w-auto justify-start ${
                  isActive
                    ? "bg-emerald-500 text-gray-950 font-bold shadow-lg shadow-emerald-500/20"
                    : "text-gray-400 hover:text-white hover:bg-gray-800/60"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-gray-950" : "text-emerald-400"}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Staff & God Nav */}
        {isStaff && (
          <div className="pt-3 border-t border-gray-800/80 flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 bg-amber-950/80 border border-amber-800/80 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" /> Moderación
              </span>
              {adminNav.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectTab(item.id as TabType)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition w-full sm:w-auto ${
                      isActive
                        ? "bg-amber-500 text-gray-950 font-bold shadow-lg shadow-amber-500/20"
                        : "bg-gray-950/60 border border-gray-800 text-gray-400 hover:text-amber-300 hover:border-amber-800"
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? "text-gray-950" : "text-amber-400"}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {isGod && (
              <div className="flex flex-wrap items-center gap-1.5 lg:border-l lg:border-gray-800 lg:pl-3">
                <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 bg-cyan-950/80 border border-cyan-800/80 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-cyan-400" /> SuperAdmin
                </span>
                {godNav.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => onSelectTab(item.id as TabType)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition w-full sm:w-auto ${
                        isActive
                          ? "bg-cyan-500 text-gray-950 font-bold shadow-lg shadow-cyan-500/20"
                          : "bg-gray-950/60 border border-gray-800 text-gray-400 hover:text-cyan-300 hover:border-cyan-800"
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 ${isActive ? "text-gray-950" : "text-cyan-400"}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
