export function getMemberSinceText(createdAtInput: Date | string | number, lang: string = "es"): string {
  const createdAt = new Date(createdAtInput);
  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - createdAt.getTime());

  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  const isEs = lang === "es";

  // Menos de 1 hora
  if (diffHours < 1) {
    const mins = Math.max(1, diffMinutes);
    if (isEs) {
      return `Miembro hace ${mins} ${mins === 1 ? "minuto" : "minutos"}`;
    }
    return `Member for ${mins} ${mins === 1 ? "minute" : "minutes"}`;
  }

  // Menos de 24 horas (Menos de 1 día)
  if (diffHours < 24) {
    if (isEs) {
      return `Miembro hace ${diffHours} ${diffHours === 1 ? "hora" : "horas"}`;
    }
    return `Member for ${diffHours} ${diffHours === 1 ? "hour" : "hours"}`;
  }

  // 1 día o más
  if (isEs) {
    return `Miembro hace ${diffDays} ${diffDays === 1 ? "día" : "días"}`;
  }
  return `Member for ${diffDays} ${diffDays === 1 ? "day" : "days"}`;
}
