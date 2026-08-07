"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import LootiaBrand from "@/components/ui/LootiaBrand";
import LanguageSelector from "@/components/ui/LanguageSelector";
import { Locale } from "@/i18n";

export default function LoginClient({ lang, t = {} }: { lang: Locale; t: any }) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get("registered");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    e.stopPropagation();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = (formData.get("email") as string || "").trim();
    const password = formData.get("password") as string;

    try {
      const result = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (result?.error) {
        const errorKey = result.error;
        const translatedError = t[errorKey] || t.invalidCredentialsError || "Credenciales inválidas o error de acceso";
        setError(translatedError);
      } else {
        router.push(`/${lang}/dashboard`);
        router.refresh();
      }
    } catch (err) {
      setError(t.unexpectedError || "Ocurrió un error inesperado");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center relative overflow-hidden px-6 py-12">

      <div className="absolute top-6 right-6 z-20">
        <LanguageSelector currentLang={lang} />
      </div>

      <div className="absolute inset-0 opacity-20 pointer-events-none flex items-center justify-center">
        <div className="w-[600px] h-[600px] bg-gradient-to-tr from-emerald-500 via-cyan-500 to-indigo-600 rounded-full blur-[140px] animate-pulse"></div>
      </div>

      <div className="w-full max-w-md p-8 space-y-6 bg-gray-900/60 rounded-2xl shadow-2xl border border-gray-800 backdrop-blur z-10">

        <div className="flex flex-col items-center justify-center space-y-2">
          <Link href={`/${lang}`}>
            <LootiaBrand className="h-8 w-auto" />
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-white pt-2">{t.login || "Iniciar Sesión"}</h1>
        </div>

        {registered && (
          <div className="p-3 text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 rounded-xl">
            {t.accountCreatedSuccess || "¡Cuenta creada con éxito!"}
          </div>
        )}

        {error && (
          <div className="p-3 text-xs text-red-400 bg-red-950/60 border border-red-800/60 rounded-xl">
            {error}
          </div>
        )}

        <form method="POST" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">{t.emailOrUsernameLabel || "Correo o Usuario"}</label>
            <input
              name="email"
              type="text"
              required
              className="w-full px-3.5 py-2.5 bg-gray-950 border border-gray-800 rounded-xl text-sm focus:outline-none focus:border-emerald-500 text-white transition"
              placeholder={t.emailOrUsernamePlaceholder || "tu@correo.com o usuario123"}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">{t.passwordLabel || "Contraseña"}</label>
            <div className="relative">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                required
                className="w-full px-3.5 py-2.5 pr-10 bg-gray-950 border border-gray-800 rounded-xl text-sm focus:outline-none focus:border-emerald-500 text-white transition"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-200 transition"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-gray-950 rounded-xl font-bold text-sm transition shadow-lg shadow-emerald-500/20 disabled:opacity-50"
          >
            {loading ? (t.loadingLogin || "Ingresando...") : (t.login || "Iniciar Sesión")}
          </button>
        </form>

        <p className="text-xs text-center text-gray-400 pt-2">
          {t.noAccount || "¿No tienes una cuenta?"}{" "}
          <Link href={`/${lang}/register`} className="text-emerald-400 hover:underline font-medium">
            {t.register || "Registro"}
          </Link>
        </p>

      </div>
    </div>
  );
}
