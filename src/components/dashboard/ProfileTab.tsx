"use client";

import { useState } from "react";

interface ProfileTabProps {
  userData: {
    name: string;
    email: string;
    phone: string;
  };
  setUserData: React.Dispatch<React.SetStateAction<any>>;
}

export default function ProfileTab({ userData, setUserData }: ProfileTabProps) {
  const [subTab, setSubTab] = useState<"info" | "kyc" | "security" | "reviews">("info");
  const [isEditing, setIsEditing] = useState(false);
  const [showPublicModal, setShowPublicModal] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header del Perfil */}
      <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-green-950 text-green-400 border-2 border-green-500 rounded-full flex items-center justify-center font-bold text-xl shadow-lg">
            {userData.name ? userData.name.charAt(0).toUpperCase() : "U"}
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              {userData.name} <span className="text-xs font-normal text-green-400 bg-green-950/80 px-2 py-0.5 rounded-full border border-green-800">Verificado</span>
            </h2>
            <p className="text-xs text-zinc-400">{userData.email}</p>
            <p className="text-[11px] text-amber-400 mt-0.5">⭐ 4.9 (24 operaciones)</p>
          </div>
        </div>

        <button
          onClick={() => setShowPublicModal(true)}
          className="w-full sm:w-auto bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 px-4 py-2.5 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2"
        >
          👁️ Previsualizar Perfil Público
        </button>
      </div>

      {/* Navegación Sub-Tabs */}
      <div className="flex bg-zinc-900 p-1.5 rounded-2xl border border-zinc-800 gap-1 overflow-x-auto text-xs">
        {[
          { key: "info", label: "Datos Personales" },
          { key: "security", label: "Seguridad y Clave" },
          { key: "kyc", label: "Verificación KYC" },
          { key: "reviews", label: "Comentarios (12)" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setSubTab(t.key as any)}
            className={`px-3.5 py-2 rounded-xl whitespace-nowrap transition font-medium ${
              subTab === t.key ? "bg-zinc-800 text-white shadow" : "text-zinc-400 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Datos Personales */}
      {subTab === "info" && (
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl space-y-4">
          <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
            <h3 className="text-sm font-semibold text-zinc-200">Información de Cuenta</h3>
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="text-xs text-green-400 hover:underline font-medium"
            >
              {isEditing ? "Cancelar" : "✏️ Corregir Datos"}
            </button>
          </div>

          {!isEditing ? (
            <div className="space-y-3 text-xs">
              <div className="flex justify-between bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                <span className="text-zinc-400">Nombre completo:</span>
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
                setIsEditing(false);
                alert("¡Datos actualizados!");
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-zinc-400 mb-1">Nombre</label>
                <input
                  type="text"
                  value={userData.name}
                  onChange={(e) => setUserData({ ...userData, name: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl text-white"
                />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Teléfono</label>
                <input
                  type="text"
                  value={userData.phone}
                  onChange={(e) => setUserData({ ...userData, phone: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl text-white"
                />
              </div>
              <button type="submit" className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-2.5 rounded-xl transition">
                Guardar Cambios
              </button>
            </form>
          )}
        </div>
      )}

      {/* Modal Previsualizar Perfil Público */}
      {showPublicModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 max-w-md w-full rounded-2xl p-6 space-y-4 text-center">
            <div className="w-16 h-16 bg-green-950 text-green-400 border-2 border-green-500 rounded-full flex items-center justify-center font-bold text-2xl mx-auto">
              {userData.name ? userData.name.charAt(0).toUpperCase() : "U"}
            </div>
            <h3 className="text-lg font-bold text-white">{userData.name}</h3>
            <p className="text-xs text-zinc-400">Comerciante Verificado en AegisLedger</p>
            <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800 text-xs text-zinc-300">
              ⭐ 4.9 / 5.0 (24 transacciones exitosas)
            </div>
            <button
              onClick={() => setShowPublicModal(false)}
              className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-semibold py-2.5 rounded-xl text-xs"
            >
              Cerrar Vista Previa
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
