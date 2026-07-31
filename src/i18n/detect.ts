import { cookies, headers } from "next/headers";
import { Locale, dictionaries } from "./index";

export async function getActiveLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const savedLocale = cookieStore.get("NEXT_LOCALE")?.value as Locale;

  if (savedLocale && savedLocale in dictionaries) {
    return savedLocale;
  }

  const headersList = await headers();
  const acceptLanguage = headersList.get("accept-language") || "";
  const browserLang = acceptLanguage.split(",")[0].slice(0, 2).toLowerCase() as Locale;

  if (browserLang in dictionaries) {
    return browserLang;
  }

  return "en";
}
