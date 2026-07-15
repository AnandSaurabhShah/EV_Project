import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { SESSION_COOKIE, verifySession, type SessionClaims } from "./jwt";

export type HandlerContext<TParams = unknown> = {
  params: TParams;
  user: SessionClaims;
};

type NextRouteContext<TParams> = {
  params: Promise<TParams>;
};

export async function permissionsForRole(roleId: string) {
  const rolePermissions = await prisma.rolePermission.findMany({
    where: { roleId, deletedAt: null },
    include: { permission: true }
  });
  return rolePermissions.map(({ permission }) => `${permission.resource}:${permission.action}`);
}

export function hasPermission(user: Pick<SessionClaims, "permissions">, resource: string, action: string) {
  return user.permissions.includes(`${resource}:${action}`) || user.permissions.includes(`${resource}:admin`);
}

export async function getRequestUser(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    return await verifySession(token);
  } catch {
    return null;
  }
}

export function forbidden(message = "You do not have permission to perform this action.") {
  return NextResponse.json({ error: { code: "PERMISSION_DENIED", message } }, { status: 403 });
}

export function unauthorized() {
  return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in to continue." } }, { status: 401 });
}

export function withPermission<TParams>(
  resource: string,
  action: string,
  handler: (request: NextRequest, context: HandlerContext<TParams>) => Promise<Response>
) {
  return async (request: NextRequest, context: NextRouteContext<TParams>) => {
    const user = await getRequestUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user, resource, action)) return forbidden();
    const params = await context.params;
    return handler(request, { params, user });
  };
}
