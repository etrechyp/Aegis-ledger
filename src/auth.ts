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
