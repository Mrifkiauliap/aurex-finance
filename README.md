# Aurex Market Infrastructure

Aurex is a high-performance market data synchronization system built with NestJS, Drizzle ORM, and BullMQ. It automatically tracks, aggregates, and maintains historical price data for both Cryptocurrencies and Fiat currencies to power global financial tracking.

## Key Features

- **Multi-Asset Sync**: Automated price fetching for top Cryptocurrencies (via Coingecko) and Fiat currencies.
- **High-Availability Fallback**: Fiat sync uses ExchangeRate-API as the primary source and automatically falls back to Frankfurter-API if the primary fails.
- **Storage Optimized**: Implements a Base-USD strategy for fiat to minimize storage footprint while allowing cross-rate calculations on the fly.
- **High-Performance Database**: Uses PostgreSQL with Drizzle ORM. Sync handlers utilize bulk insert/upsert operations, increasing sync speeds by 2x-4x.
- **Automated Aggregation**: Scheduled BullMQ workers aggregate 1-minute data into hourly and daily snapshots for efficient charting.
- **Data Retention**: Old 1-minute and 1-hour snapshots are automatically cleaned up to prevent database bloat.
- **Bull Board Dashboard**: Built-in UI to monitor queues, active jobs, and failures.

## Tech Stack

- **Framework**: [NestJS](https://nestjs.com/)
- **Database**: PostgreSQL
- **ORM**: [Drizzle ORM](https://orm.drizzle.team/)
- **Queues**: [BullMQ](https://docs.bullmq.io/) & Redis
- **HTTP Client**: Axios

## Setup & Installation

### 1. Prerequisites

- Node.js (v18+)
- PostgreSQL
- Redis Server

### 2. Environment Variables

Create a .env file in the root directory based on your local setup:

```env
# Database
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=secret
POSTGRES_DB=aurex_db

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# API Keys (Optional)
COINGECKO_API_KEY=your_api_key_here
```

### 3. Install Dependencies

```bash
npm install
# or
pnpm install
```

### 4. Database Setup

Aurex includes a powerful reset script that handles schema dropping, pushing, and database seeding (Crypto & Fiat assets).

```bash
npm run db:reset
```

_Note: db:reset will drop the public schema and recreate all tables. Do not use in production._

## Schedulers (Cron Jobs)

| Task               | Schedule          | Description                                  |
| :----------------- | :---------------- | :------------------------------------------- |
| **Crypto Sync**    | Every 5 Minutes   | Fetches latest crypto prices from Coingecko  |
| **Fiat Sync**      | Every 1 Hour      | Fetches fiat exchange rates relative to USD  |
| **1h Aggregation** | Hourly (Minute 5) | Rolls up 1m data into 1h averages            |
| **1d Aggregation** | Daily (00:10)     | Rolls up 1h data into 1d averages            |
| **Data Cleanup**   | Daily (01:00)     | Removes old 1m (7 days) and 1h (1 year) data |

## Development Commands

```bash
# Start development server
npm run start:dev

# Run Drizzle Studio (Database UI)
npm run db:studio

# Push schema changes directly
npm run db:push
```

## Author

Aurex Development Team

- Muhammad Rifki Aulia Pratama

## License

Private & Confidential - All Rights Reserved.
