"use client";

import { useState } from "react";
import WalletSummary from "./WalletSummary";
import DepositSection from "./DepositSection";
import WithdrawSection from "./WithdrawSection";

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
}

export default function WalletTab({
  assignedDepositAddress = "",
  balances = [],
  depositsHistory = [],
  withdrawalsHistory = [],
  userId,
  fetchData,
}: WalletTabProps) {
  const [subTab, setSubTab] = useState<"deposit" | "withdraw">("deposit");

  const totalBalance = balances.reduce((acc, curr) => acc + (curr.balance || 0), 0);

  return (
    <div className="space-y-6">
      {/* Resumen de Saldo */}
      <WalletSummary totalBalance={totalBalance} />

      {/* Tabs Depósito / Retiro */}
      <div className="flex bg-zinc-900 p-1.5 rounded-2xl border border-zinc-800 gap-2">
        <button
          onClick={() => setSubTab("deposit")}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition ${
            subTab === "deposit" ? "bg-green-600 text-white shadow" : "text-zinc-400 hover:text-white"
          }`}
        >
          📥 Depósitos (BEP20)
        </button>
        <button
          onClick={() => setSubTab("withdraw")}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition ${
            subTab === "withdraw" ? "bg-green-600 text-white shadow" : "text-zinc-400 hover:text-white"
          }`}
        >
          📤 Retiros On-Chain
        </button>
      </div>

      {/* Sección Activa */}
      {subTab === "deposit" ? (
        <DepositSection
          assignedDepositAddress={assignedDepositAddress}
          depositsHistory={depositsHistory}
        />
      ) : (
        <WithdrawSection
          userId={userId}
          totalBalance={totalBalance}
          withdrawalsHistory={withdrawalsHistory}
          fetchData={fetchData}
        />
      )}
    </div>
  );
}
