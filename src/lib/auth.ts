import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import type { Adapter } from "next-auth/adapters";
import { compare } from "bcryptjs";
import {
  adapterCreateUser,
  adapterGetUserById,
  adapterGetUserByEmail,
  adapterUpdateUser,
  adapterDeleteUser,
} from "./db";

export const authOptions: NextAuthOptions = {
  adapter: {
    createUser: adapterCreateUser,
    getUser: adapterGetUserById,
    getUserByEmail: adapterGetUserByEmail,
    getUserById: adapterGetUserById,
    updateUser: adapterUpdateUser,
    deleteUser: adapterDeleteUser,
  } as unknown as Adapter,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const user = await adapterGetUserByEmail(String(credentials.email).toLowerCase());
        if (!user) return null;
        const ok = await compare(String(credentials.password), user.password_hash as string);
        if (!ok) return null;
        return { id: user.id as string, email: user.email as string, name: user.email as string };
      },
    }),
  ],
  callbacks: {
    async jwt(token, user) {
      if (user) (token as any).id = user.id;
      return token;
    },
    async session(session, token) {
      if (session.user) (session.user as any).id = (token as any).id;
      return session;
    },
  },
};

export { default as auth } from "next-auth";
