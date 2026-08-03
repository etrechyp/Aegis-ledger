import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import Review from "@/models/Review";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    const username = searchParams.get("username");

    await dbConnect();

    let user: any;
    if (userId) {
      user = await User.findById(userId).lean();
    } else if (username) {
      user = await User.findOne({ username: username.toLowerCase() }).lean();
    }

    if (!user) {
      return NextResponse.json({ success: false, error: "Usuario no encontrado" }, { status: 404 });
    }

    // Calcular días desde el registro
    const createdAt = user.createdAt ? new Date(user.createdAt) : new Date();
    const diffTime = Math.abs(Date.now() - createdAt.getTime());
    const memberDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    // Obtener estadísticas reales de reseñas desde MongoDB
    const reviews = (await Review?.find({ sellerId: user._id }).sort({ createdAt: -1 }).lean()) || [];

    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? (reviews.reduce((acc: number, r: any) => acc + r.rating, 0) / totalReviews).toFixed(1)
        : "0.0";

    // Mapear dirección de depósito de forma flexible según como se llame en el modelo User
    const depositAddress = user.depositAddress || user.walletAddress || user.assignedAddress || user.wallet?.address || "";

    return NextResponse.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        phone: user.phone || "Sin registrar",
        twoFactorEnabled: !!user.twoFactorEnabled,
        depositAddress: depositAddress, // 👈 Se envía al Frontend
        createdAt: user.createdAt,
        memberDays,
        rating: Number(averageRating),
        totalReviews,
        reviews,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
