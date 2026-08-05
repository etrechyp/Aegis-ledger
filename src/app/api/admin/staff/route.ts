import { NextResponse } from "next/server";
import { auth } from "@/auth";
import dbConnect from "@/lib/db";
import User, { UserRole } from "@/models/User";

// Obtener lista de usuarios para gestión de staff
export async function GET(req: Request) {
  try {
    const session = await auth();
    const currentUserRole = (session?.user as any)?.role;

    if (!session || (currentUserRole !== "founder" && currentUserRole !== "co-founder")) {
      return NextResponse.json({ success: false, error: "No autorizado" }, { status: 403 });
    }

    await dbConnect();

    const url = new URL(req.url);
    const search = url.searchParams.get("search") || "";

    const query: any = {};
    if (search) {
      query.$or = [
        { email: { $regex: search, $options: "i" } },
        { username: { $regex: search, $options: "i" } },
        { name: { $regex: search, $options: "i" } },
      ];
    }

    const users = await User.find(query)
      .select("name username email role kyc ban createdAt")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return NextResponse.json({ success: true, users });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// Modificar el rol de un usuario
export async function PATCH(req: Request) {
  try {
    const session = await auth();
    const currentUserRole: UserRole = (session?.user as any)?.role;
    const currentUserId = (session?.user as any)?.id;

    if (!session || (currentUserRole !== "founder" && currentUserRole !== "co-founder")) {
      return NextResponse.json({ success: false, error: "No autorizado" }, { status: 403 });
    }

    const { targetUserId, newRole } = await req.json();

    if (!targetUserId || !newRole) {
      return NextResponse.json({ success: false, error: "Parámetros incompletos" }, { status: 400 });
    }

    // Regla: No se permite asignar 'founder' vía API
    if (newRole === "founder") {
      return NextResponse.json(
        { success: false, error: "El rol Founder es único e inmutable." },
        { status: 403 }
      );
    }

    // Regla: Solo el Founder puede asignar o revocar el rol 'co-founder'
    if (newRole === "co-founder" && currentUserRole !== "founder") {
      return NextResponse.json(
        { success: false, error: "Solo el Founder puede designar un Co-Founder." },
        { status: 403 }
      );
    }

    await dbConnect();

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return NextResponse.json({ success: false, error: "Usuario no encontrado" }, { status: 404 });
    }

    // Proteger al Founder de cualquier modificación
    if (targetUser.role === "founder") {
      return NextResponse.json(
        { success: false, error: "No se pueden modificar los permisos del Founder principal." },
        { status: 403 }
      );
    }

    // Si la meta es quitar o poner 'co-founder', se requiere ser Founder
    if (targetUser.role === "co-founder" && currentUserRole !== "founder") {
      return NextResponse.json(
        { success: false, error: "Solo el Founder puede modificar los permisos del Co-Founder." },
        { status: 403 }
      );
    }

    // Evitar automodificación
    if (targetUser._id.toString() === currentUserId) {
      return NextResponse.json({ success: false, error: "No puedes modificar tu propio rol." }, { status: 400 });
    }

    targetUser.role = newRole;
    await targetUser.save();

    return NextResponse.json({
      success: true,
      message: `Rol de ${targetUser.username} actualizado a ${newRole} exitosamente.`,
      user: {
        id: targetUser._id,
        role: targetUser.role,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
