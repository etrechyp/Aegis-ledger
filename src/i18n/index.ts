import { common } from "./dictionaries/common";
import { landing } from "./dictionaries/landing";
import { auth } from "./dictionaries/auth";
import { dashboard } from "./dictionaries/dashboard";

export const dictionaries = {
  es: {
    ...common.es,
    ...landing.es,
    ...auth.es,
    ...dashboard.es,
  },
  en: {
    ...common.en,
    ...landing.en,
    ...auth.en,
    ...dashboard.en,
  },
  pt: {
    ...common.pt,
    ...landing.pt,
    ...auth.pt,
    ...dashboard.pt,
  },
  fr: {
    ...common.fr,
    ...landing.fr,
    ...auth.fr,
    ...dashboard.fr,
  },
  zh: {
    ...common.zh,
    ...landing.zh,
    ...auth.zh,
    ...dashboard.zh,
  },
  jp: {
    ...common.jp,
    ...landing.jp,
    ...auth.jp,
    ...dashboard.jp,
  },
};

export type Locale = keyof typeof dictionaries;
