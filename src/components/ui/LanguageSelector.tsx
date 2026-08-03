"use client";

import { usePathname, useRouter } from "next/navigation";
import { Locale } from "@/i18n";

interface Props {
  currentLang: Locale;
}

const languages: { code: Locale; label: string; flag: string }[] = [
  { code: "en", label: "EN", flag: "🇺🇸" },
  { code: "es", label: "ES", flag: "🇪🇸" },
  { code: "pt", label: "PT", flag: "🇧🇷" },
  { code: "fr", label: "FR", flag: "🇫🇷" },
  { code: "de", label: "DE", flag: "🇩🇪" },
  { code: "jp", label: "JP", flag: "🇯🇵" },
  { code: "zh", label: "ZH", flag: "🇨🇳" },
];

export default function LanguageSelector({ currentLang }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  // Extraer siempre el idioma directo del primer segmento de la URL actual
  const activeLangFromUrl = (pathname.split("/")[1] as Locale) || currentLang || "es";

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLang = e.target.value as Locale;

    // Guardar cookie para futuras visitas
    document.cookie = `NEXT_LOCALE=${newLang}; path=/; max-age=31536000; SameSite=Lax`;

    // Reemplazar el segmento de idioma en la URL actual
    const segments = pathname.split("/");
    segments[1] = newLang;
    const newPath = segments.join("/");

    router.push(newPath);
  };

  return (
    <div className="relative inline-flex items-center">
      <select
        value={activeLangFromUrl}
        onChange={handleLanguageChange}
        className="bg-gray-900 border border-gray-800 text-gray-200 text-xs font-semibold rounded-lg px-2.5 py-1.5 outline-none focus:border-emerald-500 transition cursor-pointer appearance-none pr-6 text-center"
      >
        {languages.map((lang) => (
          <option key={lang.code} value={lang.code} className="bg-gray-900 text-white">
            {lang.flag} {lang.label}
          </option>
        ))}
      </select>
      <div className="absolute right-2 pointer-events-none text-gray-400 text-[10px]">
        ▼
      </div>
    </div>
  );
}
