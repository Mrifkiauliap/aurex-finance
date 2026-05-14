CREATE TYPE "public"."asset_type" AS ENUM('FIAT', 'CRYPTO', 'METAL', 'STOCK', 'COMMODITY');--> statement-breakpoint
CREATE TYPE "public"."sync_status" AS ENUM('SUCCESS', 'FAILED', 'PARTIAL');--> statement-breakpoint
CREATE TABLE "api_clients" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "api_clients_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"app_name" varchar(255) NOT NULL,
	"api_key" varchar(100) NOT NULL,
	"api_secret_hash" text NOT NULL,
	"scopes" jsonb DEFAULT '[]'::jsonb,
	"is_active" boolean DEFAULT true NOT NULL,
	"allowed_ips" jsonb DEFAULT '[]'::jsonb,
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "api_clients_api_key_unique" UNIQUE("api_key")
);
--> statement-breakpoint
CREATE TABLE "revoked_tokens" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "revoked_tokens_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"token" text NOT NULL,
	"revoked_at" timestamp DEFAULT now() NOT NULL,
	"reason" text,
	CONSTRAINT "revoked_tokens_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "asset_current_data" (
	"asset_id" bigint NOT NULL,
	"currency" varchar(10) NOT NULL,
	"price" numeric(30, 8) NOT NULL,
	"market_cap" numeric(30, 4),
	"price_change_24h" numeric(30, 8),
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "asset_current_data_asset_id_currency_pk" PRIMARY KEY("asset_id","currency")
);
--> statement-breakpoint
CREATE TABLE "asset_snapshots_1d" (
	"id" bigint GENERATED ALWAYS AS IDENTITY (sequence name "asset_snapshots_1d_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"asset_id" bigint NOT NULL,
	"asset_type" "asset_type" NOT NULL,
	"currency" varchar(10) NOT NULL,
	"price" numeric(30, 8) NOT NULL,
	"market_cap" numeric(30, 4),
	"volume_24h" numeric(30, 4),
	"fetched_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "asset_snapshots_1d_id_asset_type_currency_pk" PRIMARY KEY("id","asset_type","currency")
) PARTITION BY LIST ("asset_type");
--> statement-breakpoint
CREATE TABLE "asset_snapshots_1h" (
	"id" bigint GENERATED ALWAYS AS IDENTITY (sequence name "asset_snapshots_1h_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"asset_id" bigint NOT NULL,
	"asset_type" "asset_type" NOT NULL,
	"currency" varchar(10) NOT NULL,
	"price" numeric(30, 8) NOT NULL,
	"volume_24h" numeric(30, 4),
	"fetched_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "asset_snapshots_1h_id_asset_type_currency_pk" PRIMARY KEY("id","asset_type","currency")
) PARTITION BY LIST ("asset_type");
--> statement-breakpoint
CREATE TABLE "asset_snapshots_1m" (
	"id" bigint GENERATED ALWAYS AS IDENTITY (sequence name "asset_snapshots_1m_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"asset_id" bigint NOT NULL,
	"asset_type" "asset_type" NOT NULL,
	"currency" varchar(10) NOT NULL,
	"price" numeric(30, 8) NOT NULL,
	"volume_24h" numeric(30, 4),
	"fetched_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "asset_snapshots_1m_id_asset_type_currency_pk" PRIMARY KEY("id","asset_type","currency")
) PARTITION BY LIST ("asset_type");
--> statement-breakpoint
CREATE TABLE "assets" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "assets_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"type" "asset_type" NOT NULL,
	"symbol" varchar(50) NOT NULL,
	"name" varchar(255) NOT NULL,
	"provider" varchar(100) NOT NULL,
	"provider_id" varchar(255),
	"is_active" varchar(1) DEFAULT '1',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "provider_configs" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "provider_configs_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(50) NOT NULL,
	"is_active" integer DEFAULT 1 NOT NULL,
	"last_sync_at" timestamp,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "provider_configs_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "sync_logs" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sync_logs_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"job_name" varchar(100) NOT NULL,
	"provider" varchar(50) NOT NULL,
	"status" "sync_status" NOT NULL,
	"duration_ms" integer,
	"records_updated" integer,
	"error_message" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "asset_current_data" ADD CONSTRAINT "asset_current_data_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_snapshots_1d" ADD CONSTRAINT "asset_snapshots_1d_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_snapshots_1h" ADD CONSTRAINT "asset_snapshots_1h_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_snapshots_1m" ADD CONSTRAINT "asset_snapshots_1m_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_snapshots_1d_asset_fetched" ON "asset_snapshots_1d" USING btree ("asset_id","fetched_at");--> statement-breakpoint
CREATE INDEX "idx_snapshots_1h_asset_fetched" ON "asset_snapshots_1h" USING btree ("asset_id","fetched_at");--> statement-breakpoint
CREATE INDEX "idx_snapshots_1m_asset_fetched" ON "asset_snapshots_1m" USING btree ("asset_id","fetched_at");--> statement-breakpoint
CREATE INDEX "idx_assets_symbol_type" ON "assets" USING btree ("symbol","type");--> statement-breakpoint

-- Create Physical Partitions
CREATE TABLE asset_snapshots_1m_fiat PARTITION OF asset_snapshots_1m FOR VALUES IN ('FIAT');--> statement-breakpoint
CREATE TABLE asset_snapshots_1m_crypto PARTITION OF asset_snapshots_1m FOR VALUES IN ('CRYPTO');--> statement-breakpoint
CREATE TABLE asset_snapshots_1m_metal PARTITION OF asset_snapshots_1m FOR VALUES IN ('METAL');--> statement-breakpoint
CREATE TABLE asset_snapshots_1m_stock PARTITION OF asset_snapshots_1m FOR VALUES IN ('STOCK');--> statement-breakpoint
CREATE TABLE asset_snapshots_1m_commodity PARTITION OF asset_snapshots_1m FOR VALUES IN ('COMMODITY');--> statement-breakpoint

CREATE TABLE asset_snapshots_1h_fiat PARTITION OF asset_snapshots_1h FOR VALUES IN ('FIAT');--> statement-breakpoint
CREATE TABLE asset_snapshots_1h_crypto PARTITION OF asset_snapshots_1h FOR VALUES IN ('CRYPTO');--> statement-breakpoint
CREATE TABLE asset_snapshots_1h_metal PARTITION OF asset_snapshots_1h FOR VALUES IN ('METAL');--> statement-breakpoint
CREATE TABLE asset_snapshots_1h_stock PARTITION OF asset_snapshots_1h FOR VALUES IN ('STOCK');--> statement-breakpoint
CREATE TABLE asset_snapshots_1h_commodity PARTITION OF asset_snapshots_1h FOR VALUES IN ('COMMODITY');--> statement-breakpoint

CREATE TABLE asset_snapshots_1d_fiat PARTITION OF asset_snapshots_1d FOR VALUES IN ('FIAT');--> statement-breakpoint
CREATE TABLE asset_snapshots_1d_crypto PARTITION OF asset_snapshots_1d FOR VALUES IN ('CRYPTO');--> statement-breakpoint
CREATE TABLE asset_snapshots_1d_metal PARTITION OF asset_snapshots_1d FOR VALUES IN ('METAL');--> statement-breakpoint
CREATE TABLE asset_snapshots_1d_stock PARTITION OF asset_snapshots_1d FOR VALUES IN ('STOCK');--> statement-breakpoint
CREATE TABLE asset_snapshots_1d_commodity PARTITION OF asset_snapshots_1d FOR VALUES IN ('COMMODITY');

/* 
  RETENTION POLICY NOTES (Run manually or via Cron):
  -- 1. Clean 1m data older than 7 days
  DELETE FROM asset_snapshots_1m WHERE fetched_at < NOW() - INTERVAL '7 days';
  
  -- 2. Clean 1h data older than 1 year
  DELETE FROM asset_snapshots_1h WHERE fetched_at < NOW() - INTERVAL '1 year';
  
  -- 3. Clean sync logs older than 30 days
  DELETE FROM sync_logs WHERE created_at < NOW() - INTERVAL '30 days';
*/