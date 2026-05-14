import {
  bigint,
  boolean,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

/**
 * Tabel API Clients
 * Karena Aurex adalah Central Service (M2M / Microservice to Microservice),
 * kita tidak butuh user/password/session. Kita butuh API Key.
 */
export const apiClients = pgTable('api_clients', {
  id: bigint('id', { mode: 'bigint' }).primaryKey().generatedAlwaysAsIdentity(),

  // Nama aplikasi yang pakai service ini (misal: "RemindMe App", "Trading Dashboard")
  appName: varchar('app_name', { length: 255 }).notNull(),

  // API Key (Public Identifier) - dikirim di header `x-api-key`
  apiKey: varchar('api_key', { length: 100 }).notNull().unique(),

  // API Secret (Hashed di DB) - dipakai untuk HMAC signature biar super secure
  apiSecretHash: text('api_secret_hash').notNull(),

  // Role / Scopes (Misal: ['rates:read', 'history:read', 'ws:connect'])
  scopes: jsonb('scopes').default([]),

  isActive: boolean('is_active').default(true).notNull(),

  // Whitelist IP (Opsional, buat extra security kalau ada app yang fix IP-nya)
  allowedIps: jsonb('allowed_ips').default([]),

  // Expired Date buat nerapin API Key Rotation
  expiresAt: timestamp('expires_at'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Tabel ini mencatat API Key mana yang ditarik/dicabut hak aksesnya (Revocation List)
// Berguna kalau kita pakai JWT (signed with API Secret) dan mau nge-banned token spesifik
export const revokedTokens = pgTable('revoked_tokens', {
  id: bigint('id', { mode: 'bigint' }).primaryKey().generatedAlwaysAsIdentity(),
  token: text('token').notNull().unique(),
  revokedAt: timestamp('revoked_at').defaultNow().notNull(),
  reason: text('reason'),
});
