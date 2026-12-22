// ── AGENT-OWNED: business data-access for X MONEY ──
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "./_core/db";
import {
  buyRequests,
  otpRequests,
  profiles,
  sellRequests,
  settings,
  upiBindRequests,
  users,
} from "../drizzle/schema";

export const ADMIN_EMAIL = "alommashud546@gmail.com";
export const RATE = 109; // INR per USDT
export const MIN_BUY_USDT = 50;
export const UPI_PROVIDERS = [
  "PhonePe",
  "Navi",
  "Mobikwik",
  "Paytm Business",
  "BharatPay Business",
] as const;

type Row = Record<string, unknown>;

function rowsOf(res: unknown): Row[] {
  return ((res as { rows?: Row[] }).rows ?? []) as Row[];
}

function newUid(): string {
  const n = Math.floor(10000000 + Math.random() * 89999999);
  return `KK${n}`;
}

export async function getProfile(userId: string) {
  const [row] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return row ?? null;
}

/** Create the profile row for a user if it is missing (idempotent). */
export async function ensureProfile(userId: string, _email: string) {
  const existing = await getProfile(userId);
  if (existing) return existing;
  for (let i = 0; i < 5; i++) {
    const uid = newUid();
    const inserted = await db
      .insert(profiles)
      .values({ userId, uid })
      .onConflictDoNothing()
      .returning();
    if (inserted.length) return inserted[0];
    const again = await getProfile(userId);
    if (again) return again;
  }
  throw new Error("could not allocate a user id");
}

/** The configured admin email gets the admin role server-side, always. */
export async function ensureAdmin(userId: string, email: string) {
  if (email.toLowerCase() !== ADMIN_EMAIL) return;
  await db.update(users).set({ role: "admin" }).where(and(eq(users.id, userId), sql`${users.role} <> 'admin'`));
  await db.update(profiles).set({ role: "admin" }).where(and(eq(profiles.userId, userId), sql`${profiles.role} <> 'admin'`));
}

export async function updateDepositAddress(depositAddress: string) {
  await db.insert(settings).values({ key: "deposit_address", value: depositAddress })
    .onConflictDoUpdate({ target: settings.key, set: { value: depositAddress } });
  return { ok: true };
}

export async function getSettings() {
  const rows = await db.select().from(settings);
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    rate: Number(map.rate ?? RATE) || RATE,
    depositAddress: map.deposit_address ?? "0xdE891A7d47c00e2a1830fFe34bB0C443381eb731",
    telegram: map.telegram ?? "kkmoneysupport",
  };
}

export async function setSellOn(userId: string, on: boolean) {
  const [row] = await db.update(profiles).set({ sellOn: on }).where(eq(profiles.userId, userId)).returning();
  return row;
}

export async function setSellUpi(userId: string, upiId: string) {
  const [row] = await db.update(profiles).set({ sellUpiId: upiId }).where(eq(profiles.userId, userId)).returning();
  return row;
}

export async function accountExists(email: string): Promise<boolean> {
  const [u] = await db.select({ id: users.id }).from(users).where(eq(users.email, email.toLowerCase())).limit(1);
  return !!u;
}

export async function markEmailVerified(userId: string) {
  await db.update(profiles).set({ emailVerified: true, verifyCode: null, verifyExpiresAt: null }).where(eq(profiles.userId, userId));
}

// ── Email verification ──
export async function setVerifyCode(userId: string, code: string) {
  const expires = new Date(Date.now() + 15 * 60 * 1000);
  await db
    .update(profiles)
    .set({ verifyCode: code, verifyExpiresAt: expires })
    .where(eq(profiles.userId, userId));
}

export async function verifyEmailByCode(email: string, code: string) {
  const [u] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
  if (!u) return { ok: false as const, reason: "not_found" as const };
  const p = await getProfile(u.id);
  if (!p) return { ok: false as const, reason: "not_found" as const };
  if (p.emailVerified) return { ok: true as const, userId: u.id };
  if (!p.verifyCode || p.verifyCode !== code) return { ok: false as const, reason: "bad_code" as const };
  if (p.verifyExpiresAt && p.verifyExpiresAt.getTime() < Date.now()) {
    return { ok: false as const, reason: "expired" as const };
  }
  await db
    .update(profiles)
    .set({ emailVerified: true, verifyCode: null, verifyExpiresAt: null })
    .where(eq(profiles.userId, u.id));
  return { ok: true as const, userId: u.id };
}

export async function isEmailVerifiedByEmail(email: string): Promise<boolean | null> {
  const [u] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
  if (!u) return null; // no such account → let login answer with its generic error
  const p = await getProfile(u.id);
  if (!p) return true;
  return p.emailVerified;
}

export async function resendVerifyCode(email: string, code: string) {
  const [u] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
  if (!u) return { ok: false as const, reason: "not_found" as const };
  const p = await getProfile(u.id);
  if (!p) return { ok: false as const, reason: "not_found" as const };
  if (p.emailVerified) return { ok: true as const, alreadyVerified: true as const };
  await setVerifyCode(u.id, code);
  return { ok: true as const, alreadyVerified: false as const };
}

