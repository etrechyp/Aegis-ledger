import { getDictionary, Locale } from "@/i18n";
import DashboardClient from "./dashboard-client";

interface PageProps {
  params: Promise<{
    lang: Locale;
  }>;
}

export default async function DashboardPage({ params }: PageProps) {
  const { lang } = await params;
  const dict = await getDictionary(lang, "dashboard");

  return <DashboardClient lang={lang} dict={dict} />;
}
