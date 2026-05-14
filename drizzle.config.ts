import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

// Support DATABASE_URL langsung, atau rakit dari POSTGRES_* variables
const databaseUrl =
  process.env.DATABASE_URL ||
  `postgresql://${process.env.POSTGRES_USER ?? 'postgres'}:${
    process.env.POSTGRES_PASSWORD ?? 'secret'
  }@${process.env.POSTGRES_HOST ?? 'db'}:${
    process.env.POSTGRES_PORT ?? '5432'
  }/${process.env.POSTGRES_DB ?? 'aurex_db'}`;

export default defineConfig({
  // Point schema to the index file that exports all schemas
  schema: './src/db/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: databaseUrl,
  },
  verbose: true,
  strict: true,
});
