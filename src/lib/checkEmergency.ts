import connectDB from "@/lib/db";
import SystemState from "@/models/SystemState";
import { NextResponse } from "next/server";

export async function checkIfSystemPaused() {
  try {
    await connectDB();
    const state = await SystemState.findOne({ key: "global_system_state" }).lean();
    if (state && state.emergencyPaused) {
      return {
        isPaused: true,
        reason: state.pauseReason || "El sistema se encuentra temporalmente pausado por mantenimiento o emergencia.",
      };
    }
  } catch (error) {
    // Si falla la BD por seguridad permitimos o silenciamos, pero por defecto no bloqueamos si hay error de red
  }
  return { isPaused: false, reason: "" };
}
