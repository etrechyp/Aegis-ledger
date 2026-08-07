"use client";

import { useEffect, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import DashboardHeader from "@/components/ui/DashboardHeader";
import ProfileTab from "@/components/dashboard/ProfileTab";
import WalletTab from "@/components/dashboard/WalletTab";
import ListingsTab from "@/components/dashboard/ListingsTab";
import UserReportTab from "@/components/dashboard/UserReportTab";
import DashboardNav, { TabType } from "@/components/dashboard/DashboardNav";
import AdminPanelSections from "@/components/dashboard/AdminPanelSections";
import { Locale } from "@/i18n";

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    const savedTab = localStorage.getItem("aegis_dashboard_tab") as TabType;
    if (savedTab) setActiveTab(savedTab);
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

  useEffect(() => {
    if (userId) fetchData();
  }, [userId]);

  const depositsHistory = transactions.filter((tx) => tx.type === "DEPOSIT");
  const withdrawalsHistory = transactions.filter((tx) => tx.type === "WITHDRAWAL");

  const isStaff = userRole === "admin" || userRole === "co-founder" || userRole === "founder";
  const isSuperAdmin = userRole === "co-founder" || userRole === "founder";

  const handleSelectTab = (id: TabType) => {
    setActiveTab(id);
    localStorage.setItem("aegis_dashboard_tab", id);
    setMobileMenuOpen(false);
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
        {/* Barra de Navegación Reusable */}
        <DashboardNav
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          isStaff={isStaff}
          isSuperAdmin={isSuperAdmin}
          userRole={userRole}
          dict={dict}
        />

        {/* Tab General: Dashboard */}
        {activeTab === "dashboard" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-gray-900/60 border border-gray-800 p-5 rounded-2xl backdrop-blur">
              <p className="text-xs text-gray-400">{dict.available_balance || "Saldo Disponible"}</p>
              {isLoading ? (
                <div className="h-8 w-32 bg-gray-800 animate-pulse rounded-lg mt-1"></div>
              ) : (
                <p className="text-2xl font-mono font-bold text-emerald-400 mt-1">
                  ${totalBalance.toFixed(2)} USD
                </p>
              )}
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

        {/* Tab Billetera */}
        {activeTab === "wallet" && (
          <WalletTab
            assignedDepositAddress={assignedDepositAddress}
            balances={balances}
            depositsHistory={depositsHistory}
            withdrawalsHistory={withdrawalsHistory}
            userId={userId}
            fetchData={fetchData}
            isLoading={isLoading}
          />
        )}

        {/* Demás Pestañas del Sistema */}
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

        {/* Componentes Administrativos */}
        <AdminPanelSections
          activeTab={activeTab}
          isStaff={isStaff}
          isSuperAdmin={isSuperAdmin}
          userRole={userRole}
        />
      </div>
    </main>
  );
}
