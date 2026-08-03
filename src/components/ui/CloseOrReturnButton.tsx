"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, X } from "lucide-react";

interface CloseOrReturnButtonProps {
  lang: string;
  label: string;
}

export default function CloseOrReturnButton({ lang, label }: CloseOrReturnButtonProps) {
  const router = useRouter();

  const handleAction = () => {
    // Si la pestaña tiene historial previo en la misma ventana, intentamos cerrar o navegar
    if (window.history.length > 1 && window.opener) {
      window.close();
    } else {
      // Intentar cerrar la pestaña actual
      window.close();

      // Si el navegador bloquea window.close() porque la pestaña no fue creada por script,
      // redirigir al Dashboard tras un micro delay.
      setTimeout(() => {
        router.push(`/${lang}/dashboard`);
      }, 150);
    }
  };

  return (
    <button
      onClick={handleAction}
      className="text-xs text-gray-400 hover:text-white transition flex items-center gap-1.5 w-fit bg-gray-900 px-3 py-1.5 rounded-xl border border-gray-800 cursor-pointer"
    >
      <X className="w-3.5 h-3.5 text-emerald-400" /> {label}
    </button>
  );
}