// ── Buy ──
export async function createBuy(input: {
  userId: string;
  usdtCents: number;
  inrPaise: number;
  txHash: string;
  proofUrl: string | null;
}) {
  const [row] = await db.insert(buyRequests).values(input).returning();
  return row;
}

export async function listBuys(userId: string) {
  return db.select().from(buyRequests).where(eq(buyRequests.userId, userId)).orderBy(desc(buyRequests.createdAt)).limit(50);
}

export async function listAllBuys(limit = 100) {
  return db
    .select({
      id: buyRequests.id,
      userId: buyRequests.userId,
      usdtCents: buyRequests.usdtCents,
      inrPaise: buyRequests.inrPaise,
      txHash: buyRequests.txHash,
      proofUrl: buyRequests.proofUrl,
      status: buyRequests.status,
      createdAt: buyRequests.createdAt,
      email: users.email,
      uid: profiles.uid,
    })
    .from(buyRequests)
    .leftJoin(users, eq(users.id, buyRequests.userId))
    .leftJoin(profiles, eq(profiles.userId, buyRequests.userId))
    .orderBy(desc(buyRequests.createdAt))
    .limit(limit);
}

/** Approve (credit the user's INR balance) or fail a pending buy request — one atomic statement. */
export async function decideBuy(id: string, action: "success" | "fail") {
  if (action === "success") {
    const res = await db.execute(sql`
      WITH r AS (
        UPDATE buy_requests SET status = 'success', decided_at = now()
        WHERE id = ${id}::uuid AND status = 'pending'
        RETURNING user_id, inr_paise
      )
      UPDATE profiles SET balance_cents = balance_cents + r.inr_paise
      FROM r WHERE profiles.user_id = r.user_id
      RETURNING profiles.user_id
    `);
    return rowsOf(res).length > 0;
  }
  const res = await db.execute(sql`
    UPDATE buy_requests SET status = 'failed', decided_at = now()
    WHERE id = ${id}::uuid AND status = 'pending'
    RETURNING id
  `);
  return rowsOf(res).length > 0;
}

// ── Sell ──
export async function createSellByAdmin(userId: string, usdtCents: number, inrPaise: number) {
  const res = await db.execute(sql`
    WITH p AS (
      UPDATE profiles SET balance_cents = balance_cents - ${inrPaise}
      WHERE user_id = ${userId}::uuid AND balance_cents >= ${inrPaise}
      RETURNING user_id
    )
    INSERT INTO sell_requests (user_id, usdt_cents, inr_paise)
    SELECT user_id, ${usdtCents}, ${inrPaise} FROM p
    RETURNING id
  `);
  const row = rowsOf(res)[0];
  return row ? row.id : null;
}

/** success: keep the deduction. fail: refund the INR amount — one atomic statement. */
export async function decideSell(id: string, action: "success" | "fail") {
  if (action === "fail") {
    const res = await db.execute(sql`
      WITH r AS (
        UPDATE sell_requests SET status = 'failed', decided_at = now()
        WHERE id = ${id}::uuid AND status = 'pending'
        RETURNING user_id, inr_paise
      )
      UPDATE profiles SET balance_cents = balance_cents + r.inr_paise
      FROM r WHERE profiles.user_id = r.user_id
      RETURNING profiles.user_id
    `);
    return rowsOf(res).length > 0;
  }
  const res = await db.execute(sql`
    UPDATE sell_requests SET status = 'success', decided_at = now()
    WHERE id = ${id}::uuid AND status = 'pending'
    RETURNING id
  `);
  return rowsOf(res).length > 0;
}

export async function listSells(userId: string) {
  return db.select().from(sellRequests).where(eq(sellRequests.userId, userId)).orderBy(desc(sellRequests.createdAt)).limit(50);
}

export async function listAllSells(limit = 100) {
  return db
    .select({
      id: sellRequests.id,
      userId: sellRequests.userId,
      usdtCents: sellRequests.usdtCents,
      inrPaise: sellRequests.inrPaise,
      status: sellRequests.status,
      createdAt: sellRequests.createdAt,
      email: users.email,
      uid: profiles.uid,
    })
    .from(sellRequests)
    .leftJoin(users, eq(users.id, sellRequests.userId))
    .leftJoin(profiles, eq(profiles.userId, sellRequests.userId))
    .orderBy(desc(sellRequests.createdAt))
    .limit(limit);
}

// ── UPI bind + OTP relay ──
export async function requestOtp(userId: string, mobile: string) {
  const [row] = await db.insert(otpRequests).values({ userId, mobile }).returning();
  return row;
}

export async function listMyOtps(userId: string) {
  return db
    .select()
    .from(otpRequests)
    .where(and(eq(otpRequests.userId, userId), sql`${otpRequests.status} <> 'done'`))
    .orderBy(desc(otpRequests.createdAt))
    .limit(10);
}

