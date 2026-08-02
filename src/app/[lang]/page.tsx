import { auth } from "@/auth";
import Link from "next/link";
import LootiaLogo from "@/components/ui/LootiaLogo";
import LootiaBrand from "@/components/ui/LootiaBrand";
import Footer from "@/components/ui/Footer";
import LanguageSelector from "@/components/ui/LanguageSelector";
import { getDictionary, Locale } from "@/i18n";
import { Metadata } from "next";

type Props = {
  params: Promise<{ lang: Locale }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const baseUrl = "https://lootia.xyz";

  return {
    title: "Lootia - Game Escrow & Item Marketplace",
    description: "Secure escrow service for gaming assets, rare items, currencies, and accounts.",
    alternates: {
      canonical: `${baseUrl}/${lang}`,
      languages: {
        en: `${baseUrl}/en`,
        es: `${baseUrl}/es`,
        pt: `${baseUrl}/pt`,
        fr: `${baseUrl}/fr`,
        de: `${baseUrl}/de`,
        zh: `${baseUrl}/zh`,
        jp: `${baseUrl}/jp`,
      },
    },
  };
}

export default async function HomePage({ params }: Props) {
  const { lang } = await params;
  const session = await auth();

  const validLocales: Locale[] = ["es", "en", "pt", "fr", "de", "zh", "jp"];
  const currentLang: Locale = validLocales.includes(lang) ? lang : "en";
  const t = await getDictionary(currentLang);

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col relative overflow-hidden">

      {/* Fondo Animado RGB */}
      <div className="absolute inset-0 opacity-25 pointer-events-none flex items-center justify-center">
        <div className="w-[700px] h-[700px] bg-gradient-to-tr from-emerald-500 via-cyan-500 to-indigo-600 rounded-full blur-[140px] animate-pulse"></div>
      </div>

      {/* Navbar Superior */}
      <header className="border-b border-gray-800/80 bg-gray-950/80 backdrop-blur px-6 py-3 flex justify-between items-center max-w-7xl mx-auto w-full z-10">
        <div className="flex items-center gap-3">
          <Link href={`/${currentLang}`} className="flex items-center">
            <LootiaBrand className="h-10 w-auto" />
          </Link>
          <span className="text-xs bg-emerald-950/60 text-emerald-400 px-2 py-0.5 rounded border border-emerald-800/50 hidden sm:inline">
            AegisLedger
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:block">
            <LanguageSelector currentLang={currentLang} />
          </div>
          {session?.user ? (
            <Link href={`/${currentLang}/dashboard`} className="text-sm bg-emerald-500 hover:bg-emerald-400 text-gray-950 px-4 py-2 rounded-lg font-bold transition shadow-lg shadow-emerald-500/20">
              {t.dashboard}
            </Link>
          ) : (
            <div className="flex gap-2">
              <Link href={`/${currentLang}/login`} className="text-sm text-gray-300 hover:text-white px-3 py-2 transition flex items-center">
                {t.login}
              </Link>
              <Link href={`/${currentLang}/register`} className="text-sm bg-emerald-500 hover:bg-emerald-400 text-gray-950 px-4 py-2 rounded-lg font-bold transition shadow-lg shadow-emerald-500/20">
                {t.register}
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-16 max-w-4xl mx-auto space-y-8 z-10">

        <div className="w-full max-w-[340px] md:max-w-[440px] drop-shadow-[0_0_30px_rgba(0,245,155,0.3)]">
          <LootiaLogo />
        </div>

        <p className="text-base md:text-lg text-gray-300 max-w-2xl">
          {t.heroDesc}
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full justify-center pt-2">
          {session?.user ? (
            <Link href={`/${currentLang}/dashboard`} className="px-8 py-3 bg-emerald-500 hover:bg-emerald-400 text-gray-950 rounded-lg font-bold text-lg transition shadow-lg shadow-emerald-500/20">
              {t.myPanel}
            </Link>
          ) : (
            <>
              <Link href={`/${currentLang}/register`} className="px-8 py-3 bg-emerald-500 hover:bg-emerald-400 text-gray-950 rounded-lg font-bold text-lg transition shadow-lg shadow-emerald-500/20">
                {t.freeAccount}
              </Link>
              <Link href={`/${currentLang}/login`} className="px-8 py-3 bg-gray-900 hover:bg-gray-800 border border-gray-700 rounded-lg font-semibold text-lg transition">
                {t.login}
              </Link>
            </>
          )}
        </div>

        {/* Métricas del Sistema */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 pt-10 border-t border-gray-800/80 w-full text-left">
          <div className="bg-gray-900/60 border border-gray-800 p-5 rounded-xl backdrop-blur">
            <p className="text-2xl md:text-3xl font-extrabold text-emerald-400">$1.2M+</p>
            <p className="text-xs md:text-sm text-gray-400 mt-1">{t.protectedTx}</p>
          </div>
          <div className="bg-gray-900/60 border border-gray-800 p-5 rounded-xl backdrop-blur">
            <p className="text-2xl md:text-3xl font-extrabold text-cyan-400">99.9%</p>
            <p className="text-xs md:text-sm text-gray-400 mt-1">{t.successRate}</p>
          </div>
          <div className="col-span-2 md:col-span-1 bg-gray-900/60 border border-gray-800 p-5 rounded-xl backdrop-blur">
            <p className="text-2xl md:text-3xl font-extrabold text-indigo-400">0%</p>
            <p className="text-xs md:text-sm text-gray-400 mt-1">{t.zeroScams}</p>
          </div>
        </div>

      </section>

      {/* Footer */}
      <Footer lang={currentLang} />
    </div>
  );
}
