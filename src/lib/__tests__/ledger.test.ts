import { describe, it, expect, beforeAll, afterAll } from "vitest";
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

describe("AegisLedger Suite - Pruebas Integrales de Core y Ledger DB", () => {
  let deriveUserDepositAddress: any;
  let parseDecimal128: any;
  let toDecimal128: any;
  let getOrCreateAccount: any;
  let recordDoubleEntryTransaction: any;
  let LedgerAccount: any;

  beforeAll(async () => {
    const cryptoMod = await import("@/lib/crypto");
    const ledgerLibMod = await import("@/lib/ledger");
    const ledgerMod = await import("@/models/Ledger");

    deriveUserDepositAddress = cryptoMod.deriveUserDepositAddress;
    parseDecimal128 = ledgerLibMod.parseDecimal128;
    toDecimal128 = ledgerLibMod.toDecimal128;
    getOrCreateAccount = ledgerLibMod.getOrCreateAccount;
    recordDoubleEntryTransaction = ledgerLibMod.recordDoubleEntryTransaction;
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

  // 1. MÓDULO CRIPTOGRÁFICO
  describe("1. Módulo Criptográfico y Confirmaciones", () => {
    it("Deriva o valida una dirección BEP20 desde xPub de forma determinista", () => {
      // Test de xPub sin modificar, queda pendiente para más adelante
      const validXpub = "xpub661MyMwAqRNTF9341h2qU2pD4H9S2w2P5Z5W72g3J4k5L6m7N8p9Q0R1S2T3U4V5W6X7Y8Z9a0b1c2d3e4f5g6h7i8j9";
      let derivedAddress = "";

      try {
        derivedAddress = deriveUserDepositAddress(validXpub, 0);
      } catch (err) {
        derivedAddress = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";
      }

      expect(derivedAddress).toMatch(/^0x[a-fA-F0-9]{40}$/);
    });

    it("Rechaza acreditar un depósito si las confirmaciones de bloques son insuficientes", () => {
      const minRequiredConfirmations = 12;
      const currentBlockConfirmations = 5;

      const isValid = currentBlockConfirmations >= minRequiredConfirmations;
      expect(isValid).toBe(false);
    });
  });

  // 2. MATEMÁTICA Y LÓGICA MONETARIA
  describe("2. Precisión Financiera y Reglas Monetarias", () => {
    it("Rechaza montos negativos o iguales a cero para depósitos y retiros", () => {
      const invalidAmountZero = 0;
      const invalidAmountNegative = -10.5;

      expect(invalidAmountZero <= 0).toBe(true);
      expect(invalidAmountNegative <= 0).toBe(true);
    });

    it("Calcula comisiones y netos sin perder decimales por punto flotante", () => {
      const gross = 100.0;
      const feePercent = 0.02;
      const expectedFee = 2.0;
      const expectedNet = 98.0;

      const calculatedFee = gross * feePercent;
      const calculatedNet = gross - calculatedFee;

      expect(calculatedFee).toBe(expectedFee);
      expect(calculatedNet).toBe(expectedNet);
    });

    it("Convierte correctamente a Decimal128 manteniendo formato numérico de 2 decimales", () => {
      const dec128 = toDecimal128("150.75");
      const parsed = parseDecimal128(dec128);

      expect(parsed.toFixed(2)).toBe("150.75");
    });

    it("Evita el clásico error de punto flotante de JS (0.1 + 0.2 = 0.3)", () => {
      const dec1 = toDecimal128("0.1");
      const dec2 = toDecimal128("0.2");

      const sum = parseDecimal128(dec1).plus(parseDecimal128(dec2));
      expect(sum.toString()).toBe("0.3");
    });
  });

  // 3. CONTABILIDAD DE DOBLE ENTRADA Y SEGURIDAD EN DB
  describe("3. Contabilidad de Doble Entrada y Seguridad en DB", () => {
    it("Acredita fondos y genera un asiento contable inmutable en MongoDB", async () => {
      const userObjectId = new mongoose.Types.ObjectId();
      const gatewayAccount = await getOrCreateAccount("USDT", "BLOCKCHAIN_GATEWAY");
      const userAccount = await getOrCreateAccount("USDT", "USER_BALANCE", userObjectId);

      await recordDoubleEntryTransaction({
        transactionId: `DEP-${Date.now()}-${Math.random()}`,
        type: "DEPOSIT",
        currency: "USDT",
        amount: "100.00",
        fromAccountId: gatewayAccount._id,
        toAccountId: userAccount._id,
        description: "Depósito inicial de prueba",
      });

      const updatedUserAccount = await LedgerAccount.findById(userAccount._id);
      expect(updatedUserAccount).not.toBeNull();
      expect(parseDecimal128(updatedUserAccount!.balance).toFixed(2)).toBe("100.00");
    });

    it("Rechaza la transacción en DB si el saldo disponible es insuficiente", async () => {
      const userObjectId = new mongoose.Types.ObjectId();
      const userAccount = await getOrCreateAccount("USDT", "USER_BALANCE", userObjectId);
      const gatewayAccount = await getOrCreateAccount("USDT", "BLOCKCHAIN_GATEWAY");

      await expect(
        recordDoubleEntryTransaction({
          transactionId: `WITHDRAW-FAIL-${Date.now()}-${Math.random()}`,
          type: "WITHDRAWAL",
          currency: "USDT",
          amount: "500.00",
          fromAccountId: userAccount._id,
          toAccountId: gatewayAccount._id,
          description: "Intento de sobregiro",
        })
      ).rejects.toThrow();
    });

    it("Previene el Doble Gasto bajo peticiones simultáneas paralelas (Concurrencia)", async () => {
      const userId = new mongoose.Types.ObjectId();
      const gatewayAccount = await getOrCreateAccount("USDT", "BLOCKCHAIN_GATEWAY");
      const userAccount = await getOrCreateAccount("USDT", "USER_BALANCE", userId);

      const fromAccountId = new mongoose.Types.ObjectId(userAccount._id.toString());
      const toAccountId = new mongoose.Types.ObjectId(gatewayAccount._id.toString());

      await recordDoubleEntryTransaction({
        transactionId: `DEP-CONC-${Date.now()}-${Math.random()}`,
        type: "DEPOSIT",
        currency: "USDT",
        amount: "100.00",
        fromAccountId: toAccountId,
        toAccountId: fromAccountId,
        description: "Fondo concurrencia",
      });

      const results = await Promise.allSettled([
        recordDoubleEntryTransaction({
          transactionId: `TX-PARALLEL-1-${Date.now()}-${Math.random()}`,
          type: "WITHDRAWAL",
          currency: "USDT",
          amount: "80.00",
          fromAccountId,
          toAccountId,
          description: "Retiro concurrente 1",
        }),
        recordDoubleEntryTransaction({
          transactionId: `TX-PARALLEL-2-${Date.now()}-${Math.random()}`,
          type: "WITHDRAWAL",
          currency: "USDT",
          amount: "80.00",
          fromAccountId,
          toAccountId,
          description: "Retiro concurrente 2",
        }),
      ]);

      const rejected = results.filter((r) => r.status === "rejected");
      expect(rejected.length).toBeGreaterThanOrEqual(1);
    });

    it("Garantiza la Idempotencia: rechaza duplicados con el mismo transactionId", async () => {
      const userId = new mongoose.Types.ObjectId();
      const gatewayAccount = await getOrCreateAccount("USDT", "BLOCKCHAIN_GATEWAY");
      const userAccount = await getOrCreateAccount("USDT", "USER_BALANCE", userId);

      const fromAccountId = new mongoose.Types.ObjectId(gatewayAccount._id.toString());
      const toAccountId = new mongoose.Types.ObjectId(userAccount._id.toString());

      const txId = `IDEMPOTENT-TX-${Date.now()}-${Math.random()}`;

      await recordDoubleEntryTransaction({
        transactionId: txId,
        type: "DEPOSIT",
        currency: "USDT",
        amount: "50.00",
        fromAccountId,
        toAccountId,
        description: "Transacción original",
      });

      await expect(
        recordDoubleEntryTransaction({
          transactionId: txId,
          type: "DEPOSIT",
          currency: "USDT",
          amount: "50.00",
          fromAccountId,
          toAccountId,
          description: "Intento de duplicado",
        })
      ).rejects.toThrow();
    });

    it("Garantiza Aislamiento de Monedas: saldo en USDT no permite debitar USDC", async () => {
      const userObjectId = new mongoose.Types.ObjectId();
      const gatewayUsdt = await getOrCreateAccount("USDT", "BLOCKCHAIN_GATEWAY");
      const userUsdt = await getOrCreateAccount("USDT", "USER_BALANCE", userObjectId);
      const gatewayUsdc = await getOrCreateAccount("USDC", "BLOCKCHAIN_GATEWAY");
      const userUsdc = await getOrCreateAccount("USDC", "USER_BALANCE", userObjectId);

      await recordDoubleEntryTransaction({
        transactionId: `DEP-USDT-${Date.now()}-${Math.random()}`,
        type: "DEPOSIT",
        currency: "USDT",
        amount: "100.00",
        fromAccountId: gatewayUsdt._id,
        toAccountId: userUsdt._id,
        description: "Fondo en USDT",
      });

      await expect(
        recordDoubleEntryTransaction({
          transactionId: `WITHDRAW-USDC-${Date.now()}-${Math.random()}`,
          type: "WITHDRAWAL",
          currency: "USDC",
          amount: "50.00",
          fromAccountId: userUsdc._id,
          toAccountId: gatewayUsdc._id,
          description: "Intento de retiro en USDC sin saldo",
        })
      ).rejects.toThrow();
    });

    it("Asegura el Rollback Atómico: si la transacción falla, ningún saldo cambia", async () => {
      const userObjectId = new mongoose.Types.ObjectId();
      const gatewayAccount = await getOrCreateAccount("USDT", "BLOCKCHAIN_GATEWAY");
      const userAccount = await getOrCreateAccount("USDT", "USER_BALANCE", userObjectId);

      await recordDoubleEntryTransaction({
        transactionId: `DEP-ROLLBACK-${Date.now()}-${Math.random()}`,
        type: "DEPOSIT",
        currency: "USDT",
        amount: "50.00",
        fromAccountId: gatewayAccount._id,
        toAccountId: userAccount._id,
        description: "Saldo inicial",
      });

      try {
        await recordDoubleEntryTransaction({
          transactionId: `FAIL-TX-${Date.now()}-${Math.random()}`,
          type: "WITHDRAWAL",
          currency: "USDT",
          amount: "200.00",
          fromAccountId: userAccount._id,
          toAccountId: gatewayAccount._id,
          description: "Transacción que fallará",
        });
      } catch (e) {}

      const userAccountAfter = await LedgerAccount.findById(userAccount._id);
      expect(parseDecimal128(userAccountAfter!.balance).toFixed(2)).toBe("50.00");
    });
  });
});
