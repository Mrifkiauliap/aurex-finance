import 'dotenv/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../schema';

async function seed() {
  const databaseUrl =
    process.env.DATABASE_URL ||
    `postgresql://${process.env.POSTGRES_USER ?? 'postgres'}:${
      process.env.POSTGRES_PASSWORD ?? 'secret'
    }@${process.env.POSTGRES_HOST ?? 'db'}:${
      process.env.POSTGRES_PORT ?? '5432'
    }/${process.env.POSTGRES_DB ?? 'aurex_db'}`;
  const queryClient = postgres(databaseUrl);
  const db = drizzle(queryClient, { schema });

  console.log('Seeding database...');

  // 1. Seed Assets
  console.log('Inserting assets...');
  await db
    .insert(schema.assets)
    .values([
      {
        type: 'CRYPTO',
        symbol: 'BTC',
        name: 'Bitcoin',
        provider: 'coingecko',
        providerId: 'bitcoin',
      },
      {
        type: 'CRYPTO',
        symbol: 'ETH',
        name: 'Ethereum',
        provider: 'coingecko',
        providerId: 'ethereum',
      },
      {
        type: 'FIAT',
        symbol: 'USD',
        name: 'US Dollar',
        provider: 'exchangerate',
        providerId: 'USD',
      },
      {
        type: 'FIAT',
        symbol: 'IDR',
        name: 'Indonesian Rupiah',
        provider: 'exchangerate',
        providerId: 'IDR',
      },
    ])
    .onConflictDoNothing();

  // 2. Seed an API Client for testing
  console.log('Inserting test API client...');
  await db
    .insert(schema.apiClients)
    .values({
      appName: 'Aurex Test App',
      apiKey: 'AUREX-TEST-KEY-123',
      apiSecretHash: 'REPLACE_WITH_ACTUAL_HASH_LATER',
      scopes: ['rates:read', 'history:read', 'ws:connect'],
    })
    .onConflictDoNothing();

  console.log('Seed completed successfully!');
  await queryClient.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
