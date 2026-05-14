import { AppConfigService } from '@/common/config/app-config.service';
import { Provider } from '@nestjs/common';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export const DRIZZLE_PROVIDER = 'DRIZZLE_PROVIDER';

export const DrizzleProvider: Provider<NodePgDatabase<typeof schema>> = {
  provide: DRIZZLE_PROVIDER,
  inject: [AppConfigService],
  useFactory: async (configService: AppConfigService) => {
    const pool = new Pool({
      connectionString: configService.databaseUrl,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
    return drizzle(pool, {
      schema,
      logger: configService.isDevMode,
    });
  },
};
