"use client";

import { useEffect, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import DashboardHeader from "@/components/ui/DashboardHeader";
import ProfileTab from "@/components/dashboard/ProfileTab";
import WalletTab from "@/components/dashboard/WalletTab";
import ListingsTab from "@/components/dashboard/ListingsTab";
import UserReportTab from "@/components/dashboard/UserReportTab";
import { Locale } from "@/i18n";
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

interface DashboardClientProps {
  lang: Locale;
  dict: any;
}

export default function DashboardClient({ lang, dict }: DashboardClientProps) {
  const { data: session } = useSession();
  const userId = (session?.user as any)?.id || session?.user?.email || "";
  const userRole = (session?.user as any)?.role || "user";
  const username = (session?.user as any)?.username || "";

  type TabType =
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

  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [balances, setBalances] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [userData, setUserData] = useState({
    name: dict.loading || "Cargando...",
    email: dict.loading || "Cargando...",
    username: username,
    phone: "Sin registrar",
  });
  const [assignedDepositAddress, setAssignedDepositAddress] = useState(
    dict.loading_address || "Cargando dirección..."
  );

  // Cargar pestaña guardada en localStorage al iniciar
  useEffect(() => {
    const savedTab = localStorage.getItem("aegis_dashboard_tab") as TabType;
    if (savedTab) {
      setActiveTab(savedTab);
    }
  }, []);

  const fetchData = async () => {
    if (!userId) return;
    try {
      const resUser = await fetch(`/api/user/profile?userId=${userId}`);
      if (resUser.ok) {
        const userDataRes = await resUser.json();
        if (userDataRes.success && userDataRes.user) {
          setUserData(userDataRes.user);
          if (userDataRes.user.depositAddress) {
            setAssignedDepositAddress(userDataRes.user.depositAddress);
          }
        }
      }

      const resBal = await fetch(`/api/wallet/balance?userId=${userId}`);
      if (resBal.ok) {
        const dataBal = await resBal.json();
        if (dataBal.success) setBalances(dataBal.balances);
      }

      const resTx = await fetch(`/api/wallet/transactions?userId=${userId}`);
      if (resTx.ok) {
        const dataTx = await resTx.json();
        if (dataTx.success) setTransactions(dataTx.transactions);
      }
    } catch (err) {
      console.error("Error cargando datos:", err);
    }
  };

  useEffect(() => {
    if (userId) fetchData();
  }, [userId]);

  const depositsHistory = transactions.filter((tx) => tx.type === "DEPOSIT");
  const withdrawalsHistory = transactions.filter((tx) => tx.type === "WITHDRAWAL");

  const isStaff = userRole === "admin" || userRole === "god";
  const isGod = userRole === "god";

  // Estructura de Navegación con Lucide Icons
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

  const handleSelectTab = (id: TabType) => {
    setActiveTab(id);
    localStorage.setItem("aegis_dashboard_tab", id);
    setMobileMenuOpen(false);
  };

  return (
    <main className="min-h-screen bg-gray-950 text-white font-sans relative">
      <DashboardHeader
        userId={userId}
        locale={lang}
        t={{ logout: dict.logout || "Cerrar Sesión" }}
        onLogout={() => signOut({ callbackUrl: `/${lang}/login` })}
      />

      <div className="max-w-7xl mx-auto p-4 sm:p-6 md:p-8 space-y-6">

        {/* BARRA DE NAVEGACIÓN Y HAMBURGUESA MÓVIL */}
        <div className="bg-gray-900/80 border border-gray-800 rounded-2xl p-3 backdrop-blur shadow-2xl">

          {/* Header del Menú Móvil / Tablet */}
          <div className="flex lg:hidden items-center justify-between px-2 py-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Menú del Sistema</span>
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

          {/* MENÚ COMPLETO (Desktop Siempre Visible / Móvil Desplegable) */}
          <div className={`${mobileMenuOpen ? "block" : "hidden"} lg:block space-y-4 pt-3 lg:pt-0`}>

            {/* 1. Sección Trader */}
            <div className="flex flex-wrap items-center gap-1.5 border-b lg:border-b-0 border-gray-800 pb-3 lg:pb-0">
              {traderNav.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectTab(item.id as TabType)}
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

            {/* 2. Secciones Administrativas (Admin y God) */}
            {isStaff && (
              <div className="pt-3 border-t border-gray-800/80 flex flex-col lg:flex-row lg:items-center gap-3">

                {/* Bloque Admin */}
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
                        onClick={() => handleSelectTab(item.id as TabType)}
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

                {/* Bloque God */}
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
                          onClick={() => handleSelectTab(item.id as TabType)}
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

        {/* CONTENIDO DE PESTAÑAS */}
        {activeTab === "dashboard" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-gray-900/60 border border-gray-800 p-5 rounded-2xl backdrop-blur">
              <p className="text-xs text-gray-400">{dict.available_balance || "Saldo Disponible"}</p>
              <p className="text-2xl font-mono font-bold text-emerald-400 mt-1">
                {balances.length > 0 ? `${balances[0].balance.toFixed(2)} USDT` : "0.00 USDT"}
              </p>
            </div>
            <div className="bg-gray-900/60 border border-gray-800 p-5 rounded-2xl backdrop-blur">
              <p className="text-xs text-gray-400">{dict.sales_count || "Ventas Realizadas"}</p>
              <p className="text-2xl font-bold text-white mt-1">0</p>
            </div>
            <div className="bg-gray-900/60 border border-gray-800 p-5 rounded-2xl backdrop-blur">
              <p className="text-xs text-gray-400">{dict.purchases_count || "Compras Realizadas"}</p>
              <p className="text-2xl font-bold text-white mt-1">0</p>
            </div>
          </div>
        )}

        {activeTab === "wallet" && (
          <WalletTab
            assignedDepositAddress={assignedDepositAddress}
            balances={balances}
            depositsHistory={depositsHistory}
            withdrawalsHistory={withdrawalsHistory}
            userId={userId}
            fetchData={fetchData}
          />
        )}

        {activeTab === "profile" && (
          <ProfileTab userData={userData} setUserData={setUserData} lang={lang} />
        )}

        {activeTab === "listings" && <ListingsTab dict={dict.listings} />}

        {activeTab === "reports" && (
          <UserReportTab userId={userId} transactions={transactions} />
        )}

        {(activeTab === "sales" || activeTab === "purchases") && (
          <div className="bg-gray-900/60 border border-gray-800 p-12 rounded-2xl text-center text-gray-400 text-xs backdrop-blur">
            {dict.no_operations || "Sin operaciones registradas en esta sección."}
          </div>
        )}

        {/* VISTAS MODERACIÓN Y SUPERADMIN */}
        {isStaff && (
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
          </>
        )}

        {isGod && (
          <>
            {activeTab === "fees_config" && (
              <div className="bg-gray-900/60 border border-cyan-900/50 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
                <h3 className="text-sm font-bold text-cyan-400 flex items-center gap-2">
                  <Sliders className="w-4 h-4" /> Ajustes de Fees del Protocolo (God Only)
                </h3>
                <p className="text-gray-400">Configuración de comisiones P2P para Currencies, Items, Cuentas y Gift Cards.</p>
              </div>
            )}
            {activeTab === "global_stats" && (
              <div className="bg-gray-900/60 border border-cyan-900/50 p-6 rounded-2xl text-xs space-y-2 backdrop-blur">
                <h3 className="text-sm font-bold text-cyan-400 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" /> Resumen Financiero Global del Sistema
                </h3>
                <p className="text-gray-400">Volumen P2P procesado, total recaudado en fees y balance global en custodia.</p>
              </div>
            )}
          </>
        )}

      </div>
    </main>
  );
}
