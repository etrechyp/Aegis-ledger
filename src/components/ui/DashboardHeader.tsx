"use client";

import LootiaBrand from "@/components/ui/LootiaBrand";
import LanguageSelector from "@/components/ui/LanguageSelector";
import { Locale } from "@/i18n";

interface DashboardHeaderProps {
  userId: string;
  locale?: Locale;
  setLocale?: (locale: Locale) => void;
  onLogout: () => void;
  t?: any;
}

export default function DashboardHeader({ userId, locale = "es", setLocale = () => {}, onLogout, t = {} }: DashboardHeaderProps) {
  return (
    <header className="border-b border-zinc-800 bg-zinc-900/60 backdrop-blur sticky top-0 z-50 px-6 py-4 flex justify-between items-center">
      <div className="flex items-center space-x-3">
        <LootiaBrand />
      </div>

      <div className="flex items-center space-x-4">
        <LanguageSelector currentLocale={locale} onLocaleChange={setLocale} />

        <span className="text-xs text-zinc-400 hidden sm:inline">ID: {userId.substring(0, 8)}...</span>

        <button
          onClick={onLogout}
          className="bg-red-950/60 hover:bg-red-900 border border-red-800 text-red-300 px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2"
        >
          {t?.logout || "Cerrar Sesión"}
        </button>
      </div>
    </header>
  );
}

