import { SignJWT, jwtVerify, type JWTPayload } from "jose";

export const SESSION_COOKIE = "voltintel_session";

export type SessionClaims = JWTPayload & {
  sub: string;
  email: string;
  name: string;
  role: string;
  roleId: string;
  permissions: string[];
};

function getJwtSecret() {
  const secret = process.env.JWT_SECRET ?? "voltintel-local-development-secret-change-me";
  return new TextEncoder().encode(secret);
}

export async function signSession(claims: Omit<SessionClaims, "iat" | "exp">) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30m")
    .sign(getJwtSecret());
}

export async function verifySession(token: string): Promise<SessionClaims> {
  const { payload } = await jwtVerify(token, getJwtSecret());
  return payload as SessionClaims;
}
