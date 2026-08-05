import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import mongoose from "mongoose";
import fs from "fs";
import path from "path";

function getMongoUri(): string {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  try {
    const envPath = path.resolve(process.cwd(), ".env.local");
    const envContent = fs.readFileSync(envPath, "utf-8");
    const match = envContent.match(/^MONGODB_URI\s*=\s*["']?([^"'\r\n]+)["']?/m);
    if (match && match[1]) return match[1].trim();
  } catch {}
  return "mongodb://127.0.0.1:27017/aegis_ledger_test";
}

process.env.MONGODB_URI = getMongoUri();

describe("Suite de Pruebas Integrales - Módulo src/lib", () => {
  let getMemberSinceText: any;
  let parseDecimal128: any;
  let toDecimal128: any;
  let getOrCreateAccount: any;
  let LedgerAccount: any;

  beforeAll(async () => {
    const timeMod = await import("@/lib/time");
    const ledgerLibMod = await import("@/lib/ledger");
    const ledgerMod = await import("@/models/Ledger");

    getMemberSinceText = timeMod.getMemberSinceText;
    parseDecimal128 = ledgerLibMod.parseDecimal128;
    toDecimal128 = ledgerLibMod.toDecimal128;
    getOrCreateAccount = ledgerLibMod.getOrCreateAccount;
    LedgerAccount = ledgerMod.LedgerAccount;

    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI!);
    }
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  // -------------------------------------------------------------
  // 1. FORMATO DE TIEMPO Y MEMBRESÍA
  // -------------------------------------------------------------
  describe("Formateador de Tiempo (getMemberSinceText)", () => {
    it("Calcula correctamente minutos transcurridos", () => {
      const now = new Date();
      const tenMinsAgo = new Date(now.getTime() - 10 * 60 * 1000);

      expect(getMemberSinceText(tenMinsAgo, "es")).toBe("Miembro hace 10 minutos");
      expect(getMemberSinceText(tenMinsAgo, "en")).toBe("Member for 10 minutes");
    });

    it("Calcula correctamente horas transcurridas", () => {
      const now = new Date();
      const threeHoursAgo = new Date(now.getTime() - 3 * 3600 * 1000);

      expect(getMemberSinceText(threeHoursAgo, "es")).toBe("Miembro hace 3 horas");
      expect(getMemberSinceText(threeHoursAgo, "en")).toBe("Member for 3 hours");
    });

    it("Calcula correctamente días transcurridos", () => {
      const now = new Date();
      const fiveDaysAgo = new Date(now.getTime() - 5 * 86400 * 1000);

      expect(getMemberSinceText(fiveDaysAgo, "es")).toBe("Miembro hace 5 días");
      expect(getMemberSinceText(fiveDaysAgo, "en")).toBe("Member for 5 days");
    });
  });

  // -------------------------------------------------------------
  // 2. VALIDACIÓN Y MANEJO DE SALDOS LEDGER
  // -------------------------------------------------------------
  describe("Verificación de Comparación de Saldo (Decimal128 vs Big.js)", () => {
    it("Demuestra que Decimal128 requiere parseDecimal128 para comparaciones numéricas", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      const acc = await getOrCreateAccount("USDT", "USER_BALANCE", userId);

      acc.balance = toDecimal128("50.00");
      await acc.save();

      const updatedAcc = await LedgerAccount.findById(acc._id);
      expect(updatedAcc).not.toBeNull();

      if (updatedAcc) {
        const requestedAmount = 100;
        const hasEnoughBalance = parseDecimal128(updatedAcc.balance).gte(requestedAmount);
        expect(hasEnoughBalance).toBe(false);

        const validAmount = 30;
        const isValidBalance = parseDecimal128(updatedAcc.balance).gte(validAmount);
        expect(isValidBalance).toBe(true);
      }
    });
  });
});
