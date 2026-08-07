import { ReactNode } from "react";
import { Locale } from "@/i18n";

interface LegalLayoutProps {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}

export default async function LegalLayout({ children, params }: LegalLayoutProps) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang as Locale;

  return (
    <div className="legal-layout">
      {children}
    </div>
  );
}
