// ── AGENT-OWNED: minimal session issuer for flows where the platform login
// call must be deferred (email verification gate). Mirrors _core/auth's cookie
// signing without editing _core: same secret, same cookie name, same claims.
// All _core imports are lazy so importing this module never requires env vars.
import type { Context } from "hono";
import { setCookie } from "hono/cookie";
import { SignJWT } from "jose";
import { eq } from "drizzle-orm";
import { users } from "../drizzle/schema";
import { sessionCookieName } from "../shared/constants";

export async function openSessionForEmail(c: Context, email: string): Promise<{ id: string; email: string; name: string | null; role: string }> {
  const { env } = await import("./_core/env");
  const { db } = await import("./_core/db");
  const { requestIsSecure, sessionCookieOptions } = await import("./_core/session-cookie");
  const COOKIE = sessionCookieName(env.appSlug);
  const secretKey = new TextEncoder().encode(env.jwtSecret);
  const [row] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
  if (!row) throw new Error("no account");
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(row.id)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secretKey);
  setCookie(c, COOKIE, token, sessionCookieOptions(env.isProd || requestIsSecure(c)));
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}
