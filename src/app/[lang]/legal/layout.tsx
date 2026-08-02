import Link from "next/link";
import LootiaBrand from "@/components/ui/LootiaBrand";
import LanguageSelector from "@/components/ui/LanguageSelector";
import Footer from "@/components/ui/Footer";
import { dictionaries, Locale } from "@/i18n";

export default async function LegalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: Locale }>;
}) {
  const { lang } = await params;
  const t = (dictionaries[lang] || dictionaries.en).legalContent;

  return (
    <div className="min-h-screen bg-gray-950 text-gray-300 flex flex-col justify-between">
      <header className="border-b border-gray-800/80 bg-gray-950/80 backdrop-blur sticky top-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href={`/${lang}`}>
            <LootiaBrand className="h-7 w-auto" />
          </Link>
          <div className="flex items-center gap-4">
            <LanguageSelector currentLang={lang} />
            <Link
              href={`/${lang}`}
              className="text-xs text-gray-400 hover:text-emerald-400 transition"
            >
              {t.back}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-12">
        <div className="bg-gray-900/40 border border-gray-800/80 rounded-2xl p-8 md:p-12 shadow-2xl backdrop-blur">
          {children}
        </div>
      </main>

      <Footer lang={lang} />
    </div>
  );
}
