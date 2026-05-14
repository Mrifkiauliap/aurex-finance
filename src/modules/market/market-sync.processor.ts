import { AppConfigService } from '@/common/config/app-config.service';
import { DRIZZLE_PROVIDER } from '@/db/drizzle.provider';
import * as schema from '@/db/schema';
import { CoingeckoProvider } from '@/providers/coingecko/coingecko.provider';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { eq } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

@Processor('market-sync')
export class MarketSyncProcessor extends WorkerHost {
  private readonly logger = new Logger(MarketSyncProcessor.name);

  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly coingecko: CoingeckoProvider,
    private readonly config: AppConfigService,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    const startTime = Date.now();
    this.logger.log(`Processing job: ${job.name} (${job.id})`);

    try {
      let recordsUpdated = 0;

      switch (job.name) {
        case 'sync-crypto-prices':
          recordsUpdated = await this.handleCryptoSync();
          break;
        case 'sync-fiat-prices':
          recordsUpdated = await this.handleFiatSync();
          break;
        default:
          this.logger.warn(`Unknown job name: ${job.name}`);
      }

      const duration = Date.now() - startTime;

      // Catat log sukses ke DB
      await this.logSync(
        job.name,
        'coingecko',
        'SUCCESS',
        duration,
        recordsUpdated,
      );

      return { success: true, recordsUpdated, duration };
    } catch (error) {
      const duration = Date.now() - startTime;

      // Catat log gagal ke DB
      await this.logSync(
        job.name,
        'coingecko',
        'FAILED',
        duration,
        0,
        error.message,
      );

      this.logger.error(
        `Failed to process job ${job.name}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Helper untuk mencatat log sinkronisasi dan update status provider
   */
  private async logSync(
    jobName: string,
    provider: string,
    status: 'SUCCESS' | 'FAILED',
    duration: number,
    recordsUpdated: number,
    errorMessage?: string,
  ) {
    try {
      // 1. Insert ke sync_logs
      await this.db.insert(schema.syncLogs).values({
        jobName,
        provider,
        status,
        durationMs: duration,
        recordsUpdated,
        errorMessage,
      });

      // 2. Update last_sync_at di provider_configs (Upsert jika belum ada)
      if (status === 'SUCCESS') {
        await this.db
          .insert(schema.providerConfigs)
          .values({
            name: provider,
            lastSyncAt: new Date(),
            isActive: 1,
          })
          .onConflictDoUpdate({
            target: schema.providerConfigs.name,
            set: { lastSyncAt: new Date() },
          });
      }
    } catch (e) {
      this.logger.error(`Failed to write sync log: ${e.message}`);
    }
  }

  private async handleCryptoSync(): Promise<number> {
    // 1. Ambil semua asset CRYPTO yang aktif dari database
    const activeAssets = await this.db.query.assets.findMany({
      where: eq(schema.assets.type, 'CRYPTO'),
    });

    if (activeAssets.length === 0) {
      this.logger.debug('No active crypto assets found in DB.');
      return 0;
    }

    const providerIds = activeAssets
      .map((a) => a.providerId)
      .filter(Boolean) as string[];

    const vsCurrencies = this.config.cryptoVsCurrencies;
    const prices = await this.coingecko.getPrices(providerIds, vsCurrencies);

    if (this.config.isDevMode) {
      this.logger.debug(`Raw prices from Coingecko: ${JSON.stringify(prices)}`);
    }

    // 3. Simpan ke database (Snapshots & Current Data)
    const now = new Date();

    for (const asset of activeAssets) {
      const data = prices[asset.providerId!];
      if (!data) {
        if (this.config.isDevMode) {
          this.logger.debug(
            `No data for asset ${asset.symbol} (ID: ${asset.providerId})`,
          );
        }
        continue;
      }

      // Untuk setiap mata uang yang diminta (usd, idr, eur), simpan baris terpisah
      for (const cur of vsCurrencies) {
        const price = data[cur]?.toString();
        if (!price) continue;

        const marketCap = data[`${cur}_market_cap`]?.toString() || '0';
        const vol24h = data[`${cur}_24h_vol`]?.toString() || '0';
        const change24h = data[`${cur}_24h_change`]?.toString() || '0';

        if (this.config.isDevMode) {
          this.logger.debug(
            `Syncing ${asset.symbol}/${cur.toUpperCase()}: Price ${price}`,
          );
        }

        // A. Insert ke Snapshots 1m (Multi-Row)
        await this.db.insert(schema.assetSnapshots1m).values({
          assetId: asset.id,
          assetType: 'CRYPTO',
          currency: cur.toUpperCase(),
          price: price,
          volume24h: vol24h,
          fetchedAt: now,
        });

        // B. Update/Upsert Current Data (Multi-Row Hot Storage)
        await this.db
          .insert(schema.assetCurrentData)
          .values({
            assetId: asset.id,
            currency: cur.toUpperCase(),
            price: price,
            marketCap: marketCap,
            priceChange24h: change24h,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: [
              schema.assetCurrentData.assetId,
              schema.assetCurrentData.currency,
            ],
            set: {
              price: price,
              marketCap: marketCap,
              priceChange24h: change24h,
              updatedAt: now,
            },
          });
      }
    }

    this.logger.log(
      `Successfully synced ${activeAssets.length} crypto assets.`,
    );

    return activeAssets.length;
  }

  private async handleFiatSync(): Promise<number> {
    // Logic untuk Fiat (misal pakai ExchangeRate API)
    this.logger.debug('Fiat sync logic to be implemented...');
    return 0;
  }
}
