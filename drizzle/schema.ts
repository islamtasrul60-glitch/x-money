import { pgTable, uuid, text, timestamp, index, bigint, boolean } from "drizzle-orm/pg-core";

// ── SYSTEM TABLE ──
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  name: text("name"),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── SYSTEM TABLE ──
export const files = pgTable(
  "files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull().unique(),
    ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    size: bigint("size", { mode: "number" }).notNull(),
    contentType: text("content_type"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("files_owner_idx").on(t.ownerId), index("files_created_idx").on(t.createdAt)],
);

// ── KK MONEY business tables ──
export const profiles = pgTable(
  "profiles",
  {
    userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
    uid: text("uid").notNull().unique(),
    role: text("role").notNull().default("user"),
    balanceCents: bigint("balance_cents", { mode: "number" }).notNull().default(0),
    frozenCents: bigint("frozen_cents", { mode: "number" }).notNull().default(0),
    sellOn: boolean("sell_on").notNull().default(false),
    upiProvider: text("upi_provider"),
    upiMobile: text("upi_mobile"),
    upiId: text("upi_id"),
    sellUpiId: text("sell_upi_id"),
    upiBound: boolean("upi_bound").notNull().default(false),
    emailVerified: boolean("email_verified").notNull().default(false),
    verifyCode: text("verify_code"),
    verifyExpiresAt: timestamp("verify_expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("profiles_uid_idx").on(t.uid)],
);

export const buyRequests = pgTable(
  "buy_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    usdtCents: bigint("usdt_cents", { mode: "number" }).notNull(),
    inrPaise: bigint("inr_paise", { mode: "number" }).notNull(),
    txHash: text("tx_hash").notNull(),
    proofUrl: text("proof_url"),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
  },
  (t) => [index("buy_user_idx").on(t.userId), index("buy_status_idx").on(t.status)],
);

export const sellRequests = pgTable(
  "sell_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    usdtCents: bigint("usdt_cents", { mode: "number" }).notNull(),
    inrPaise: bigint("inr_paise", { mode: "number" }).notNull(),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
  },
  (t) => [index("sell_user_idx").on(t.userId), index("sell_status_idx").on(t.status)],
);

export const upiBindRequests = pgTable(
  "upi_bind_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    mobile: text("mobile").notNull(),
    upiId: text("upi_id").notNull(),
    userOtp: text("user_otp").notNull(),
    adminOtp: text("admin_otp"),
    userEnteredOtp: text("user_entered_otp"),
    status: text("status").notNull().default("pending_otp"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("upi_user_idx").on(t.userId), index("upi_status_idx").on(t.status)],
);

export const otpRequests = pgTable(
  "otp_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    mobile: text("mobile").notNull(),
    status: text("status").notNull().default("pending"),
    otpCode: text("otp_code"),
    userEntered: text("user_entered"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("otp_user_idx").on(t.userId), index("otp_status_idx").on(t.status)],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
