import { ProvidersModule } from '@/providers/providers.module';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { CryptoSyncHandler } from './handlers/crypto-sync.handler';
import { FiatSyncHandler } from './handlers/fiat-sync.handler';
import { MarketMaintenanceHandler } from './handlers/market-maintenance.handler';
import { MarketSyncProcessor } from './market-sync.processor';
import { MarketSyncService } from './market-sync.service';

@Module({
  imports: [
    // Registrasi antrean untuk sinkronisasi market
    BullModule.registerQueue({
      name: 'market-sync',
    }),
    BullBoardModule.forFeature({
      name: 'market-sync',
      adapter: BullMQAdapter,
    }),
    // Kita butuh HTTP Client dari ProvidersModule (Coingecko, dsb)
    ProvidersModule,
  ],
  providers: [
    MarketSyncService,
    MarketSyncProcessor,
    CryptoSyncHandler,
    FiatSyncHandler,
    MarketMaintenanceHandler,
  ],
  exports: [MarketSyncService],
})
export class MarketModule {}
