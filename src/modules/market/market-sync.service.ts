import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class MarketSyncService {
  private readonly logger = new Logger(MarketSyncService.name);

  constructor(
    @InjectQueue('market-sync') private readonly marketQueue: Queue,
  ) {}

  /**
   * Setiap 1 menit sekali, tambahkan job untuk sinkronisasi harga Crypto.
   * Pakai BullMQ supaya kalau satu menit ini gagal, bisa di-retry otomatis tanpa ganggu scheduler.
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async handleCryptoSync() {
    this.logger.log('Scheduling Crypto Sync Job...');
    
    await this.marketQueue.add(
      'sync-crypto-prices',
      { type: 'CRYPTO' },
      {
        attempts: 3, // Coba 3 kali kalau gagal
        backoff: {
          type: 'exponential',
          delay: 5000, // Jeda 5 detik tiap retry
        },
        removeOnComplete: true, // Hapus job kalau sukses biar Redis nggak penuh
      },
    );
  }

  /**
   * Contoh sinkronisasi Fiat (Forex) - mungkin lebih jarang, misal tiap 1 jam.
   */
  @Cron(CronExpression.EVERY_HOUR)
  async handleFiatSync() {
    this.logger.log('Scheduling Fiat Sync Job...');
    await this.marketQueue.add('sync-fiat-prices', { type: 'FIAT' });
  }
}
