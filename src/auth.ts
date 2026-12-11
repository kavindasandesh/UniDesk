import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "@/auth.config";
import { createDrizzleAuthRepo } from "@/lib/auth/drizzle-repo";
import {
  LOCKED_LOGIN_ERROR,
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

        const result = await authenticateWithService(
          { identifier, password },
          { repo: createDrizzleAuthRepo() },
        );

        if (!result.ok) {
          if (result.error === LOCKED_LOGIN_ERROR) {
            throw new AuthCodeError("locked");
          }
          if (result.error === UNVERIFIED_LOGIN_ERROR) {
            throw new AuthCodeError("unverified");
          }
          throw new AuthCodeError("invalid");
        }

        return {
          id: result.user.id,
          name: result.user.fullName,
          email: result.user.email,
          universityId: result.user.universityId,
          role: result.user.role,
        };
      },
    }),
  ],
});
