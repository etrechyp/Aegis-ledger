import { Locale, getDictionary } from "@/i18n";
import RegisterClient from "./register-client";

type Props = {
  params: Promise<{ lang: Locale }>;
};

export default async function RegisterPage({ params }: Props) {
  const { lang } = await params;
  const validLocales: Locale[] = ["es", "en", "pt", "fr", "de", "zh", "jp"];
  const currentLang: Locale = validLocales.includes(lang) ? lang : "en";

  const t = await getDictionary(currentLang, "auth");

  return <RegisterClient lang={currentLang} t={t} />;
}
