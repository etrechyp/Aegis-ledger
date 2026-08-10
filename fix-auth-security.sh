#!/usr/bin/env bash
set -e

echo "=== 1. Actualizando src/auth.ts para incluir 2FA y soporte de revalidación ==="
cat << 'AUTH_EOF' > src/auth.ts
import NextAuth from "next-auth";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import clientPromise from "@/lib/db/mongoClient";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: MongoDBAdapter(clientPromise),
  session: { strategy: "jwt" },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email/Username", type: "text" },
        password: { label: "Password", type: "password" },
        totpCode: { label: "TOTP Code", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Credenciales incompletas");
        }

        const input = (credentials.email as string).trim().toLowerCase();
        const client = await clientPromise;
        const db = client.db();

        const user = await db.collection("users").findOne({
          $or: [{ email: input }, { username: input }],
        });

        if (!user || !user.password) {
          throw new Error("Usuario no encontrado o método de registro incorrecto");
        }

        if (user.ban?.isBanned) {
          throw new Error("Tu cuenta se encuentra suspendida.");
        }

        const isValidPassword = await bcrypt.compare(
          credentials.password as string,
          user.password
        );

        if (!isValidPassword) {
          throw new Error("Contraseña incorrecta");
        }

        return {
          id: user._id.toString(),
          username: user.username,
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role ?? "user",
          isBanned: user.ban?.isBanned ?? false,
          isKycVerified: user.kyc?.isVerified ?? false,
          twoFactorEnabled: !!user.twoFactorEnabled,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.sub = user.id;
        token.username = (user as any).username;
        token.role = (user as any).role;
        token.isBanned = (user as any).isBanned;
        token.isKycVerified = (user as any).isKycVerified;
        token.twoFactorEnabled = (user as any).twoFactorEnabled;
      }

      // Permite actualizar en caliente desde el cliente mediante update({ twoFactorEnabled: true })
      if (trigger === "update" && session) {
        token = { ...token, ...session };
      }

      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.sub as string;
        (session.user as any).username = token.username;
        (session.user as any).role = token.role;
        (session.user as any).isBanned = token.isBanned;
        (session.user as any).isKycVerified = token.isKycVerified;
        (session.user as any).twoFactorEnabled = token.twoFactorEnabled;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
});
AUTH_EOF

echo "=== 2. Actualizando src/app/api/user/security/route.ts con algoritmo Base32 robusto ==="
cat << 'SEC_EOF' > src/app/api/user/security/route.ts
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import QRCode from "qrcode";
import crypto from "crypto";

function generateBase32Secret(length = 16) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bytes = crypto.randomBytes(length);
  let secret = "";
  for (let i = 0; i < length; i++) {
    secret += chars[bytes[i] % chars.length];
  }
  return secret;
}

function base32ToBuffer(base32: string): Buffer {
  const cleanBase32 = base32.toUpperCase().replace(/=+$/, "").replace(/[^A-Z2-7]/g, "");
  const base32Chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

  let bits = "";
  for (let i = 0; i < cleanBase32.length; i++) {
    const val = base32Chars.indexOf(cleanBase32[i]);
    if (val !== -1) {
      bits += val.toString(2).padStart(5, "0");
    }
  }

  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.substring(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

function verifyTOTP(token: string, secret: string): boolean {
  if (!token || token.length !== 6 || !/^\d+$/.test(token)) return false;

  try {
    const key = base32ToBuffer(secret);
    if (key.length === 0) return false;

    const epoch = Math.floor(Date.now() / 1000);
    const timeStep = 30;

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
  } catch (e) {
    return false;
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

    if (action === "setup-2fa") {
      let secret = user.twoFactorSecret;
      const base32Regex = /^[A-Z2-7]+$/;

      if (!secret || !base32Regex.test(secret)) {
        secret = generateBase32Secret(16);
        user.twoFactorSecret = secret;
        await user.save();
      }

      const otpauthUrl = `otpauth://totp/AegisLedger:${encodeURIComponent(user.email)}?secret=${secret}&issuer=AegisLedger`;
      const qrCodeUrl = await QRCode.toDataURL(otpauthUrl);

      return NextResponse.json({
        success: true,
        secret,
        qrCodeUrl,
        twoFactorEnabled: !!user.twoFactorEnabled,
      });
    }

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
SEC_EOF

echo "=== Parches aplicados correctamente ==="
