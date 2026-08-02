import { dictionaries, Locale } from "@/i18n";

export default async function ArbitrationPage({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  const t = (dictionaries[lang] || dictionaries.en).legalContent;

  return (
    <article className="prose prose-invert max-w-none space-y-6 text-sm text-gray-300">
      <h1 className="text-2xl font-bold text-white border-b border-gray-800 pb-4">
        {t.arbitrationTitle}
      </h1>
      <p className="text-xs text-emerald-400 font-mono">{t.lastUpdated}</p>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">{t.arbSec1Title}</h2>
        <p className="leading-relaxed text-gray-400">{t.arbSec1Body}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">{t.arbSec2Title}</h2>
        <p className="leading-relaxed text-gray-400">{t.arbSec2Body}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">{t.arbSec3Title}</h2>
        <p className="leading-relaxed text-gray-400">{t.arbSec3Body}</p>
      </section>
    </article>
  );
}
