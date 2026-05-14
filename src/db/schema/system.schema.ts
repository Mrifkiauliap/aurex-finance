import {
  bigint,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

export const syncStatusEnum = pgEnum('sync_status', [
  'SUCCESS',
  'FAILED',
  'PARTIAL',
]);

/**
 * Tabel Sync Logs
 * Mencatat setiap aktivitas pengambilan data dari provider eksternal.
 */
export const syncLogs = pgTable('sync_logs', {
  id: bigint('id', { mode: 'bigint' }).primaryKey().generatedAlwaysAsIdentity(),
  jobName: varchar('job_name', { length: 100 }).notNull(), // e.g., 'crypto_sync_1m'
  provider: varchar('provider', { length: 50 }).notNull(), // e.g., 'coingecko'

  status: syncStatusEnum('status').notNull(),

  durationMs: integer('duration_ms'), // Berapa lama proses fetch
  recordsUpdated: integer('records_updated'), // Jumlah aset yang berhasil diupdate

  errorMessage: text('error_message'), // Detail error kalau gagal

  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/**
 * Tabel Provider Configs (Opsional)
 * Untuk mengatur status provider secara dinamis tanpa restart app.
 */
export const providerConfigs = pgTable('provider_configs', {
  id: bigint('id', { mode: 'bigint' }).primaryKey().generatedAlwaysAsIdentity(),
  name: varchar('name', { length: 50 }).notNull().unique(),
  isActive: integer('is_active').default(1).notNull(), // 1=active, 0=inactive
  lastSyncAt: timestamp('last_sync_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
