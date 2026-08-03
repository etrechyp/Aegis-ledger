import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import QRCode from "qrcode";
import crypto from "crypto";

// Generador Base32 Nativo compatible con Google Authenticator / Authy
function generateBase32Secret(length = 16) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bytes = crypto.randomBytes(length);
  let secret = "";
  for (let i = 0; i < length; i++) {
    secret += chars[bytes[i] % chars.length];
  }
  return secret;
}

// Verificador TOTP RFC 6238 Nativo (sin librerías externas)
function verifyTOTP(token: string, secret: string) {
  if (!token || token.length !== 6) return false;

  // Decodificar Base32 a Buffer
  const base32Chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (let i = 0; i < secret.length; i++) {
    const val = base32Chars.indexOf(secret[i].toUpperCase());
    if (val === -1) continue;
    bits += val.toString(2).padStart(5, "0");
  }

  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.substr(i, 8), 2));
  }
  const key = Buffer.from(bytes);

  // Calcular intervalo de tiempo (30s)
  const epoch = Math.floor(Date.now() / 1000);
  const timeStep = 30;

  // Probar ventana actual, anterior y posterior (-1, 0, +1) para tolerar despasamientos de reloj
  for (let errorWindow = -1; errorWindow <= 1; errorWindow++) {
    const counter = Math.floor(epoch / timeStep) + errorWindow;
    const buf = Buffer.alloc(8);
    buf.writeBigInt64BE(BigInt(counter), 0);

    const hmac = crypto.createHmac("sha1", key).update(buf).digest();
    const offset = hmac[hmac.length - 1] & 0xf;
    const code =
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);

    const generatedToken = (code % 1000000).toString().padStart(6, "0");
    if (generatedToken === token) return true;
  }

  return false;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, userId, currentPassword, newPassword, token } = body;

    if (!userId) {
      return NextResponse.json({ success: false, error: "userId requerido" }, { status: 400 });
    }

    await dbConnect();
    const user = await User.findById(userId);

    if (!user) {
      return NextResponse.json({ success: false, error: "Usuario no encontrado" }, { status: 404 });
    }

    // ACCIÓN 1: CAMBIO DE CONTRASEÑA
    if (action === "change-password") {
      if (!currentPassword || !newPassword) {
        return NextResponse.json(
          { success: false, error: "Todos los campos de contraseña son requeridos" },
          { status: 400 }
        );
      }

      if (newPassword.length < 6) {
        return NextResponse.json(
          { success: false, error: "La nueva contraseña debe tener al menos 6 caracteres" },
          { status: 400 }
        );
      }

      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return NextResponse.json(
          { success: false, error: "La contraseña actual es incorrecta" },
          { status: 400 }
        );
      }

      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(newPassword, salt);
      await user.save();

      return NextResponse.json({
        success: true,
        message: "Contraseña actualizada exitosamente",
      });
    }

    // ACCIÓN 2: SETUP DE 2FA (QR & SECRET BASE32)
    if (action === "setup-2fa") {
      let secret = user.twoFactorSecret;
      const base32Regex = /^[A-Z2-7]+$/;

      if (!secret || !base32Regex.test(secret)) {
        secret = generateBase32Secret(16);
        user.twoFactorSecret = secret;
        await user.save();
      }

      const otpauthUrl = `otpauth://totp/AegisLedger:${user.email}?secret=${secret}&issuer=AegisLedger`;
      const qrCodeUrl = await QRCode.toDataURL(otpauthUrl);

      return NextResponse.json({
        success: true,
        secret,
        qrCodeUrl,
        twoFactorEnabled: !!user.twoFactorEnabled,
      });
    }

    // ACCIÓN 3: VERIFICAR Y ACTIVAR 2FA
    if (action === "verify-2fa") {
      if (!user.twoFactorSecret) {
        return NextResponse.json(
          { success: false, error: "No se ha iniciado la configuración 2FA" },
          { status: 400 }
        );
      }

      const isValid = verifyTOTP(token, user.twoFactorSecret);

      if (!isValid) {
        return NextResponse.json(
          { success: false, error: "Código 2FA incorrecto o expirado" },
          { status: 400 }
        );
      }

      user.twoFactorEnabled = true;
      await user.save();

      return NextResponse.json({
        success: true,
        twoFactorEnabled: true,
        message: "¡2FA verificado y activado con éxito!",
      });
    }

    // ACCIÓN 4: DESACTIVAR 2FA
    if (action === "disable-2fa") {
      user.twoFactorEnabled = false;
      user.twoFactorSecret = undefined;
      await user.save();

      return NextResponse.json({
        success: true,
        twoFactorEnabled: false,
        message: "2FA Desactivado",
      });
    }

    return NextResponse.json({ success: false, error: "Acción no válida" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
