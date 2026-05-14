import { DrizzleService } from '@/db/drizzle.service';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { Injectable } from '@nestjs/common';
import {
  HealthCheckError,
  HealthIndicator,
  HealthIndicatorResult,
} from '@nestjs/terminus';
import { sql } from 'drizzle-orm';
import Redis from 'ioredis';

@Injectable()
export class AppService extends HealthIndicator {
  constructor(
    private readonly drizzle: DrizzleService,
    @InjectRedis() private readonly redis: Redis,
  ) {
    super();
  }

  /**
   * Custom health indicator untuk mengecek koneksi Drizzle ORM ke PostgreSQL.
   */
  async checkDatabase(key: string): Promise<HealthIndicatorResult> {
    try {
      // Menjalankan query sederhana 'SELECT 1' untuk memastikan koneksi aktif
      await this.drizzle.db.execute(sql`SELECT 1`);
      return this.getStatus(key, true, {
        message: 'Database connection is healthy',
      });
    } catch (e: any) {
      throw new HealthCheckError(
        'Database connection failed',
        this.getStatus(key, false, { message: e.message }),
      );
    }
  }

  /**
   * Custom health indicator untuk mengecek koneksi Redis.
   */
  async checkRedis(key: string): Promise<HealthIndicatorResult> {
    try {
      await this.redis.ping();
      return this.getStatus(key, true, {
        message: 'Redis connection is healthy',
      });
    } catch (e: any) {
      throw new HealthCheckError(
        'Redis connection failed',
        this.getStatus(key, false, { message: e.message }),
      );
    }
  }

  getHello(): string {
    return 'Welcome to Aurex API!';
  }
}
