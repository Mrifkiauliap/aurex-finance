import 'dotenv/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { initialAssets } from '../data/assets.data';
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
  console.log(`Inserting ${initialAssets.length} assets...`);
  await db.insert(schema.assets).values(initialAssets).onConflictDoNothing();

  // 2. Seed an API Client for testing
  console.log('Inserting test API client...');
  await db
    .insert(schema.apiClients)
    .values({
      appName: 'Aurex Test App',
      apiKey: 'AUREX-TEST-KEY-d47c8ac99bda2da089513c84de87faf0',
      apiSecretHash:
        '5221e1ed09160a2e8fdf34b6dd11309eb87661eb8d27af39aee9623bff8a223a',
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
