"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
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
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
      const result = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (result?.error) {
        setError(t.invalidCredentialsError || "Credenciales inválidas o error de acceso");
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

        <form onSubmit={handleSubmit} className="space-y-4">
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
                {showPassword ? (
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 123c1.274-4.057 5.064-7 9.542-7 4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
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

        {/* 
        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-gray-800"></div>
          <span className="flex-shrink mx-4 text-gray-500 text-xs">{t.or || "o"}</span>
          <div className="flex-grow border-t border-gray-800"></div>
        </div>

        <button
          onClick={() => signIn("google", { callbackUrl: `/${lang}/dashboard` })}
          className="w-full py-2.5 px-4 bg-gray-950 hover:bg-gray-800 border border-gray-800 text-gray-200 rounded-xl font-medium text-sm transition flex items-center justify-center gap-2"
        >
          {t.googleButton || "Continuar con Google"}
        </button> 
        */}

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
