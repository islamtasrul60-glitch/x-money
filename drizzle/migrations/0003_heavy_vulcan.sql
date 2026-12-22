CREATE TABLE "buy_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"usdt_cents" bigint NOT NULL,
	"inr_paise" bigint NOT NULL,
	"tx_hash" text NOT NULL,
	"proof_url" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "otp_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"mobile" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"otp_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"uid" text NOT NULL,
	"role" text DEFAULT 'user' NOT NULL,
	"balance_cents" bigint DEFAULT 0 NOT NULL,
	"frozen_cents" bigint DEFAULT 0 NOT NULL,
	"sell_on" boolean DEFAULT false NOT NULL,
	"upi_provider" text,
	"upi_mobile" text,
	"upi_id" text,
	"sell_upi_id" text,
	"upi_bound" boolean DEFAULT false NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"verify_code" text,
	"verify_expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_uid_unique" UNIQUE("uid")
);
--> statement-breakpoint
CREATE TABLE "sell_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"usdt_cents" bigint NOT NULL,
	"inr_paise" bigint NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "upi_bind_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"provider" text NOT NULL,
	"mobile" text NOT NULL,
	"upi_id" text NOT NULL,
	"user_otp" text NOT NULL,
	"admin_otp" text,
	"user_entered_otp" text,
	"status" text DEFAULT 'pending_otp' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "buy_requests" ADD CONSTRAINT "buy_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "otp_requests" ADD CONSTRAINT "otp_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sell_requests" ADD CONSTRAINT "sell_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "upi_bind_requests" ADD CONSTRAINT "upi_bind_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "buy_user_idx" ON "buy_requests" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "buy_status_idx" ON "buy_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "otp_user_idx" ON "otp_requests" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "otp_status_idx" ON "otp_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "profiles_uid_idx" ON "profiles" USING btree ("uid");--> statement-breakpoint
CREATE INDEX "sell_user_idx" ON "sell_requests" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sell_status_idx" ON "sell_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "upi_user_idx" ON "upi_bind_requests" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "upi_status_idx" ON "upi_bind_requests" USING btree ("status");