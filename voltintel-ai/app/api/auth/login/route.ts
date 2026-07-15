import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { verifyPassword } from "@/lib/auth/hashing";
import { buildSessionForUser } from "@/lib/auth/session";
import { SESSION_COOKIE } from "@/lib/auth/jwt";

export const runtime = "nodejs";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "INVALID_LOGIN", message: "Enter a valid email and password." } }, { status: 400 });
  }

  const user = await prisma.user.findFirst({
    where: { email: parsed.data.email, deletedAt: null, isActive: true }
  });
  if (!user || !(await verifyPassword(user.passwordHash, parsed.data.password))) {
    return NextResponse.json({ error: { code: "INVALID_LOGIN", message: "Email or password is incorrect." } }, { status: 401 });
  }

  const session = await buildSessionForUser(user.id);
  if (!session) {
    return NextResponse.json({ error: { code: "INVALID_LOGIN", message: "User is not active." } }, { status: 401 });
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
