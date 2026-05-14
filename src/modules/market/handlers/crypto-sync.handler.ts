import { AppConfigService } from '@/common/config/app-config.service';
import { DRIZZLE_PROVIDER } from '@/db/drizzle.provider';
import * as schema from '@/db/schema';
import { CoingeckoProvider } from '@/providers/coingecko/coingecko.provider';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { eq, sql } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

@Injectable()
export class CryptoSyncHandler {
  private readonly logger = new Logger(CryptoSyncHandler.name);

  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly coingecko: CoingeckoProvider,
    private readonly config: AppConfigService,
  ) {}

  /**
   * Worker Logic: Sinkronisasi Harga Crypto
   */
  async handleCryptoSync(job: Job): Promise<number> {
    const activeAssets = await this.db.query.assets.findMany({
      where: eq(schema.assets.type, 'CRYPTO'),
    });

    if (activeAssets.length === 0) {
      await job.log('No active crypto assets found in database.');
      return 0;
    }

    const providerIds = activeAssets
      .map((a) => a.providerId)
      .filter(Boolean) as string[];

    await job.log(
      `Found ${activeAssets.length} assets. Fetching from Coingecko...`,
    );
    if (this.config.isDevMode) {
      this.logger.debug(`Fetching prices for: ${providerIds.join(', ')}`);
    }

    const vsCurrencies = this.config.cryptoVsCurrencies;
    const prices = await this.coingecko.getPrices(providerIds, vsCurrencies);

    if (this.config.isDevMode) {
      this.logger.debug(`Raw prices from Coingecko: ${JSON.stringify(prices)}`);
    }

    const now = new Date();
    let processed = 0;
    const snapshotsToInsert: any[] = [];
    const currentDataToUpsert: any[] = [];

    for (const asset of activeAssets) {
      const data = prices[asset.providerId!];
      processed++;
      await job.updateProgress(
        Math.round((processed / activeAssets.length) * 100),
      );

      if (!data) {
        await job.log(`[WARNING] No data for asset ${asset.symbol}`);
        continue;
      }

      for (const cur of vsCurrencies) {
        const price = data[cur]?.toString();
        if (!price) continue;

        const marketCap = data[`${cur}_market_cap`]?.toString() || '0';
        const vol24h = data[`${cur}_24h_vol`]?.toString() || '0';
        const change24h = data[`${cur}_24h_change`]?.toString() || '0';

        // Masukkan ke antrean Bulk
        snapshotsToInsert.push({
          assetId: asset.id,
          assetType: 'CRYPTO' as const,
          currency: cur.toUpperCase(),
          price,
          volume24h: vol24h,
          fetchedAt: now,
        });

        currentDataToUpsert.push({
          assetId: asset.id,
          currency: cur.toUpperCase(),
          price,
          marketCap,
          priceChange24h: change24h,
          updatedAt: now,
        });
      }
    }

    // Eksekusi Bulk Insert (Jauh lebih cepat daripada looping)
    if (snapshotsToInsert.length > 0) {
      if (this.config.isDevMode)
        this.logger.debug(
          `Bulk inserting ${snapshotsToInsert.length} snapshots...`,
        );
      await this.db.insert(schema.assetSnapshots1m).values(snapshotsToInsert);
    }

    if (currentDataToUpsert.length > 0) {
      if (this.config.isDevMode)
        this.logger.debug(
          `Bulk upserting ${currentDataToUpsert.length} current data rows...`,
        );
      await this.db
        .insert(schema.assetCurrentData)
        .values(currentDataToUpsert)
        .onConflictDoUpdate({
          target: [
            schema.assetCurrentData.assetId,
            schema.assetCurrentData.currency,
          ],
          set: {
            price: sql`excluded.price`,
            marketCap: sql`excluded.market_cap`,
            priceChange24h: sql`excluded.price_change_24h`,
            updatedAt: sql`excluded.updated_at`,
          },
        });
    }

    await job.log(
      `Finished syncing ${activeAssets.length} assets (Bulk Success).`,
    );
    return activeAssets.length;
  }
}
