"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import LootiaBrand from "@/components/ui/LootiaBrand";
import LanguageSelector from "@/components/ui/LanguageSelector";
import { Locale } from "@/i18n";

export default function RegisterClient({ lang, t }: { lang: Locale; t: any }) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al registrarse");
      }

      router.push("/login?registered=true");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center relative overflow-hidden px-6 py-12">

      {/* Selector de idioma flotante */}
      <div className="absolute top-6 right-6 z-20">
        <LanguageSelector currentLocale={lang} />
      </div>

      {/* Fondo Animado RGB */}
      <div className="absolute inset-0 opacity-20 pointer-events-none flex items-center justify-center">
        <div className="w-[600px] h-[600px] bg-gradient-to-tr from-emerald-500 via-cyan-500 to-indigo-600 rounded-full blur-[140px] animate-pulse"></div>
      </div>

      <div className="w-full max-w-md p-8 space-y-6 bg-gray-900/60 rounded-2xl shadow-2xl border border-gray-800 backdrop-blur z-10">

        <div className="flex flex-col items-center justify-center space-y-2">
          <Link href="/">
            <LootiaBrand className="h-8 w-auto" />
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-white pt-2">{t.register || "Registro"}</h1>
        </div>

        {error && (
          <div className="p-3 text-xs text-red-400 bg-red-950/60 border border-red-800/60 rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">{t.nameLabel || "Nombre"}</label>
            <input
              name="name"
              type="text"
              required
              className="w-full px-3.5 py-2.5 bg-gray-950 border border-gray-800 rounded-xl text-sm focus:outline-none focus:border-emerald-500 text-white transition"
              placeholder={t.namePlaceholder || "Tu Nombre"}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">{t.emailLabel || "Correo Electrónico"}</label>
            <input
              name="email"
              type="email"
              required
              className="w-full px-3.5 py-2.5 bg-gray-950 border border-gray-800 rounded-xl text-sm focus:outline-none focus:border-emerald-500 text-white transition"
              placeholder={t.emailPlaceholder || "tu@correo.com"}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">{t.passwordLabel || "Contraseña"}</label>
            <input
              name="password"
              type="password"
              required
              className="w-full px-3.5 py-2.5 bg-gray-950 border border-gray-800 rounded-xl text-sm focus:outline-none focus:border-emerald-500 text-white transition"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-gray-950 rounded-xl font-bold text-sm transition shadow-lg shadow-emerald-500/20 disabled:opacity-50"
          >
            {loading ? (t.loadingRegister || "Registrando...") : (t.freeAccount || "Crear Cuenta")}
          </button>
        </form>

        <p className="text-xs text-center text-gray-400 pt-2">
          {t.hasAccount || "Ya tienes una cuenta?"}{" "}
          <Link href="/login" className="text-emerald-400 hover:underline font-medium">
            {t.login || "Inicia sesión"}
          </Link>
        </p>

      </div>
    </div>
  );
}

