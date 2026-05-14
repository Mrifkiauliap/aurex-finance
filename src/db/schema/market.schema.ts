import {
  bigint,
  index,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

/**
 * Enumeration untuk tipe aset.
 * Digunakan sebagai Partition Key untuk tabel snapshots.
 */
export const assetTypeEnum = pgEnum('asset_type', [
  'FIAT',
  'CRYPTO',
  'METAL',
  'STOCK',
  'COMMODITY',
]);

/**
 * Tabel Master Assets
 * Menyimpan informasi dasar semua jenis aset (BTC, USD, Gold, dll).
 */
export const assets = pgTable(
  'assets',
  {
    id: bigint('id', { mode: 'bigint' })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    type: assetTypeEnum('type').notNull(),
    symbol: varchar('symbol', { length: 50 }).notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    provider: varchar('provider', { length: 100 }).notNull(),
    providerId: varchar('provider_id', { length: 255 }), // ID di sisi provider (misal: 'bitcoin' di Coingecko)
    isActive: varchar('is_active', { length: 1 }).default('1'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_assets_symbol_type').on(table.symbol, table.type)],
);

/**
 * Tabel snapshots dasar untuk inherit partitioning.
 * Kita buat 3 level granularity: 1 menit, 1 jam, dan 1 hari.
 * Menambahkan kolom 'currency' untuk mendukung Multi-Row (USD, IDR, EUR, dll).
 */

export const assetSnapshots1m = pgTable(
  'asset_snapshots_1m',
  {
    id: bigint('id', { mode: 'bigint' }).generatedAlwaysAsIdentity().notNull(),
    assetId: bigint('asset_id', { mode: 'bigint' })
      .notNull()
      .references(() => assets.id, { onDelete: 'cascade' }),
    assetType: assetTypeEnum('asset_type').notNull(), // Partition Key
    currency: varchar('currency', { length: 10 }).notNull(), // 'USD', 'IDR', dll
    price: numeric('price', { precision: 30, scale: 8 }).notNull(),
    volume24h: numeric('volume_24h', { precision: 30, scale: 4 }),
    fetchedAt: timestamp('fetched_at').defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id, table.assetType, table.currency] }),
    index('idx_snapshots_1m_asset_fetched').on(table.assetId, table.fetchedAt),
  ],
);

export const assetSnapshots1h = pgTable(
  'asset_snapshots_1h',
  {
    id: bigint('id', { mode: 'bigint' }).generatedAlwaysAsIdentity().notNull(),
    assetId: bigint('asset_id', { mode: 'bigint' })
      .notNull()
      .references(() => assets.id, { onDelete: 'cascade' }),
    assetType: assetTypeEnum('asset_type').notNull(), // Partition Key
    currency: varchar('currency', { length: 10 }).notNull(),
    price: numeric('price', { precision: 30, scale: 8 }).notNull(),
    volume24h: numeric('volume_24h', { precision: 30, scale: 4 }),
    fetchedAt: timestamp('fetched_at').defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id, table.assetType, table.currency] }),
    index('idx_snapshots_1h_asset_fetched').on(table.assetId, table.fetchedAt),
  ],
);

export const assetSnapshots1d = pgTable(
  'asset_snapshots_1d',
  {
    id: bigint('id', { mode: 'bigint' }).generatedAlwaysAsIdentity().notNull(),
    assetId: bigint('asset_id', { mode: 'bigint' })
      .notNull()
      .references(() => assets.id, { onDelete: 'cascade' }),
    assetType: assetTypeEnum('asset_type').notNull(), // Partition Key
    currency: varchar('currency', { length: 10 }).notNull(),
    price: numeric('price', { precision: 30, scale: 8 }).notNull(),
    marketCap: numeric('market_cap', { precision: 30, scale: 4 }),
    volume24h: numeric('volume_24h', { precision: 30, scale: 4 }),
    fetchedAt: timestamp('fetched_at').defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id, table.assetType, table.currency] }),
    index('idx_snapshots_1d_asset_fetched').on(table.assetId, table.fetchedAt),
  ],
);

/**
 * Tabel data terkini (Hot Storage).
 * Menyimpan status terakhir setiap aset tanpa harus query snapshots.
 * Disimpan per mata uang juga.
 */
export const assetCurrentData = pgTable(
  'asset_current_data',
  {
    assetId: bigint('asset_id', { mode: 'bigint' })
      .notNull()
      .references(() => assets.id, { onDelete: 'cascade' }),
    currency: varchar('currency', { length: 10 }).notNull(),
    price: numeric('price', { precision: 30, scale: 8 }).notNull(),
    marketCap: numeric('market_cap', { precision: 30, scale: 4 }),
    priceChange24h: numeric('price_change_24h', { precision: 30, scale: 8 }),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.assetId, table.currency] })],
);
