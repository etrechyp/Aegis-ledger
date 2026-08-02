import { Locale, getDictionary } from "@/i18n";
import LoginClient from "./login-client";

type Props = {
  params: Promise<{ lang: Locale }>;
};

export default async function LoginPage({ params }: Props) {
  const { lang } = await params;
  const validLocales: Locale[] = ["es", "en", "pt", "fr", "de", "zh", "jp"];
  const currentLang: Locale = validLocales.includes(lang) ? lang : "en";
  
  const t = await getDictionary(currentLang, "auth");

  return <LoginClient lang={currentLang} t={t} />;
}
