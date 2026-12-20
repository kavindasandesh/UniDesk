import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { eq } from "drizzle-orm";
import { authConfig } from "@/auth.config";
import { db } from "@unidesk/db";
import { users } from "@unidesk/db/schema";
import { createDrizzleAuthRepo } from "@/lib/auth/drizzle-repo";
import { checkPostgresRateLimit } from "@/lib/auth/rate-limit";
import {
  UNVERIFIED_LOGIN_ERROR,
  authenticateWithService,
} from "@/lib/auth/service";

export class AuthCodeError extends CredentialsSignin {
  code: string;

  constructor(code: string) {
    super();
    this.code = code;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        identifier: { label: "University ID or email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const identifier =
          typeof credentials?.identifier === "string"
            ? credentials.identifier
            : "";
        const password =
          typeof credentials?.password === "string"
            ? credentials.password
            : "";

        const allowed = await checkPostgresRateLimit({
          key: `auth:id:${identifier.trim().toLowerCase()}`,
          max: 15,
          windowMs: 15 * 60_000,
        });
        if (!allowed) {
          throw new AuthCodeError("invalid");
        }

        const result = await authenticateWithService(
          { identifier, password },
          { repo: createDrizzleAuthRepo() },
        );

        if (!result.ok) {
          if (result.error === UNVERIFIED_LOGIN_ERROR) {
            throw new AuthCodeError("unverified");
          }
          throw new AuthCodeError("invalid");
        }

        return {
          id: result.user.id,
          name: result.user.fullName,
          email: result.user.email,
          universityId: result.user.universityId ?? "",
          role: result.user.role,
          tokenVersion: result.user.tokenVersion,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt(params) {
      const token = await authConfig.callbacks.jwt(params);
      if (!params.user && typeof token.sub === "string" && process.env.DATABASE_URL) {
        try {
          const [row] = await db
            .select({ tokenVersion: users.tokenVersion })
            .from(users)
            .where(eq(users.id, token.sub))
            .limit(1);
          const expectedVersion =
            typeof token.tokenVersion === "number" ? token.tokenVersion : 0;
          if (!row || row.tokenVersion !== expectedVersion) {
            token.invalidated = true;
          }
        } catch {
          // Preserve existing token if DB is temporarily unreachable
        }
      }
      return token;
    },
  },
});
