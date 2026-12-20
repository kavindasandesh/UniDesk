import type { NextAuthConfig } from "next-auth";

declare module "next-auth" {
  interface User {
    universityId?: string;
    role?: "student" | "lecturer" | "mentor" | "admin" | "super_admin";
    tokenVersion?: number;
  }

  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      universityId?: string;
      role?: "student" | "lecturer" | "mentor" | "admin" | "super_admin";
    };
  }
}

export const authConfig = {
  // In production, omit unconditional trustHost so Auth.js validates against AUTH_URL.
  trustHost: process.env.NODE_ENV !== "production" ? true : undefined,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.universityId = user.universityId;
        token.role = user.role;
        token.tokenVersion = user.tokenVersion ?? 0;
        token.invalidated = false;
      }
      return token;
    },
    session({ session, token }) {
      if (token.invalidated || !token.sub) {
        return {
          ...session,
          user: {
            id: "",
            name: null,
            email: null,
            universityId: undefined,
            role: "student",
          },
        };
      }
      if (session.user) {
        session.user.id = typeof token.sub === "string" ? token.sub : "";
        session.user.universityId =
          typeof token.universityId === "string"
            ? token.universityId
            : undefined;
        session.user.role =
          token.role === "admin" ||
          token.role === "super_admin" ||
          token.role === "lecturer" ||
          token.role === "mentor" ||
          token.role === "student"
            ? token.role
            : "student";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
