"use client";

import { useState, useEffect } from "react";
import { Locale } from "@/i18n";

interface Props {
  currentLang: Locale;
  onLocaleChange?: (locale: Locale) => void;
}

const languages: { code: Locale; label: string; flag: string }[] = [
  { code: "en", label: "EN", flag: "🇺🇸" },
  { code: "es", label: "ES", flag: "🇪🇸" },
  { code: "pt", label: "PT", flag: "🇧🇷" },
  { code: "fr", label: "FR", flag: "🇫🇷" },
  { code: "jp", label: "JP", flag: "🇯🇵" },
  { code: "zh", label: "ZH", flag: "🇨🇳" },
];

export default function LanguageSelector({ currentLang }: Props) {
  const [selectedLang, setSelectedLang] = useState<Locale>(currentLang);

  // Sincronizar con la prop o detectar la cookie localmente al montar
  useEffect(() => {
    const match = document.cookie.match(new RegExp("(^| )NEXT_LOCALE=([^;]+)"));
    if (match && match[2]) {
      setSelectedLang(match[2] as Locale);
    } else {
      setSelectedLang(currentLang);
    }
  }, [currentLang]);

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLang = e.target.value as Locale;
    setSelectedLang(newLang);
    document.cookie = `NEXT_LOCALE=${newLang}; path=/; max-age=31536000; SameSite=Lax`;
    window.location.reload();
  };

  return (
    <div className="relative inline-flex items-center">
      <select
        value={selectedLang}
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
