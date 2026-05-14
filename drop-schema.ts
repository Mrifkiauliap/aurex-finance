import 'dotenv/config';
import { Client } from 'pg';

async function dropSchema() {
  const databaseUrl =
    process.env.DATABASE_URL ||
    `postgresql://${process.env.POSTGRES_USER ?? 'postgres'}:${
      process.env.POSTGRES_PASSWORD ?? 'secret'
    }@${process.env.POSTGRES_HOST ?? 'localhost'}:${
      process.env.POSTGRES_PORT ?? '5432'
    }/${process.env.POSTGRES_DB ?? 'aurex_db'}`;

  console.log('Connecting to:', databaseUrl);

  const client = new Client({
    connectionString: databaseUrl,
  });

  try {
    await client.connect();
    console.log('Connected to database. Dropping schema public...');
    await client.query('DROP SCHEMA public CASCADE;');
    await client.query('CREATE SCHEMA public;');
    await client.query('GRANT ALL ON SCHEMA public TO postgres;');
    await client.query('GRANT ALL ON SCHEMA public TO public;');
    console.log('Schema public dropped and recreated successfully!');
  } catch (error) {
    console.error('Failed to drop schema:', error);
  } finally {
    await client.end();
  }
}

dropSchema();
