import { CoingeckoProvider } from '@/providers/coingecko/coingecko.provider';
import { ExchangeRateProvider } from '@/providers/exchangerate/exchangerate.provider';
import { HttpModule } from '@nestjs/axios';
import { Global, Module } from '@nestjs/common';

/**
 * ProvidersModule adalah Global module yang meng-export semua external data provider.
 * Import sekali di AppModule, langsung bisa dipakai di seluruh aplikasi.
 */
@Global()
@Module({
  imports: [
    HttpModule.register({
      timeout: 10000,
      maxRedirects: 3,
    }),
  ],
  providers: [CoingeckoProvider, ExchangeRateProvider],
  exports: [CoingeckoProvider, ExchangeRateProvider],
})
export class ProvidersModule {}
