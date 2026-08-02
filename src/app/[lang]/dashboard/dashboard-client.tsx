"use client";

import { useEffect, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import DashboardHeader from "@/components/ui/DashboardHeader";
import ProfileTab from "@/components/dashboard/ProfileTab";
import WalletTab from "@/components/dashboard/WalletTab";
import ListingsTab from "@/components/dashboard/ListingsTab";
import { Locale } from "@/i18n";

interface DashboardClientProps {
  lang: Locale;
  dict: any;
}

export default function DashboardClient({ lang, dict }: DashboardClientProps) {
  const { data: session } = useSession();
  const userId = (session?.user as any)?.id || session?.user?.email || "";

  const [activeTab, setActiveTab] = useState<"dashboard" | "profile" | "wallet" | "listings" | "sales" | "purchases">("dashboard");

  const [balances, setBalances] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [userData, setUserData] = useState({
    name: dict.loading || "Cargando...",
    email: dict.loading || "Cargando...",
    phone: "Sin registrar",
  });
  const [assignedDepositAddress, setAssignedDepositAddress] = useState(dict.loading_address || "Cargando dirección...");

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

  const tabs = [
    { id: "dashboard", label: `📊 ${dict.tabs?.dashboard || "Dashboard"}` },
    { id: "wallet", label: `💼 ${dict.tabs?.wallet || "Billetera"}` },
    { id: "listings", label: `🛍️ ${dict.tabs?.listings || "Publicaciones"}` },
    { id: "sales", label: `💰 ${dict.tabs?.sales || "Mis Ventas"}` },
    { id: "purchases", label: `🛒 ${dict.tabs?.purchases || "Mis Compras"}` },
    { id: "profile", label: `👤 ${dict.tabs?.profile || "Mi Perfil"}` },
  ];

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <DashboardHeader
        userId={userId}
        locale={lang}
        t={{ logout: dict.logout || "Cerrar Sesión" }}
        onLogout={() => signOut({ callbackUrl: `/${lang}/login` })}
      />

      <div className="max-w-5xl mx-auto p-4 sm:p-6 md:p-10 space-y-6">
        {/* Menú Principal Superior */}
        <div className="flex border-b border-zinc-800 gap-2 sm:gap-6 overflow-x-auto text-xs sm:text-sm font-semibold pb-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-2.5 transition whitespace-nowrap border-b-2 ${
                activeTab === tab.id
                  ? "border-green-500 text-green-400 font-bold"
                  : "border-transparent text-zinc-400 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Vistas por Pestaña */}
        {activeTab === "dashboard" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
              <p className="text-xs text-zinc-400">{dict.available_balance || "Saldo Disponible"}</p>
              <p className="text-xl font-mono font-bold text-green-400 mt-1">
                {balances.length > 0 ? `${balances[0].balance.toFixed(2)} USDT` : "0.00 USDT"}
              </p>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
              <p className="text-xs text-zinc-400">{dict.sales_count || "Ventas Realizadas"}</p>
              <p className="text-xl font-bold text-white mt-1">0</p>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
              <p className="text-xs text-zinc-400">{dict.purchases_count || "Compras Realizadas"}</p>
              <p className="text-xl font-bold text-white mt-1">0</p>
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
            dict={dict.wallet}
          />
        )}

        {activeTab === "profile" && (
          <ProfileTab
            userData={userData}
            setUserData={setUserData}
            dict={dict.profile}
          />
        )}

        {activeTab === "listings" && <ListingsTab dict={dict.listings} />}

        {(activeTab === "sales" || activeTab === "purchases") && (
          <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl text-center text-zinc-400 text-xs">
            {dict.no_operations || "Sin operaciones registradas en esta sección."}
          </div>
        )}
      </div>
    </main>
  );
}
