"use client";

import { useEffect, useState } from "react";
import WalletSummary from "./WalletSummary";
import DepositSection from "./DepositSection";
import WithdrawSection from "./WithdrawSection";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

interface BalanceItem {
  currency: string;
  balance: number;
}

interface WalletTabProps {
  assignedDepositAddress?: string;
  balances?: BalanceItem[];
  depositsHistory?: any[];
  withdrawalsHistory?: any[];
  userId: string;
  fetchData: () => void;
  isLoading?: boolean;
  initialSubTab?: "deposit" | "withdraw";
}

export default function WalletTab({
  assignedDepositAddress = "",
  balances = [],
  depositsHistory = [],
  withdrawalsHistory = [],
  userId,
  fetchData,
  isLoading = false,
  initialSubTab = "deposit",
}: WalletTabProps) {
  const [subTab, setSubTab] = useState<"deposit" | "withdraw">(initialSubTab);
  const [showBalance, setShowBalance] = useState<boolean>(true);

  useEffect(() => {
    const saved = localStorage.getItem("hide_wallet_balance");
    if (saved === "true") {
      setShowBalance(false);
    }
  }, []);

  const toggleShowBalance = () => {
    setShowBalance((prev) => {
      const next = !prev;
      localStorage.setItem("hide_wallet_balance", String(!next));
      return next;
    });
  };

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const totalBalance = balances.reduce((acc, curr) => acc + (Number(curr.balance) || 0), 0);

  return (
    <div className="space-y-6">
      {/* Resumen de Saldo */}
      <WalletSummary
        totalBalance={totalBalance}
        balances={balances}
        isLoading={isLoading}
        onRefresh={fetchData}
        showBalance={showBalance}
        onToggleShowBalance={toggleShowBalance}
      />

      {/* Tabs Depósito / Retiro */}
      <div className="flex bg-gray-900/80 border border-gray-800 p-1.5 rounded-2xl backdrop-blur shadow-2xl gap-2">
        <button
          onClick={() => setSubTab("deposit")}
          className={`flex-1 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2 ${
            subTab === "deposit"
              ? "bg-emerald-500 text-gray-950 font-bold shadow-lg shadow-emerald-500/20"
              : "text-gray-400 hover:text-white hover:bg-gray-800/60"
          }`}
        >
          <ArrowDownLeft className="w-4 h-4" />
          <span>Depósitos</span>
        </button>
        <button
          onClick={() => setSubTab("withdraw")}
          className={`flex-1 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2 ${
            subTab === "withdraw"
              ? "bg-emerald-500 text-gray-950 font-bold shadow-lg shadow-emerald-500/20"
              : "text-gray-400 hover:text-white hover:bg-gray-800/60"
          }`}
        >
          <ArrowUpRight className="w-4 h-4" />
          <span>Retiros On-Chain</span>
        </button>
      </div>

      {/* Sección Activa */}
      {subTab === "deposit" ? (
        <DepositSection
          assignedDepositAddress={assignedDepositAddress}
          depositsHistory={depositsHistory}
          showBalance={showBalance}
        />
      ) : (
        <WithdrawSection
          userId={userId}
          totalBalance={totalBalance}
          withdrawalsHistory={withdrawalsHistory}
          fetchData={fetchData}
          showBalance={showBalance}
        />
      )}
    </div>
  );
}
