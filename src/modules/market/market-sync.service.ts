import { DRIZZLE_PROVIDER } from '@/db/drizzle.provider';
import * as schema from '@/db/schema';
import { InjectQueue } from '@nestjs/bullmq';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Queue } from 'bullmq';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

@Injectable()
export class MarketSyncService {
  private readonly logger = new Logger(MarketSyncService.name);

  constructor(
    @InjectQueue('market-sync') private readonly marketQueue: Queue,
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: PostgresJsDatabase<typeof schema>,
  ) {}

  /**
   * Helper untuk mencatat log sinkronisasi
   */
  async logSync(
    jobName: string,
    provider: string,
    status: 'SUCCESS' | 'FAILED',
    duration: number,
    recordsUpdated: number,
    errorMessage?: string,
  ) {
    try {
      await this.db.insert(schema.syncLogs).values({
        jobName,
        provider,
        status,
        durationMs: duration,
        recordsUpdated,
        errorMessage,
      });

      if (status === 'SUCCESS') {
        await this.db
          .insert(schema.providerConfigs)
          .values({ name: provider, lastSyncAt: new Date(), isActive: 1 })
          .onConflictDoUpdate({
            target: schema.providerConfigs.name,
            set: { lastSyncAt: new Date() },
          });
      }
    } catch (e) {
      this.logger.error(`Failed to write sync log: ${e.message}`);
    }
  }

  // =========================================================================
  // SCHEDULERS (Cron Jobs)
  // =========================================================================

  /**
   * Sync Harga Crypto: Setiap kelipatan 5 menit (0, 5, 10, dst)
   */
  @Cron('*/5 * * * *')
  async scheduleCryptoSync() {
    await this.marketQueue.add(
      'sync-crypto-prices',
      { type: 'CRYPTO' },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: { age: 3600, count: 100 },
        removeOnFail: { age: 24 * 3600, count: 500 },
      },
    );
  }

  /**
   * Sync Kurs Fiat: Setiap jam sekali (00:00, 01:00, dst)
   */
  @Cron('0 * * * *')
  async scheduleFiatSync() {
    await this.marketQueue.add(
      'sync-fiat-rates',
      { type: 'FIAT' },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: { age: 24 * 3600, count: 50 },
        removeOnFail: { age: 24 * 3600, count: 500 },
      },
    );
  }

  /**
   * Agregasi 1 Jam: Setiap jam pada menit ke-5 (misal 01:05, 02:05)
   */
  @Cron('5 * * * *')
  async scheduleHourlyAggregation() {
    await this.marketQueue.add(
      'aggregate-1h',
      {},
      {
        removeOnComplete: { age: 24 * 3600, count: 50 },
      },
    );
  }

  /**
   * Agregasi 1 Hari: Setiap hari pada jam 00:10 pagi
   */
  @Cron('10 0 * * *')
  async scheduleDailyAggregation() {
    await this.marketQueue.add(
      'aggregate-1d',
      {},
      {
        removeOnComplete: { age: 7 * 24 * 3600, count: 30 },
      },
    );
  }

  /**
   * Cleanup Data: Setiap hari pada jam 01:00 subuh
   */
  @Cron('0 1 * * *')
  async scheduleDataCleanup() {
    await this.marketQueue.add(
      'cleanup-old-data',
      {},
      {
        removeOnComplete: { age: 7 * 24 * 3600, count: 30 },
      },
    );
  }
}
