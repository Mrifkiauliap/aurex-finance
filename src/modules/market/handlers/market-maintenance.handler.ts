import { AppConfigService } from '@/common/config/app-config.service';
import { DRIZZLE_PROVIDER } from '@/db/drizzle.provider';
import * as schema from '@/db/schema';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { sql } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

@Injectable()
export class MarketMaintenanceHandler {
  private readonly logger = new Logger(MarketMaintenanceHandler.name);

  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly config: AppConfigService,
  ) {}

  /**
   * Agregasi data dari 1 menit ke 1 jam
   */
  async handleAggregate1h(job: Job): Promise<number> {
    await job.log('Starting 1h aggregation from 1m snapshots...');

    const query = sql`
      INSERT INTO asset_snapshots_1h (asset_id, asset_type, currency, price, volume_24h, fetched_at)
      SELECT
        asset_id,
        asset_type,
        currency,
        AVG(price) as price,
        AVG(volume_24h) as volume_24h,
        date_trunc('hour', fetched_at) as fetched_at
      FROM asset_snapshots_1m
      WHERE fetched_at >= date_trunc('hour', NOW() - INTERVAL '1 hour')
        AND fetched_at < date_trunc('hour', NOW())
      GROUP BY asset_id, asset_type, currency, date_trunc('hour', fetched_at)
      RETURNING id;
    `;

    const result = await this.db.execute(query);
    const rows = result.length;

    await job.log(`Aggregated ${rows} rows into 1h snapshots.`);
    if (this.config.isDevMode) {
      this.logger.debug(
        `[Maintenance] Hourly aggregation: ${rows} rows inserted.`,
      );
    }
    return rows;
  }

  /**
   * Agregasi data dari 1 jam ke 1 hari
   */
  async handleAggregate1d(job: Job): Promise<number> {
    await job.log('Starting 1d aggregation from 1h snapshots...');

    const query = sql`
      INSERT INTO asset_snapshots_1d (asset_id, asset_type, currency, price, volume_24h, fetched_at)
      SELECT
        asset_id,
        asset_type,
        currency,
        AVG(price) as price,
        AVG(volume_24h) as volume_24h,
        date_trunc('day', fetched_at) as fetched_at
      FROM asset_snapshots_1h
      WHERE fetched_at >= date_trunc('day', NOW() - INTERVAL '1 day')
        AND fetched_at < date_trunc('day', NOW())
      GROUP BY asset_id, asset_type, currency, date_trunc('day', fetched_at)
      RETURNING id;
    `;

    const result = await this.db.execute(query);
    const rows = result.length;

    await job.log(`Aggregated ${rows} rows into 1d snapshots.`);
    if (this.config.isDevMode) {
      this.logger.debug(
        `[Maintenance] Daily aggregation: ${rows} rows inserted.`,
      );
    }
    return rows;
  }

  /**
   * Hapus data kadaluarsa (Retention Policy)
   */
  async handleCleanupOldData(job: Job): Promise<number> {
    await job.log('Starting data cleanup (Retention Policy)...');

    const res1 = await this.db.execute(
      sql`DELETE FROM asset_snapshots_1m WHERE fetched_at < NOW() - INTERVAL '7 days' RETURNING id`,
    );
    const deleted1m = res1.length;
    await job.log(`Deleted ${deleted1m} old rows from 1m snapshots.`);

    const res2 = await this.db.execute(
      sql`DELETE FROM asset_snapshots_1h WHERE fetched_at < NOW() - INTERVAL '1 year' RETURNING id`,
    );
    const deleted1h = res2.length;
    await job.log(`Deleted ${deleted1h} old rows from 1h snapshots.`);

    if (this.config.isDevMode) {
      this.logger.debug(
        `[Maintenance] Data cleanup: ${deleted1m} rows (m1), ${deleted1h} rows (1h) deleted.`,
      );
    }

    return deleted1m + deleted1h;
  }
}
