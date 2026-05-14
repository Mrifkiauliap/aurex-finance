import { AppConfigService } from '@/common/config/app-config.service';
import { DRIZZLE_PROVIDER } from '@/db/drizzle.provider';
import * as schema from '@/db/schema';
import { ExchangeRateProvider } from '@/providers/exchangerate/exchangerate.provider';
import { FrankfurterProvider } from '@/providers/frankfurter/frankfurter.provider';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { eq, sql } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

@Injectable()
export class FiatSyncHandler {
  private readonly logger = new Logger(FiatSyncHandler.name);

  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly exchangeRate: ExchangeRateProvider,
    private readonly frankfurter: FrankfurterProvider,
    private readonly config: AppConfigService,
  ) {}

  /**
   * Worker Logic: Sinkronisasi Kurs Fiat (Mode Hemat: Base USD)
   */
  async handleFiatSync(job: Job): Promise<number> {
    const activeFiats = await this.db.query.assets.findMany({
      where: eq(schema.assets.type, 'FIAT'),
    });

    if (activeFiats.length === 0) {
      await job.log('No active fiat assets found in database.');
      return 0;
    }

    let rates: { [currency: string]: number } = {};
    let usedProvider = 'ExchangeRate-API';

    try {
      await job.log(`Trying to fetch rates from ExchangeRate-API...`);
      const response = await this.exchangeRate.getRates('USD');
      rates = response.rates;
    } catch (error) {
      await job.log(
        `[WARNING] ExchangeRate-API failed: ${error.message}. Switching to Frankfurter...`,
      );

      try {
        const response = await this.frankfurter.getLatestRates('USD');
        rates = response.rates;
        usedProvider = 'Frankfurter-API';
      } catch (fError) {
        await job.log(
          `[ERROR] Both providers failed. Frankfurter error: ${fError.message}`,
        );
        throw new Error('All fiat providers are down');
      }
    }

    await job.log(`Successfully fetched rates using ${usedProvider}`);

    const now = new Date();
    const snapshotsToInsert: any[] = [];
    const currentDataToUpsert: any[] = [];

    for (const asset of activeFiats) {
      const assetSymbol = asset.symbol; // misal: IDR
      const rateToUsd = rates[assetSymbol]; // 1 USD = Berapa IDR

      if (!rateToUsd) {
        await job.log(`[WARNING] No rate found for asset ${assetSymbol}`);
        continue;
      }

      // Kita simpan: 1 [Asset] = X [USD]
      // Ini adalah harga dasar (Base Price)
      const priceInUsd = (1 / rateToUsd).toString();

      snapshotsToInsert.push({
        assetId: asset.id,
        assetType: 'FIAT' as const,
        currency: 'USD',
        price: priceInUsd,
        volume24h: '0',
        fetchedAt: now,
      });

      currentDataToUpsert.push({
        assetId: asset.id,
        currency: 'USD',
        price: priceInUsd,
        marketCap: '0',
        priceChange24h: '0',
        updatedAt: now,
      });

      await job.log(`Synced ${assetSymbol}/USD: ${priceInUsd}`);
    }

    if (snapshotsToInsert.length > 0) {
      await this.db.insert(schema.assetSnapshots1m).values(snapshotsToInsert);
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
            updatedAt: sql`excluded.updated_at`,
          },
        });
    }

    await job.log(
      `Finished syncing ${activeFiats.length} fiat assets (Base USD only).`,
    );
    return activeFiats.length;
  }
}
