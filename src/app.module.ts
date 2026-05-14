import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

// Core & Infrastructure Modules
import { CacheModule } from '@/common/cache/cache.module';
import { AppConfigModule } from '@/common/config/app-config.module';
import { AppConfigService } from '@/common/config/app-config.service';
import { DrizzleModule } from '@/db/drizzle.module';
import { MarketModule } from '@/modules/market/market.module';
import { ProvidersModule } from '@/providers/providers.module';

// Utility Modules
import { ExpressAdapter } from '@bull-board/express';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { TerminusModule } from '@nestjs/terminus';
import { ThrottlerModule } from '@nestjs/throttler';

@Module({
  imports: [
    // 1. Config (Harus paling atas karena di-inject oleh module lain)
    AppConfigModule,

    // 2. Database & Cache
    DrizzleModule,
    CacheModule,

    // 3. External Providers
    ProvidersModule,

    // 4. Feature Modules
    MarketModule,

    // 5. Utilities
    ScheduleModule.forRoot(),
    BullBoardModule.forRoot({
      route: '/admin/queues',
      adapter: ExpressAdapter,
    }),
    BullModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => {
        const url = new URL(config.redisUrl);
        return {
          connection: {
            host: url.hostname,
            port: Number(url.port) || 6379,
            username: config.redisName || url.username || undefined,
            password: config.redisPass || url.password || undefined,
            maxRetriesPerRequest: null, // Aturan wajib dari BullMQ
          },
        };
      },
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 menit
        limit: 100, // max 100 requests per menit
      },
    ]),
    TerminusModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
