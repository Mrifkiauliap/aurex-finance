import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { CryptoSyncHandler } from './handlers/crypto-sync.handler';
import { FiatSyncHandler } from './handlers/fiat-sync.handler';
import { MarketMaintenanceHandler } from './handlers/market-maintenance.handler';
import { MarketSyncService } from './market-sync.service';

@Processor('market-sync')
export class MarketSyncProcessor extends WorkerHost {
  private readonly logger = new Logger(MarketSyncProcessor.name);

  constructor(
    private readonly syncService: MarketSyncService,
    private readonly cryptoHandler: CryptoSyncHandler,
    private readonly fiatHandler: FiatSyncHandler,
    private readonly maintenanceHandler: MarketMaintenanceHandler,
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
          recordsUpdated = await this.cryptoHandler.handleCryptoSync(job);
          break;
        case 'sync-fiat-rates':
          recordsUpdated = await this.fiatHandler.handleFiatSync(job);
          break;
        case 'aggregate-1h':
          recordsUpdated = await this.maintenanceHandler.handleAggregate1h(job);
          break;
        case 'aggregate-1d':
          recordsUpdated = await this.maintenanceHandler.handleAggregate1d(job);
          break;
        case 'cleanup-old-data':
          recordsUpdated =
            await this.maintenanceHandler.handleCleanupOldData(job);
          break;
        default:
          this.logger.warn(`Unknown job name: ${job.name}`);
      }

      const duration = Date.now() - startTime;

      // Catat log sukses ke DB
      await this.syncService.logSync(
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
      await this.syncService.logSync(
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
}
