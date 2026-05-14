import { AppConfigService } from '@/common/config/app-config.service';
import { RedisModule } from '@nestjs-modules/ioredis';
import { Global, Logger, Module } from '@nestjs/common';
import { CacheService } from './cache.service';

@Global()
@Module({
  imports: [
    RedisModule.forRootAsync({
      useFactory: (config: AppConfigService) => ({
        type: 'single',
        url: config.redisUrl,
        options: {
          password: config.redisPass || undefined,
          db: config.redisName ? parseInt(config.redisName, 10) : 0,
          // Mencegah aplikasi crash jika redis down saat startup
          retryStrategy: (times: number) => {
            return Math.min(times * 50, 2000);
          },
        },
        onClientCreated(client: any) {
          const logger = new Logger('Redis');
          client.on('error', (err: any) => {
            logger.error(`Redis connection error: ${err.message}`);
          });
          client.on('connect', () => {
            logger.log('Redis connected successfully');
          });
        },
      }),
      inject: [AppConfigService],
    }),
  ],
  providers: [CacheService],
  exports: [CacheService],
})
export class CacheModule {}
