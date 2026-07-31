import { getActiveLocale } from "@/i18n/detect";
import { Locale } from "@/i18n";
import { dictionaries } from "@/i18n";
import RegisterClient from "./register-client";

export default async function RegisterPage() {
  const currentLang = await getActiveLocale();
  const t = dictionaries[currentLang];

  return <RegisterClient lang={currentLang} t={t} />;
}
