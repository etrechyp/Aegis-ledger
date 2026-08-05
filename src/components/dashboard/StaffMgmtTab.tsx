"use client";

import { useEffect, useState } from "react";
import { Users, Search, Crown, Sparkles, ShieldAlert, User as UserIcon, RefreshCw, CheckCircle2, AlertCircle } from "lucide-react";

interface StaffUser {
  _id: string;
  name: string;
  username: string;
  email: string;
  role: "founder" | "co-founder" | "admin" | "user";
  createdAt: string;
}

interface StaffMgmtTabProps {
  userRole: string;
}

export default function StaffMgmtTab({ userRole }: StaffMgmtTabProps) {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchStaff = async (query = "") => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/staff?search=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (data.success) {
        setUsers(data.users || []);
      } else {
        setMsg({ type: "error", text: data.error || "Error al cargar la lista" });
      }
    } catch (err) {
      setMsg({ type: "error", text: "Error de conexión con el servidor" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchStaff(search);
  };

  const handleRoleChange = async (targetUserId: string, newRole: string) => {
    setUpdatingId(targetUserId);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId, newRole }),
      });
      const data = await res.json();
      if (data.success) {
        setMsg({ type: "success", text: data.message });
        setUsers((prev) =>
          prev.map((u) => (u._id === targetUserId ? { ...u, role: newRole as any } : u))
        );
      } else {
        setMsg({ type: "error", text: data.error || "No se pudo actualizar el rol" });
      }
    } catch (err) {
      setMsg({ type: "error", text: "Error al actualizar el rol" });
    } finally {
      setUpdatingId(null);
    }
  };

  const renderRoleBadge = (role: string) => {
    switch (role) {
      case "founder":
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono bg-purple-950/80 text-purple-300 border border-purple-800 px-2.5 py-0.5 rounded-full font-semibold">
            <Crown className="w-3 h-3 text-amber-400" /> FOUNDER
          </span>
        );
      case "co-founder":
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono bg-cyan-950/80 text-cyan-300 border border-cyan-800 px-2.5 py-0.5 rounded-full font-semibold">
            <Sparkles className="w-3 h-3 text-cyan-400" /> CO-FOUNDER
          </span>
        );
      case "admin":
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono bg-amber-950/80 text-amber-300 border border-amber-800 px-2.5 py-0.5 rounded-full font-semibold">
            <ShieldAlert className="w-3 h-3 text-amber-400" /> ADMIN
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono bg-gray-800 text-gray-400 border border-gray-700 px-2.5 py-0.5 rounded-full">
            <UserIcon className="w-3 h-3" /> USER
          </span>
        );
    }
  };

  return (
    <div className="bg-gray-900/60 border border-cyan-900/50 p-6 rounded-2xl backdrop-blur space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-cyan-400 flex items-center gap-2">
            <Users className="w-5 h-5" /> Gestión de Equipo & Moderadores
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Asigna o remueve permisos de moderación (`ADMIN`) a los usuarios del sistema.
          </p>
        </div>

        {/* Buscador */}
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-500" />
            <input
              type="text"
              placeholder="Buscar por usuario o email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-gray-950 border border-gray-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 w-56 sm:w-64"
            />
          </div>
          <button
            type="submit"
            className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl border border-gray-700 transition"
            title="Buscar"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </form>
      </div>

      {msg && (
        <div
          className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
            msg.type === "success"
              ? "bg-emerald-950/60 text-emerald-300 border-emerald-800"
              : "bg-red-950/60 text-red-300 border-red-800"
          }`}
        >
          {msg.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Tabla de Usuarios */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-gray-800 text-gray-400 font-mono uppercase text-[10px]">
              <th className="py-2.5 px-3">Usuario</th>
              <th className="py-2.5 px-3">Email</th>
              <th className="py-2.5 px-3">Rol Actual</th>
              <th className="py-2.5 px-3">Asignación de Rol</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/60">
            {loading ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-gray-500">
                  Cargando lista de usuarios...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-gray-500">
                  No se encontraron usuarios.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const isFounderTarget = u.role === "founder";
                const isCoFounderTarget = u.role === "co-founder";
                const isDisabled =
                  updatingId === u._id ||
                  isFounderTarget ||
                  (isCoFounderTarget && userRole !== "founder");

                return (
                  <tr key={u._id} className="hover:bg-gray-800/30 transition">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-white">{u.name}</div>
                      <div className="text-[11px] text-gray-400 font-mono">@{u.username}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-gray-300">{u.email}</td>
                    <td className="py-3 px-3">{renderRoleBadge(u.role)}</td>
                    <td className="py-3 px-3">
                      {isFounderTarget ? (
                        <span className="text-[11px] text-gray-500 italic font-mono">Principal (Inmutable)</span>
                      ) : (
                        <select
                          disabled={isDisabled}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u._id, e.target.value)}
                          className="bg-gray-950 border border-gray-800 rounded-lg px-2.5 py-1 text-xs text-cyan-300 focus:outline-none focus:border-cyan-500 disabled:opacity-50 cursor-pointer"
                        >
                          <option value="user">USER (Usuario)</option>
                          <option value="admin">ADMIN (Moderador)</option>
                          {/* Exclusivo para que el Founder designe o remueva Co-Founder */}
                          {userRole === "founder" && (
                            <option value="co-founder">CO-FOUNDER</option>
                          )}
                        </select>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
