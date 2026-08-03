"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import LootiaBrand from "@/components/ui/LootiaBrand";
import LanguageSelector from "@/components/ui/LanguageSelector";
import { Locale } from "@/i18n";

export default function RegisterClient({ lang, t = {} }: { lang: Locale; t: any }) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);
    const username = (formData.get("username") as string || "").trim();
    const name = (formData.get("name") as string || "").trim();
    const email = (formData.get("email") as string || "").trim();
    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;
    const honeypot = formData.get("website") as string;

    // Validaciones inmediatas en cliente traducidas
    if (username.length < 3) {
      setError(t.ERR_USERNAME_LENGTH || "El nombre de usuario debe tener entre 3 y 20 caracteres");
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      setError(t.ERR_USERNAME_FORMAT || "El usuario solo puede contener letras, números y guiones bajos (_)");
      return;
    }

    if (password.length < 8) {
      setError(t.ERR_PASSWORD_LENGTH || "La contraseña debe tener al menos 8 caracteres");
      return;
    }

    const passwordRequirements = [
      /[A-Z]/.test(password),
      /[a-z]/.test(password),
      /[0-9]/.test(password),
      /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
    ];

    if (!passwordRequirements.every(Boolean)) {
      setError(t.ERR_PASSWORD_COMPLEXITY || "La contraseña no cumple con los requisitos de seguridad");
      return;
    }

    if (password !== confirmPassword) {
      setError(t.passwordsDoNotMatch || "Las contraseñas no coinciden");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, name, email, password, honeypot }),
      });

      const data = await res.json();

      if (!res.ok) {
        const errorKey = data.errorCode;
        const translatedError = errorKey && t[errorKey] ? t[errorKey] : (data.error || t.unexpectedError);
        throw new Error(translatedError);
      }

      router.push(`/${lang}/login?registered=true`);
    } catch (err: any) {
      setError(err.message);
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
          <h1 className="text-xl font-bold tracking-tight text-white pt-2">{t.register || "Registro"}</h1>
        </div>

        {error && (
          <div className="p-3 text-xs text-red-400 bg-red-950/60 border border-red-800/60 rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" />

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">{t.usernameLabel || "Nombre de Usuario"}</label>
            <input
              name="username"
              type="text"
              required
              className="w-full px-3.5 py-2.5 bg-gray-950 border border-gray-800 rounded-xl text-sm focus:outline-none focus:border-emerald-500 text-white transition"
              placeholder={t.usernamePlaceholder || "usuario123"}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">{t.nameLabel || "Nombre Completo"}</label>
            <input
              name="name"
              type="text"
              required
              className="w-full px-3.5 py-2.5 bg-gray-950 border border-gray-800 rounded-xl text-sm focus:outline-none focus:border-emerald-500 text-white transition"
              placeholder={t.namePlaceholder || "Tu Nombre Completo"}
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
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a10.12 10.12 0 01-1.228-.696 10.12 10.12 0 012.036-2.828c1.274-4.057 5.064-7 9.542-7 4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
              </button>
            </div>
            <p className="text-[10px] text-gray-500 mt-1">
              {t.passwordHint || "Mín. 8 caracteres, 1 mayúscula, 1 minúscula, 1 número y 1 símbolo."}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">{t.confirmPasswordLabel || "Confirmar Contraseña"}</label>
            <div className="relative">
              <input
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                required
                className="w-full px-3.5 py-2.5 pr-10 bg-gray-950 border border-gray-800 rounded-xl text-sm focus:outline-none focus:border-emerald-500 text-white transition"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-200 transition"
              >
                {showConfirmPassword ? (
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a10.12 10.12 0 01-1.228-.696 10.12 10.12 0 012.036-2.828c1.274-4.057 5.064-7 9.542-7 4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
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
            {loading ? (t.Registering || "Registrando...") : (t.freeAccount || "Crear Cuenta")}
          </button>
        </form>

        <p className="text-xs text-center text-gray-400 pt-2">
          {t.hasAccount || "¿Ya tienes una cuenta?"}{" "}
          <Link href={`/${lang}/login`} className="text-emerald-400 hover:underline font-medium">
            {t.login || "Iniciar Sesión"}
          </Link>
        </p>

      </div>
    </div>
  );
}
