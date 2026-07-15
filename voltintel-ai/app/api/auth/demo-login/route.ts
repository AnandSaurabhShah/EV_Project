import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { buildSessionForUser } from "@/lib/auth/session";
import { SESSION_COOKIE } from "@/lib/auth/jwt";

export const runtime = "nodejs";

const demoLoginSchema = z.object({
  role: z.string().min(2).optional()
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const parsed = demoLoginSchema.safeParse(body);
  const roleName = parsed.success ? parsed.data.role ?? "Fleet Manager" : "Fleet Manager";

  const user = await prisma.user.findFirst({
    where: {
      deletedAt: null,
      isActive: true,
      role: { name: roleName }
    },
    include: { role: true }
  });

  if (!user) {
    return NextResponse.json({ error: { code: "ROLE_NOT_FOUND", message: `No seeded demo user exists for ${roleName}.` } }, { status: 404 });
  }

  const session = await buildSessionForUser(user.id);
  if (!session) {
    return NextResponse.json({ error: { code: "INVALID_DEMO_USER", message: "Demo user could not be activated." } }, { status: 401 });
  }

  const response = NextResponse.json({ user: session.user });
  response.cookies.set(SESSION_COOKIE, session.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 30
  });
  return response;
}
