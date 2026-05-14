import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';

@Injectable()
export class AppConfigService {
  constructor(private readonly config: NestConfigService) {}

  get appName(): string {
    return this.config.get<string>('APP_NAME', 'Aurex Finance Services');
  }

  get appVersion(): string {
    return this.config.get<string>('APP_VERSION', 'V.1.0');
  }

  get port(): number {
    return this.config.get<number>('PORT', 3000);
  }

  get appUrl(): string {
    return this.config.get<string>('APP_URL', `http://localhost:${this.port}`);
  }

  get timezone(): string {
    return this.config.get<string>('TZ', 'Asia/Jakarta');
  }

  get databaseUrl(): string {
    const directUrl = this.config.get<string>('DATABASE_URL');
    if (directUrl) return directUrl;

    const user = this.config.get<string>('POSTGRES_USER', 'postgres');
    const pass = this.config.get<string>('POSTGRES_PASSWORD', 'secret');
    const host = this.config.get<string>('POSTGRES_HOST', 'db');
    const port = this.config.get<string>('POSTGRES_PORT', '5432');
    const db = this.config.get<string>('POSTGRES_DB', 'remindme');
    return `postgresql://${user}:${pass}@${host}:${port}/${db}`;
  }

  get tokenSecret(): string {
    return this.config.get<string>('TOKEN_SECRET', '');
  }

  get redisUrl(): string {
    return this.config.get<string>('REDIS_URL', 'redis://localhost:6379');
  }

  get redisName(): string {
    return this.config.get<string>('REDIS_NAME', '');
  }

  get redisPass(): string {
    return this.config.get<string>('REDIS_PASS', '');
  }

  get isDevMode(): boolean {
    const val = this.config.get<string>('DEBUG', 'false');
    return val === 'true';
  }

  get coingeckoApiKey(): string {
    return this.config.get<string>('COINGECKO_API_KEY', '');
  }

  get cryptoVsCurrencies(): string[] {
    const currencies = this.config.get<string>(
      'CRYPTO_VS_CURRENCIES',
      'usd,idr,eur',
    );
    return currencies.split(',').map((c) => c.trim().toLowerCase());
  }
}
