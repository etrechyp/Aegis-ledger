import Link from "next/link";
import LootiaBrand from "@/components/ui/LootiaBrand";
import LanguageSelector from "@/components/ui/LanguageSelector";
import { dictionaries, Locale } from "@/i18n";

export default function Footer({ lang = "en" }: { lang?: Locale }) {
  const t = dictionaries[lang] || dictionaries.en;

  return (
    <footer className="border-t border-gray-800/80 bg-gray-950 text-gray-400 text-sm z-10 pt-12 pb-8 px-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 pb-12 border-b border-gray-800/60">
        
        {/* Columna de Marca */}
        <div className="space-y-4 md:col-span-1">
          <Link href="/" className="inline-block">
            <LootiaBrand className="h-8 w-auto" />
          </Link>
          <p className="text-xs text-gray-500 leading-relaxed">
            {t.tagline}
          </p>
          {/* Selector de idioma ubicado cómodamente en el footer (ideal para móvil) */}
          <div className="pt-2">
            <LanguageSelector currentLang={lang} />
          </div>
        </div>

        {/* Columna Plataforma */}
        <div className="space-y-3">
          <p className="text-xs font-bold tracking-widest uppercase text-emerald-400">{t.platform}</p>
          <ul className="space-y-2 text-xs">
            <li><Link href="/dashboard" className="hover:text-white transition">{t.dashboard}</Link></li>
          </ul>
        </div>

        {/* Columna Legal */}
        <div className="space-y-3">
          <p className="text-xs font-bold tracking-widest uppercase text-emerald-400">{t.legal}</p>
          <ul className="space-y-2 text-xs">
            <li><Link href="/legal/terms" className="hover:text-white transition">{t.terms}</Link></li>
            <li><Link href="/legal/privacy" className="hover:text-white transition">{t.privacy}</Link></li>
            <li><Link href="/legal/arbitration" className="hover:text-white transition">{t.arbitration}</Link></li>
          </ul>
        </div>

        {/* Columna Comunidad / Soporte */}
        <div className="space-y-3">
          <p className="text-xs font-bold tracking-widest uppercase text-emerald-400">{t.community}</p>
          <ul className="space-y-2 text-xs">
            <li><Link href="/support" className="hover:text-white transition">{t.support}</Link></li>
            <li><Link href="/docs/api" className="hover:text-white transition">{t.api}</Link></li>
          </ul>
        </div>

      </div>

      {/* Copyright y protocolo inferior exacto */}
      <div className="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-gray-500 gap-4">
        <p>&copy; 2026 AegisLedger (Lootia.xyz). {t.rights}</p>
        <p className="text-emerald-400 font-semibold">AegisLedger protocol v1.0</p>
      </div>
    </footer>
  );
}
