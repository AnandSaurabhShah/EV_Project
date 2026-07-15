import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { permissionsForRole } from "./permissions";
import { SESSION_COOKIE, signSession, verifySession, type SessionClaims } from "./jwt";

export type AppUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  roleId: string;
  permissions: string[];
};

export async function buildSessionForUser(userId: string) {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null, isActive: true },
    include: { role: true }
  });
  if (!user) return null;
  const permissions = await permissionsForRole(user.roleId);
  const claims = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role.name,
    roleId: user.roleId,
    permissions
  };
  const token = await signSession(claims);
  return { token, user: claims };
}

export async function currentSession(): Promise<SessionClaims | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    return await verifySession(token);
  } catch {
    return null;
  }
}

export async function requireSession() {
  const session = await currentSession();
  if (!session) redirect("/login");
  return session;
}
