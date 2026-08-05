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

// Asegurar que la variable exista antes de importar cualquier handler que requiera src/lib/db.ts
process.env.MONGODB_URI = getMongoUri();

describe("Suite de Pruebas de Endpoints de API (/api/*)", () => {
  let registerHandler: any;
  let profileHandler: any;
  let securityHandler: any;
  let balanceHandler: any;
  let User: any;
  let LedgerAccount: any;
  let toDecimal128: any;

  beforeAll(async () => {
    // Importación dinámica tras establecer process.env.MONGODB_URI
    const regMod = await import("@/app/api/auth/register/route");
    const profMod = await import("@/app/api/user/profile/route");
    const secMod = await import("@/app/api/user/security/route");
    const balMod = await import("@/app/api/wallet/balance/route");
    const userMod = await import("@/models/User");
    const ledgerMod = await import("@/models/Ledger");
    const ledgerLibMod = await import("@/lib/ledger");

    registerHandler = regMod.POST;
    profileHandler = profMod.GET;
    securityHandler = secMod.POST;
    balanceHandler = balMod.GET;
    User = userMod.default;
    LedgerAccount = ledgerMod.LedgerAccount;
    toDecimal128 = ledgerLibMod.toDecimal128;

    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI);
    }
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  beforeEach(async () => {
    if (mongoose.connection.readyState !== 0) {
      await User.deleteMany({});
      await LedgerAccount.deleteMany({});
    }
  });

  // -------------------------------------------------------------
  // 1. ENDPOINT REGISTRO (/api/auth/register)
  // -------------------------------------------------------------
  describe("POST /api/auth/register", () => {
    it("Bloquea el registro si el honeypot está activado", async () => {
      const req = new Request("http://localhost/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          username: "botuser",
          name: "Bot",
          email: "bot@test.com",
          password: "Password123!",
          honeypot: "i-am-a-bot",
        }),
      });

      const res = await registerHandler(req);
      const data = await res.json();

      expect(res.status).toBe(201);
      expect(data.message).toBe("Usuario creado exitosamente");

      const dbUser = await User.findOne({ email: "bot@test.com" });
      expect(dbUser).toBeNull();
    });

    it("Rechaza nombres de usuario reservados", async () => {
      const req = new Request("http://localhost/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          username: "admin",
          name: "Admin User",
          email: "admin@test.com",
          password: "Password123!",
        }),
      });

      const res = await registerHandler(req);
      const data = await res.json();

      expect(res.status).toBe(400);
      expect(data.errorCode).toBe("ERR_USERNAME_RESERVED");
    });

    it("Rechaza contraseñas débiles o sin complejidad requerida", async () => {
      const req = new Request("http://localhost/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          username: "validuser",
          name: "Valid Name",
          email: "user@test.com",
          password: "simplepassword",
        }),
      });

      const res = await registerHandler(req);
      const data = await res.json();

      expect(res.status).toBe(400);
      expect(data.errorCode).toBe("ERR_PASSWORD_COMPLEXITY");
    });
  });

  // -------------------------------------------------------------
  // 2. ENDPOINT PERFIL (/api/user/profile)
  // -------------------------------------------------------------
  describe("GET /api/user/profile", () => {
    it("Obtiene los datos de perfil correctamente por username", async () => {
      await User.create({
        username: "johndoe",
        name: "John Doe",
        email: "john@example.com",
        password: "hashedpassword",
        depositIndex: 0,
        depositAddress: "0x1234567890123456789012345678901234567890",
      });

      const req = new Request(`http://localhost/api/user/profile?username=johndoe`);
      const res = await profileHandler(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.user.username).toBe("johndoe");
      expect(data.user.depositAddress).toBe("0x1234567890123456789012345678901234567890");
    });
  });

  // -------------------------------------------------------------
  // 3. ENDPOINT SEGURIDAD (/api/user/security)
  // -------------------------------------------------------------
  describe("POST /api/user/security", () => {
    it("Genera la configuración 2FA (Secret y QR)", async () => {
      const user = await User.create({
        username: "secuser",
        name: "Security User",
        email: "sec@example.com",
        password: "hashedpassword",
        depositIndex: 1,
        depositAddress: "0x0000000000000000000000000000000000000000",
      });

      const req = new Request("http://localhost/api/user/security", {
        method: "POST",
        body: JSON.stringify({
          action: "setup-2fa",
          userId: user._id.toString(),
        }),
      });

      const res = await securityHandler(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.secret).toBeDefined();
      expect(data.qrCodeUrl).toContain("data:image/png;base64");
    });
  });

  // -------------------------------------------------------------
  // 4. ENDPOINT BALANCES (/api/wallet/balance)
  // -------------------------------------------------------------
  describe("GET /api/wallet/balance", () => {
    it("Retorna los balances en el formato de precisión correcto (2 decimales)", async () => {
      const userId = new mongoose.Types.ObjectId();

      await LedgerAccount.create({
        userId,
        currency: "USDT",
        accountType: "USER_BALANCE",
        balance: toDecimal128("250.50"),
      });

      const req = new Request(`http://localhost/api/wallet/balance?userId=${userId.toString()}`);
      const res = await balanceHandler(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.balances.length).toBe(1);
      expect(data.balances[0].currency).toBe("USDT");
      expect(data.balances[0].balance).toBe("250.50");
    });
  });
});
