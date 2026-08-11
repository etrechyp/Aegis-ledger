"use client";

import { useEffect, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import DashboardHeader from "@/components/ui/DashboardHeader";
import ProfileTab from "@/components/dashboard/ProfileTab";
import WalletTab from "@/components/dashboard/WalletTab";
import ListingsTab from "@/components/dashboard/ListingsTab";
import UserReportTab from "@/components/dashboard/UserReportTab";
import HistoryTable from "@/components/dashboard/HistoryTable";
import DashboardNav, { TabType } from "@/components/dashboard/DashboardNav";
import AdminPanelSections from "@/components/dashboard/AdminPanelSections";
import { Locale } from "@/i18n";
import { 
  ArrowDownLeft, 
  ArrowUpRight, 
  ShieldCheck, 
  ShoppingBag, 
  Tag, 
  Eye, 
  EyeOff,
  ChevronRight,
  RefreshCw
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

  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [walletSubTab, setWalletSubTab] = useState<"deposit" | "withdraw">("deposit");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showBalance, setShowBalance] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [balances, setBalances] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [userData, setUserData] = useState({
    name: dict.loading || "Cargando...",
    email: dict.loading || "Cargando...",
    username: username,
    phone: "Sin registrar",
  });

  const [assignedDepositAddress, setAssignedDepositAddress] = useState("");

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (event.state && event.state.tab) {
        setActiveTab(event.state.tab);
        if (event.state.subTab) {
          setWalletSubTab(event.state.subTab);
        }
      } else {
        setActiveTab("dashboard");
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const fetchData = async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const resUser = await fetch(`/api/user/profile?userId=${userId}`);
      if (resUser.ok) {
        const userDataRes = await resUser.json();
        if (userDataRes.success && userDataRes.user) {
          const user = userDataRes.user;
          setUserData(user);

          const addr =
            user.depositAddress ||
            user.walletAddress ||
            user.wallet?.address ||
            user.assignedAddress;

          if (addr) setAssignedDepositAddress(addr);
        }
      }

      const resBal = await fetch(`/api/wallet/balance?userId=${userId}`);
      if (resBal.ok) {
        const dataBal = await resBal.json();
        if (dataBal.success) setBalances(dataBal.balances || []);
      }

      const resTx = await fetch(`/api/wallet/transactions?userId=${userId}`);
      if (resTx.ok) {
        const dataTx = await resTx.json();
        if (dataTx.success) setTransactions(dataTx.transactions || []);
      }
    } catch (err) {
      console.error("Error cargando datos:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleManualRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    await fetchData();
    setTimeout(() => {
      setIsRefreshing(false);
    }, 5000);
  };

  useEffect(() => {
    if (userId) fetchData();
  }, [userId]);

  const depositsHistory = transactions.filter((tx) => tx.type === "DEPOSIT");
  const withdrawalsHistory = transactions.filter((tx) => tx.type === "WITHDRAWAL");

  const isStaff = userRole === "admin" || userRole === "co-founder" || userRole === "founder";
  const isSuperAdmin = userRole === "co-founder" || userRole === "founder";

  const handleSelectTab = (id: TabType, subTab?: "deposit" | "withdraw") => {
    if (id === activeTab && (!subTab || subTab === walletSubTab)) return;

    setActiveTab(id);
    if (subTab) setWalletSubTab(subTab);
    setMobileMenuOpen(false);

    window.history.pushState({ tab: id, subTab: subTab || walletSubTab }, "", `?tab=${id}`);
  };

  const handleLogout = async () => {
    await signOut({ redirect: false });
    window.location.href = `/${lang}/login`;
  };

  const totalBalance = balances.reduce((acc, curr) => acc + (Number(curr.balance) || 0), 0);

  return (
    <main className="min-h-screen bg-gray-950 text-white font-sans relative">
      <DashboardHeader
        userId={userId}
        locale={lang}
        t={{ logout: dict.logout || "Cerrar Sesión" }}
        onLogout={handleLogout}
      />

      <div className="max-w-7xl mx-auto p-4 sm:p-6 md:p-8 space-y-6">
        <DashboardNav
          activeTab={activeTab}
          onSelectTab={(tab) => handleSelectTab(tab)}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          isStaff={isStaff}
          isSuperAdmin={isSuperAdmin}
          userRole={userRole}
          dict={dict}
        />

        {activeTab === "dashboard" && (
          <div className="space-y-5">
            <div className="bg-gray-900/80 border border-gray-800 p-5 rounded-2xl shadow-2xl space-y-4 backdrop-blur">
              <div className="flex justify-between items-center text-xs text-gray-400 font-semibold tracking-wider uppercase">
                <span>{dict.available_balance || "Saldo Disponible"}</span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleManualRefresh}
                    disabled={isRefreshing}
                    className={`p-1 transition cursor-pointer ${
                      isRefreshing ? "text-emerald-500 opacity-50 cursor-not-allowed" : "text-gray-400 hover:text-emerald-400"
                    }`}
                    title={isRefreshing ? "Espere 5 segundos..." : "Actualizar datos"}
                  >
                    <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
                  </button>
                  <button
                    onClick={() => setShowBalance(!showBalance)}
                    className="p-1 text-gray-400 hover:text-emerald-400 transition cursor-pointer"
                    title={showBalance ? "Ocultar saldos" : "Mostrar saldos"}
                  >
                    {showBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                {isLoading ? (
                  <div className="h-9 w-40 bg-gray-800/80 animate-pulse rounded-xl mt-1"></div>
                ) : (
                  <p className="text-3xl font-mono font-bold text-emerald-400 tracking-tight">
                    {showBalance ? `$${totalBalance.toFixed(2)}` : "••••••"}{" "}
                    <span className="text-sm font-normal text-emerald-500/80">USD</span>
                  </p>
                )}
                <p className="text-[11px] text-gray-500 mt-1">
                  Redes Soportadas: USDT / USDC (BEP20)
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-gray-800/80">
                <button onClick={() => handleSelectTab("wallet", "deposit")} className="bg-gray-950/80 border border-emerald-500/40 text-emerald-400 p-2.5 rounded-xl flex flex-col items-center justify-center gap-1 hover:bg-emerald-950/30 transition cursor-pointer">
                  <ArrowDownLeft className="w-4 h-4" />
                  <span className="text-[11px] font-semibold">Depositar</span>
                </button>
                <button onClick={() => handleSelectTab("wallet", "withdraw")} className="bg-gray-950/80 border border-gray-800 text-gray-200 p-2.5 rounded-xl flex flex-col items-center justify-center gap-1 hover:bg-gray-800/60 transition cursor-pointer">
                  <ArrowUpRight className="w-4 h-4" />
                  <span className="text-[11px] font-semibold">Retirar</span>
                </button>
                <button onClick={() => handleSelectTab("listings")} className="bg-gray-950/80 border border-indigo-500/40 text-indigo-400 p-2.5 rounded-xl flex flex-col items-center justify-center gap-1 hover:bg-indigo-950/30 transition cursor-pointer">
                  <ShieldCheck className="w-4 h-4" />
                  <span className="text-[11px] font-semibold">Crear Escrow</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {/* Tarjeta de Ventas */}
              <div className="bg-gray-900/80 border border-gray-800 p-4 rounded-2xl space-y-1 backdrop-blur">
                <div className="flex justify-between items-center text-xs text-gray-400 font-medium">
                  <span>Ventas</span>
                  <Tag className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                {isLoading ? (
                  <>
                    <div className="h-6 w-16 bg-gray-800/80 animate-pulse rounded-md mt-1"></div>
                    <div className="h-3 w-24 bg-gray-800/60 animate-pulse rounded-sm"></div>
                  </>
                ) : (
                  <>
                    <p className="text-xl font-bold font-mono text-white">0</p>
                    <p className="text-[10px] text-gray-500">
                      {showBalance ? "$0.00" : "••••••"} USD acum.
                    </p>
                  </>
                )}
              </div>

              {/* Tarjeta de Compras */}
              <div className="bg-gray-900/80 border border-gray-800 p-4 rounded-2xl space-y-1 backdrop-blur">
                <div className="flex justify-between items-center text-xs text-gray-400 font-medium">
                  <span>Compras</span>
                  <ShoppingBag className="w-3.5 h-3.5 text-indigo-400" />
                </div>
                {isLoading ? (
                  <>
                    <div className="h-6 w-16 bg-gray-800/80 animate-pulse rounded-md mt-1"></div>
                    <div className="h-3 w-24 bg-gray-800/60 animate-pulse rounded-sm"></div>
                  </>
                ) : (
                  <>
                    <p className="text-xl font-bold font-mono text-white">0</p>
                    <p className="text-[10px] text-gray-500">
                      {showBalance ? "$0.00" : "••••••"} USD acum.
                    </p>
                  </>
                )}
              </div>

              {/* Tarjeta de Retenido */}
              <div className="bg-gray-900/80 border border-gray-800 p-4 rounded-2xl space-y-1 backdrop-blur">
                <div className="flex justify-between items-center text-xs text-gray-400 font-medium">
                  <span>Retenido</span>
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                </div>
                {isLoading ? (
                  <>
                    <div className="h-6 w-20 bg-gray-800/80 animate-pulse rounded-md mt-1"></div>
                    <div className="h-3 w-20 bg-gray-800/60 animate-pulse rounded-sm"></div>
                  </>
                ) : (
                  <>
                    <p className="text-xl font-bold font-mono text-amber-400">
                      {showBalance ? "$0.00" : "••••••"}
                    </p>
                    <p className="text-[10px] text-gray-500">En Escrow</p>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Actividad Reciente
                </span>
                <button onClick={() => handleSelectTab("reports")} className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-0.5 cursor-pointer">
                  <span>Ver todo</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <HistoryTable
                title="Últimos Movimientos"
                transactions={transactions.slice(0, 5)}
                emptyMessage={dict.no_operations || "No hay movimientos recientes registrados."}
                showBalance={showBalance}
              />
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
            isLoading={isLoading}
            initialSubTab={walletSubTab}
          />
        )}
        {activeTab === "profile" && <ProfileTab userData={userData} setUserData={setUserData} lang={lang} />}
        {activeTab === "listings" && <ListingsTab dict={dict.listings} />}
        {activeTab === "reports" && <UserReportTab userId={userId} transactions={transactions} />}
        {(activeTab === "sales" || activeTab === "purchases") && (
          <div className="bg-gray-900/60 border border-gray-800 p-12 rounded-2xl text-center text-gray-400 text-xs backdrop-blur">
            {dict.no_operations || "Sin operaciones registradas en esta sección."}
          </div>
        )}
        <AdminPanelSections activeTab={activeTab} isStaff={isStaff} isSuperAdmin={isSuperAdmin} userRole={userRole} />
      </div>
    </main>
  );
}
