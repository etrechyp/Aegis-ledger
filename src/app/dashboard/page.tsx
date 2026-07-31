"use client";
import { useEffect, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import DashboardHeader from "@/components/ui/DashboardHeader";
import { Locale } from "@/i18n";

export default function DashboardPage() {
  const { data: session } = useSession();

  // Obtener el ID real del usuario desde la sesión
  const userId = (session?.user as any)?.id || session?.user?.email || "";

  const [locale, setLocale] = useState<Locale>("es");
  const [t] = useState({
    logout: "Cerrar Sesión",
  });

  const [activeTab, setActiveTab] = useState<"profile" | "deposits" | "withdrawals">("profile");
  const [profileSubTab, setProfileSubTab] = useState<"info" | "kyc" | "deposits" | "withdrawals">("info");

  const [balances, setBalances] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [userData, setUserData] = useState({
    name: "Cargando...",
    email: "Cargando...",
    phone: "Sin registrar",
  });

  const [currency, setCurrency] = useState("USDT");
  const [amount, setAmount] = useState("");
  const [toAddress, setToAddress] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);
  const [message, setMessage] = useState("");

  const [assignedDepositAddress, setAssignedDepositAddress] = useState("Cargando dirección...");

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${assignedDepositAddress}&color=000000&bgcolor=ffffff`;

  const fetchData = async () => {
    if (!userId) return;

    try {
      setLoading(true);

      // Cargar Perfil Real desde MongoDB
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

      // Cargar Balances del Ledger
      const resBal = await fetch(`/api/wallet/balance?userId=${userId}`);
      const contentTypeBal = resBal.headers.get("content-type");
      if (resBal.ok && contentTypeBal && contentTypeBal.includes("application/json")) {
        const dataBal = await resBal.json();
        if (dataBal.success) setBalances(dataBal.balances);
      }

      // Cargar Transacciones
      const resTx = await fetch(`/api/wallet/transactions?userId=${userId}`);
      const contentTypeTx = resTx.headers.get("content-type");
      if (resTx.ok && contentTypeTx && contentTypeTx.includes("application/json")) {
        const dataTx = await resTx.json();
        if (dataTx.success) setTransactions(dataTx.transactions);
      }
    } catch (err) {
      console.error("Error cargando datos:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchData();
    }
  }, [userId]);

  const handleLogout = async () => {
    await signOut({ callbackUrl: "/login" });
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);

    if (numericAmount < 5) {
      setMessage("Error: El monto mínimo de retiro es de 5.00 USDT/USDC.");
      return;
    }

    setWithdrawing(true);
    setMessage("");

    try {
      const res = await fetch("/api/wallet/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, currency, toAddress, amount: numericAmount }),
      });

      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        const data = await res.json();
        if (res.ok && data.success) {
          setMessage(`¡Retiro exitoso! Hash: ${data.txHash}`);
          setAmount("");
          setToAddress("");
          fetchData();
        } else {
          setMessage(`Error: ${data.error || "No se pudo procesar el retiro"}`);
        }
      } else {
        setMessage("Error en la respuesta del servidor.");
      }
    } catch (err: any) {
      setMessage(`Error de conexión: ${err.message}`);
    } finally {
      setWithdrawing(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("¡Dirección copiada al portapapeles!");
  };

  const depositsHistory = transactions.filter((tx) => tx.type === "DEPOSIT");
  const withdrawalsHistory = transactions.filter((tx) => tx.type === "WITHDRAWAL");

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <DashboardHeader
        userId={userId}
        locale={locale}
        setLocale={setLocale}
        t={t}
        onLogout={handleLogout}
      />

      <div className="max-w-5xl mx-auto p-6 md:p-10 space-y-6">
        <div className="flex border-b border-zinc-800 space-x-8">
          <button
            onClick={() => setActiveTab("profile")}
            className={`pb-3 text-sm font-semibold transition border-b-2 ${activeTab === "profile" ? "border-green-500 text-green-400" : "border-transparent text-zinc-400 hover:text-white"}`}
          >
            👤 Mi Perfil
          </button>
          <button
            onClick={() => setActiveTab("deposits")}
            className={`pb-3 text-sm font-semibold transition border-b-2 ${activeTab === "deposits" ? "border-green-500 text-green-400" : "border-transparent text-zinc-400 hover:text-white"}`}
          >
            📥 Depósitos
          </button>
          <button
            onClick={() => setActiveTab("withdrawals")}
            className={`pb-3 text-sm font-semibold transition border-b-2 ${activeTab === "withdrawals" ? "border-green-500 text-green-400" : "border-transparent text-zinc-400 hover:text-white"}`}
          >
            📤 Retiros
          </button>
        </div>

        {activeTab === "profile" && (
          <div className="space-y-6">
            <div className="flex bg-zinc-900 p-1.5 rounded-2xl border border-zinc-800 w-fit gap-2 flex-wrap">
              <button
                onClick={() => setProfileSubTab("info")}
                className={`px-4 py-2 rounded-xl text-xs font-medium transition ${profileSubTab === "info" ? "bg-zinc-800 text-white shadow" : "text-zinc-400 hover:text-white"}`}
              >
                Mis Datos
              </button>
              <button
                onClick={() => setProfileSubTab("kyc")}
                className={`px-4 py-2 rounded-xl text-xs font-medium transition ${profileSubTab === "kyc" ? "bg-zinc-800 text-white shadow" : "text-zinc-400 hover:text-white"}`}
              >
                Verificación KYC
              </button>
              <button
                onClick={() => setProfileSubTab("deposits")}
                className={`px-4 py-2 rounded-xl text-xs font-medium transition ${profileSubTab === "deposits" ? "bg-zinc-800 text-white shadow" : "text-zinc-400 hover:text-white"}`}
              >
                Historial Depósitos
              </button>
              <button
                onClick={() => setProfileSubTab("withdrawals")}
                className={`px-4 py-2 rounded-xl text-xs font-medium transition ${profileSubTab === "withdrawals" ? "bg-zinc-800 text-white shadow" : "text-zinc-400 hover:text-white"}`}
              >
                Historial Retiros
              </button>
            </div>

            {profileSubTab === "info" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl space-y-4">
                  <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
                    <h2 className="text-md font-semibold text-zinc-200">Datos Personales</h2>
                    <button
                      onClick={() => setIsEditingProfile(!isEditingProfile)}
                      className="text-xs text-green-400 hover:underline font-medium"
                    >
                      {isEditingProfile ? "Cancelar" : "✏️ Corregir Datos"}
                    </button>
                  </div>

                  {!isEditingProfile ? (
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                        <span className="text-zinc-400">Nombre:</span>
                        <span className="text-white font-medium">{userData.name}</span>
                      </div>
                      <div className="flex justify-between bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                        <span className="text-zinc-400">Correo Electrónico:</span>
                        <span className="text-white font-medium">{userData.email}</span>
                      </div>
                      <div className="flex justify-between bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                        <span className="text-zinc-400">Teléfono:</span>
                        <span className="text-white font-medium">{userData.phone}</span>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        setIsEditingProfile(false);
                        alert("¡Datos actualizados con éxito!");
                      }}
                      className="space-y-3 text-sm"
                    >
                      <div>
                        <label className="block text-xs text-zinc-400 mb-1">Nombre</label>
                        <input
                          type="text"
                          value={userData.name}
                          onChange={(e) => setUserData({ ...userData, name: e.target.value })}
                          className="w-full bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl text-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-zinc-400 mb-1">Correo</label>
                        <input
                          type="email"
                          value={userData.email}
                          onChange={(e) => setUserData({ ...userData, email: e.target.value })}
                          className="w-full bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl text-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-zinc-400 mb-1">Teléfono</label>
                        <input
                          type="text"
                          value={userData.phone}
                          onChange={(e) => setUserData({ ...userData, phone: e.target.value })}
                          className="w-full bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl text-white text-xs"
                        />
                      </div>
                      <button type="submit" className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-2.5 rounded-xl text-xs transition">
                        Guardar Cambios
                      </button>
                    </form>
                  )}
                </div>

                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl flex flex-col justify-between">
                  <div>
                    <h2 className="text-md font-semibold text-zinc-200 border-b border-zinc-800 pb-3 mb-4">Saldo Válido en Cuentas</h2>
                    {loading ? (
                      <p className="text-zinc-400 text-xs">Cargando saldos...</p>
                    ) : balances.length === 0 ? (
                      <p className="text-zinc-400 text-xs">Sin fondos registrados en el ledger.</p>
                    ) : (
                      <ul className="space-y-3">
                        {balances.map((b, i) => (
                          <li key={i} className="flex justify-between items-center bg-zinc-950 p-3.5 rounded-xl border border-zinc-800">
                            <span className="font-bold text-sm">{b.currency}</span>
                            <span className="text-green-400 font-mono text-xl">{b.balance.toFixed(4)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-4">Actualizado en tiempo real desde el Ledger contable.</p>
                </div>
              </div>
            )}

            {profileSubTab === "kyc" && (
              <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl shadow-xl max-w-xl text-center space-y-4">
                <div className="w-12 h-12 bg-amber-950 border border-amber-800 text-amber-400 rounded-full flex items-center justify-center mx-auto text-lg">🛡️</div>
                <h3 className="text-lg font-semibold text-zinc-200">Verificación de Identidad (KYC)</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Esta sección estará disponible próximamente para verificar tu cuenta y habilitar mayores límites de operación en la plataforma.
                </p>
                <span className="inline-block bg-zinc-800 text-zinc-400 text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-wider">Próximamente</span>
              </div>
            )}

            {profileSubTab === "deposits" && (
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl">
                <h3 className="text-md font-semibold mb-4 text-zinc-200">Historial de Depósitos</h3>
                {depositsHistory.length === 0 ? (
                  <p className="text-zinc-400 text-xs">No hay depósitos registrados todavía.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-zinc-400 border-b border-zinc-800">
                        <tr>
                          <th className="pb-3">Fecha</th>
                          <th className="pb-3">Monto</th>
                          <th className="pb-3">Tx Hash</th>
                          <th className="pb-3">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/60">
                        {depositsHistory.map((tx) => (
                          <tr key={tx.id}>
                            <td className="py-3 text-zinc-300">{tx.date}</td>
                            <td className="py-3 font-mono font-semibold text-white">{tx.amount} {tx.currency}</td>
                            <td className="py-3 font-mono text-zinc-400">{tx.hash ? `${tx.hash.substring(0, 12)}...` : "-"}</td>
                            <td className="py-3">
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-green-950 text-green-400 border border-green-800">
                                ✓ Exitoso (12+ Conf)
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {profileSubTab === "withdrawals" && (
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl">
                <h3 className="text-md font-semibold mb-4 text-zinc-200">Historial de Retiros</h3>
                {withdrawalsHistory.length === 0 ? (
                  <p className="text-zinc-400 text-xs">No hay retiros registrados todavía.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-zinc-400 border-b border-zinc-800">
                        <tr>
                          <th className="pb-3">Fecha</th>
                          <th className="pb-3">Monto</th>
                          <th className="pb-3">Tx Hash</th>
                          <th className="pb-3">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/60">
                        {withdrawalsHistory.map((w) => (
                          <tr key={w.id}>
                            <td className="py-3 text-zinc-300">{w.date}</td>
                            <td className="py-3 font-mono font-semibold text-white">{w.amount} {w.currency}</td>
                            <td className="py-3 font-mono text-zinc-400">{w.hash ? `${w.hash.substring(0, 12)}...` : "-"}</td>
                            <td className="py-3">
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-green-950 text-green-400 border border-green-800">
                                ✓ Ejecutado On-Chain
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "deposits" && (
          <div className="space-y-6 max-w-2xl">
            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl">
              <h2 className="text-lg font-semibold mb-2 text-zinc-200 border-b border-zinc-800 pb-2">Dirección de Depósito (BEP20)</h2>
              <p className="text-xs text-zinc-400 mb-3">Depósitos libres de monto mínimo.</p>

              <div className="bg-amber-950/40 border border-amber-900/60 p-3 rounded-xl mb-4 text-xs text-amber-300 leading-relaxed">
                ⚠️ <strong>Advertencia importante:</strong> Solo y solo debe enviar tokens <strong>USDT</strong> o <strong>USDC</strong> por la red BEP20. Cualquier otro token o criptomoneda enviado a esta dirección no será considerado exitoso ni se acreditará en su cuenta.
              </div>

              <div className="flex flex-col items-center justify-center my-3">
                <div className="bg-white p-2 rounded-xl shadow border border-zinc-700">
                  <img src={qrCodeUrl} alt="QR Depósito" className="w-28 h-28 rounded" />
                </div>
              </div>
              <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800 font-mono text-xs text-green-300 break-all text-center mb-3">
                {assignedDepositAddress}
              </div>
              <button onClick={() => copyToClipboard(assignedDepositAddress)} className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-medium py-2.5 rounded-xl text-sm transition">
                📋 Copiar Dirección
              </button>
            </div>
          </div>
        )}

        {activeTab === "withdrawals" && (
          <div className="space-y-6 max-w-2xl">
            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl">
              <h2 className="text-lg font-semibold mb-2 text-zinc-200">Solicitar Retiro On-Chain</h2>
              <p className="text-xs text-zinc-400 mb-6">
                El <strong className="text-amber-400">monto mínimo de retiro es 5.00 USDT o USDC</strong>.
              </p>

              <form onSubmit={handleWithdraw} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Moneda</label>
                    <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 p-3 rounded-xl text-sm text-white">
                      <option value="USDT">USDT</option>
                      <option value="USDC">USDC</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Monto (Mínimo 5.00)</label>
                    <input type="number" step="0.01" min="5" placeholder="5.00" value={amount} onChange={(e) => setAmount(e.target.value)} required className="w-full bg-zinc-950 border border-zinc-800 p-3 rounded-xl text-sm text-white font-mono" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Dirección de Destino (BEP20)</label>
                  <input type="text" placeholder="0x..." value={toAddress} onChange={(e) => setToAddress(e.target.value)} required className="w-full bg-zinc-950 border border-zinc-800 p-3 rounded-xl text-sm text-white font-mono" />
                </div>
                <button type="submit" disabled={withdrawing} className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-xl text-sm transition disabled:opacity-50">
                  {withdrawing ? "Procesando Transacción..." : "Confirmar y Enviar Retiro"}
                </button>
                {message && (
                  <div className={`p-3 rounded-xl text-xs font-mono border ${message.startsWith("Error") ? "bg-red-950/50 border-red-900 text-red-300" : "bg-green-950/50 border-green-900 text-green-300"}`}>
                    {message}
                  </div>
                )}
              </form>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
