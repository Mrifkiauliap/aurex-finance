import 'dotenv/config';
import postgres from 'postgres';

async function reset() {
  const databaseUrl =
    process.env.DATABASE_URL ||
    `postgresql://${process.env.POSTGRES_USER ?? 'postgres'}:${
      process.env.POSTGRES_PASSWORD ?? 'secret'
    }@${process.env.POSTGRES_HOST ?? 'db'}:${
      process.env.POSTGRES_PORT ?? '5432'
    }/${process.env.POSTGRES_DB ?? 'aurex_db'}`;

  const sql = postgres(databaseUrl);

  console.log('Resetting database (Dropping everything)...');

  try {
    // Cara paling brutal tapi efektif di Postgres: Drop public schema
    await sql`DROP SCHEMA public CASCADE`;
    await sql`CREATE SCHEMA public`;
    await sql`GRANT ALL ON SCHEMA public TO public`;
    await sql`COMMENT ON SCHEMA public IS 'standard public schema'`;

    console.log('Database reset successfully!');
  } catch (error) {
    console.error('Failed to reset database:', error);
    process.exit(1);
  } finally {
    await sql.end();
  }
}

reset();