export async function enterOtp(userId: string, id: string, otp: string) {
  const res = await db.execute(sql`
    UPDATE otp_requests SET user_entered = ${otp}, status = 'entered'
    WHERE id = ${id}::uuid AND user_id = ${userId}::uuid AND status = 'sent'
    RETURNING id
  `);
  return rowsOf(res).length > 0;
}

export async function adminSendOtp(id: string, code: string) {
  const res = await db.execute(sql`
    UPDATE otp_requests SET otp_code = ${code}, status = 'sent'
    WHERE id = ${id}::uuid AND status = 'pending'
    RETURNING id
  `);
  return rowsOf(res).length > 0;
}

export async function listAllOtps(limit = 100) {
  return db
    .select({
      id: otpRequests.id,
      userId: otpRequests.userId,
      mobile: otpRequests.mobile,
      status: otpRequests.status,
      otpCode: otpRequests.otpCode,
      userEntered: otpRequests.userEntered,
      createdAt: otpRequests.createdAt,
      email: users.email,
      uid: profiles.uid,
    })
    .from(otpRequests)
    .leftJoin(users, eq(users.id, otpRequests.userId))
    .leftJoin(profiles, eq(profiles.userId, otpRequests.userId))
    .orderBy(desc(otpRequests.createdAt))
    .limit(limit);
}

export async function submitBind(input: {
  userId: string;
  provider: string;
  mobile: string;
  upiId: string;
  userOtp: string;
}) {
  const [row] = await db.insert(upiBindRequests).values(input).returning();
  return row;
}

export async function listMyBinds(userId: string) {
  return db
    .select()
    .from(upiBindRequests)
    .where(eq(upiBindRequests.userId, userId))
    .orderBy(desc(upiBindRequests.createdAt))
    .limit(20);
}

export async function listAllBinds(limit = 100) {
  return db
    .select({
      id: upiBindRequests.id,
      userId: upiBindRequests.userId,
      provider: upiBindRequests.provider,
      mobile: upiBindRequests.mobile,
      upiId: upiBindRequests.upiId,
      userOtp: upiBindRequests.userOtp,
      adminOtp: upiBindRequests.adminOtp,
      status: upiBindRequests.status,
      createdAt: upiBindRequests.createdAt,
      email: users.email,
      uid: profiles.uid,
    })
    .from(upiBindRequests)
    .leftJoin(users, eq(users.id, upiBindRequests.userId))
    .leftJoin(profiles, eq(profiles.userId, upiBindRequests.userId))
    .orderBy(desc(upiBindRequests.createdAt))
    .limit(limit);
}

/** Admin presses success → the user's UPI is bound. */
export async function decideBind(id: string, action: "success" | "fail") {
  if (action === "fail") {
    const res = await db.execute(sql`
      UPDATE upi_bind_requests SET status = 'failed'
      WHERE id = ${id}::uuid AND status <> 'success'
      RETURNING id
    `);
    return rowsOf(res).length > 0;
  }
  const res = await db.execute(sql`
    WITH b AS (
      UPDATE upi_bind_requests SET status = 'success'
      WHERE id = ${id}::uuid AND status <> 'success'
      RETURNING user_id, provider, mobile, upi_id
    )
    UPDATE profiles SET upi_bound = true, upi_provider = b.provider, upi_mobile = b.mobile, upi_id = b.upi_id
    FROM b WHERE profiles.user_id = b.user_id
    RETURNING profiles.user_id
  `);
  return rowsOf(res).length > 0;
}

// ── Admin: users + balance freeze ──
export async function listUsersForAdmin(limit = 200) {
  return db
    .select({
      userId: profiles.userId,
      uid: profiles.uid,
      role: profiles.role,
      balanceCents: profiles.balanceCents,
      frozenCents: profiles.frozenCents,
      sellOn: profiles.sellOn,
      upiBound: profiles.upiBound,
      upiProvider: profiles.upiProvider,
      upiId: profiles.upiId,
      sellUpiId: profiles.sellUpiId,
      emailVerified: profiles.emailVerified,
      createdAt: profiles.createdAt,
      email: users.email,
      name: users.name,
    })
    .from(profiles)
    .leftJoin(users, eq(users.id, profiles.userId))
    .orderBy(desc(profiles.createdAt))
    .limit(limit);
}

export async function freezeAmount(userId: string, amount: number) {
  const res = await db.execute(sql`
    UPDATE profiles SET balance_cents = balance_cents - ${amount}, frozen_cents = frozen_cents + ${amount}
    WHERE user_id = ${userId}::uuid AND balance_cents >= ${amount}
    RETURNING user_id
  `);
  return rowsOf(res).length > 0;
}

export async function unfreezeAmount(userId: string, amount: number) {
  const res = await db.execute(sql`
    UPDATE profiles SET balance_cents = balance_cents + ${amount}, frozen_cents = frozen_cents - ${amount}
    WHERE user_id = ${userId}::uuid AND frozen_cents >= ${amount}
    RETURNING user_id
  `);
  return rowsOf(res).length > 0;
}
