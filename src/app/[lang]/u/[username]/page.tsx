import { notFound } from "next/navigation";
import clientPromise from "@/lib/db/mongoClient";
import { Star, ShieldCheck, Calendar, MessageSquare, ShieldAlert } from "lucide-react";
import CloseOrReturnButton from "@/components/ui/CloseOrReturnButton";

interface PublicProfileProps {
  params: Promise<{
    lang: string;
    username: string;
  }>;
}

export default async function PublicProfilePage({ params }: PublicProfileProps) {
  const resolvedParams = await params;
  const username = resolvedParams.username.toLowerCase().trim();
  const lang = resolvedParams.lang || "es";

  const client = await clientPromise;
  const db = client.db();

  // 1. Buscar usuario en la base de datos
  const user = await db.collection("users").findOne(
    { username },
    { projection: { password: 0, twoFactorSecret: 0, depositIndex: 0 } }
  );

  if (!user) {
    notFound();
  }

  // 2. Calcular días de registro reales
  const createdAt = user.createdAt ? new Date(user.createdAt) : new Date();
  const diffTime = Math.abs(Date.now() - createdAt.getTime());
  const memberDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  // 3. Consultar Reseñas Reales de MongoDB
  const rawReviews = await db
    .collection("reviews")
    .find({ sellerId: user._id })
    .sort({ createdAt: -1 })
    .toArray();

  // Obtener usernames de los compradores que hicieron las reseñas
  const buyerIds = rawReviews.map((r) => r.buyerId);
  const buyers = await db
    .collection("users")
    .find({ _id: { $in: buyerIds } }, { projection: { username: 1, name: 1 } })
    .toArray();

  const buyerMap = new Map(buyers.map((b) => [b._id.toString(), b.username || b.name]));

  const reviews = rawReviews.map((r) => ({
    id: r._id.toString(),
    author: buyerMap.get(r.buyerId?.toString()) || "Trader",
    rating: Number(r.rating) || 5,
    comment: r.comment || "",
    createdAt: r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "Reciente",
  }));

  // 4. Métricas y Estadísticas Reales
  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / totalReviews).toFixed(1)
      : "0.0";

  const positiveReviews = reviews.filter((r) => r.rating >= 4).length;
  const negativeReviews = reviews.filter((r) => r.rating <= 2).length;

  // Textos de Interfaz según Idioma
  const dict = {
    es: {
      closeTab: "Cerrar pestaña",
      verified: "Vendedor Verificado (KYC)",
      memberFor: "Miembro hace",
      days: "días",
      day: "día",
      rating: "Rating Promedio",
      reviewsTitle: "Reputación & Reseñas",
      noReviews: "Este usuario aún no tiene valoraciones de compradores.",
      protectionTitle: "Protección Aegis Escrow",
      protectionDesc: "Todas las transacciones en Lootia cuentan con contrato de custodia P2P. Los fondos permanecen congelados hasta la entrega satisfactoria.",
      positive: "Positivos",
      negative: "Negativos",
      noRatingYet: "Sin valoraciones",
    },
    en: {
      closeTab: "Close tab",
      verified: "Verified Seller (KYC)",
      memberFor: "Member for",
      days: "days",
      day: "day",
      rating: "Average Rating",
      reviewsTitle: "Reputation & Reviews",
      noReviews: "This user does not have any buyer reviews yet.",
      protectionTitle: "Aegis Escrow Protection",
      protectionDesc: "All transactions on Lootia are protected by P2P custody contracts. Funds remain locked until successful delivery.",
      positive: "Positive",
      negative: "Negative",
      noRatingYet: "No ratings yet",
    },
  };

  const t = dict[lang as keyof typeof dict] || dict.es;

  return (
    <main className="min-h-screen bg-gray-950 text-gray-100 font-sans p-4 sm:p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Botón de Cerrar Pestaña / Volver */}
        <CloseOrReturnButton lang={lang} label={t.closeTab} />

        {/* Card Principal del Perfil Público */}
        <div className="bg-gray-900 border border-gray-800 p-6 sm:p-8 rounded-3xl shadow-2xl relative overflow-hidden backdrop-blur">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-400" />

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {/* Avatar */}
            <div className="w-20 h-20 bg-emerald-950 text-emerald-400 border border-emerald-500/40 rounded-2xl flex items-center justify-center font-bold text-3xl shadow-lg shadow-emerald-500/10 shrink-0">
              {user.username ? user.username.charAt(0).toUpperCase() : "U"}
            </div>

            {/* Info Vendedor */}
            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
                <h1 className="text-2xl font-black text-white font-mono tracking-tight">@{user.username}</h1>
                {user.kyc?.isVerified && (
                  <span className="text-xs font-semibold text-emerald-400 bg-emerald-950/80 border border-emerald-800/80 px-2.5 py-1 rounded-full flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> {t.verified}
                  </span>
                )}
              </div>

              <p className="text-xs text-gray-400 flex items-center justify-center sm:justify-start gap-1">
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                {t.memberFor} {memberDays} {memberDays === 1 ? t.day : t.days}
              </p>

              {/* Badges de Reputación */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-2 text-xs">
                <div className="bg-gray-950 border border-gray-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span className="text-amber-400 font-bold">{totalReviews > 0 ? averageRating : t.noRatingYet}</span>
                  {totalReviews > 0 && <span className="text-gray-500">/ 5.0</span>}
                </div>

                <div className="bg-gray-950 border border-gray-800 px-3 py-1.5 rounded-xl">
                  <span className="text-emerald-400 font-bold">{positiveReviews} {t.positive}</span>
                  <span className="text-gray-600 mx-1.5">|</span>
                  <span className="text-red-400 font-bold">{negativeReviews} {t.negative}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Reseñas y Protección Escrow */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Listado de Reseñas Reales */}
          <div className="md:col-span-2 space-y-4">
            <h2 className="text-sm font-bold text-gray-200 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              {t.reviewsTitle} ({totalReviews})
            </h2>

            {reviews.length === 0 ? (
              <div className="bg-gray-900/60 border border-gray-800 p-8 rounded-2xl text-center text-gray-400 text-xs">
                {t.noReviews}
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-gray-900 border border-gray-800 p-4 rounded-2xl space-y-2 text-xs shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-200 font-mono">@{rev.author}</span>
                      <div className="flex items-center text-amber-400">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-amber-400" />
                        ))}
                      </div>
                    </div>
                    {rev.comment && <p className="text-gray-300 leading-relaxed">{rev.comment}</p>}
                    <p className="text-[10px] font-mono text-gray-500">{rev.createdAt}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Lateral de Garantía */}
          <div className="space-y-4">
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-2xl space-y-3 text-xs">
              <h3 className="font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-emerald-400" />
                {t.protectionTitle}
              </h3>
              <p className="text-gray-400 leading-relaxed">{t.protectionDesc}</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
