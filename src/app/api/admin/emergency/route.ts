import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/db";
import SystemState from "@/models/SystemState";

const DEFAULT_STATE = {
  key: "global_system_state",
  emergencyPaused: false,
  pauseReason: "",
  updatedBy: "system",
};

export async function GET() {
  try {
    await connectDB();
    let state = await SystemState.findOne({ key: "global_system_state" }).lean();

    if (!state) {
      state = await SystemState.create(DEFAULT_STATE);
    }

    return NextResponse.json({
      success: true,
      state,
    });
  } catch (error: any) {
    console.error("Error GET /api/admin/emergency:", error);
    return NextResponse.json(
      { success: false, message: "Error al consultar estado de emergencia.", error: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const session = await auth();
    const user = session?.user as any;

    if (!user || user.role !== "founder") {
      return NextResponse.json(
        { success: false, message: "Acceso denegado: Se requieren privilegios de Founder." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { emergencyPaused, pauseReason } = body;

    const updatedData = {
      key: "global_system_state",
      emergencyPaused: Boolean(emergencyPaused),
      pauseReason: String(pauseReason || "").trim(),
      updatedBy: user.email || user.id || "founder",
    };

    await connectDB();

    const updatedState = await SystemState.findOneAndUpdate(
      { key: "global_system_state" },
      { $set: updatedData },
      { new: true, upsert: true, runValidators: true }
    );

    return NextResponse.json({
      success: true,
      message: emergencyPaused ? "¡Sistema pausado por emergencia exitosamente!" : "¡Sistema reanudado y operando con normalidad!",
      state: updatedState,
    });
  } catch (error: any) {
    console.error("Error PUT /api/admin/emergency:", error);
    return NextResponse.json(
      { success: false, message: "Error interno al actualizar el estado de emergencia.", error: error.message },
      { status: 500 }
    );
  }
}
