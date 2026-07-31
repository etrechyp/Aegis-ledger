import { getActiveLocale } from "@/i18n/detect";
import { Locale } from "@/i18n";
import { dictionaries } from "@/i18n";
import LoginClient from "./login-client";

export default async function LoginPage() {
  const currentLang = await getActiveLocale();
  const t = dictionaries[currentLang];

  return <LoginClient lang={currentLang} t={t} />;
}
