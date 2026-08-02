import { common } from "./dictionaries/common";
import { landing } from "./dictionaries/landing";
import { auth } from "./dictionaries/auth";
import { dashboard } from "./dictionaries/dashboard";
import { legalDict } from "./dictionaries/legal";

export type Locale = "es" | "en" | "pt" | "fr" | "de" | "zh" | "jp";

const locales: Locale[] = ["es", "en", "pt", "fr", "de", "zh", "jp"];

export const dictionaries = locales.reduce((acc, lang) => {
  acc[lang] = {
    ...(common[lang] || common.en),
    ...(landing[lang] || landing.en),
    legalContent: legalDict[lang] || legalDict.en,
  };
  return acc;
}, {} as Record<Locale, any>);

export async function getDictionary(lang: Locale, namespace?: string) {
  const currentLang = locales.includes(lang) ? lang : "en";

  if (namespace === "dashboard" && dashboard) {
    return {
      ...(dashboard.en || {}),
      ...(dashboard[currentLang] || {}),
    };
  }
  if (namespace === "auth" && auth) {
    return {
      ...(auth.en || {}),
      ...(auth[currentLang] || {}),
    };
  }

  return dictionaries[currentLang] || dictionaries.en;
}
