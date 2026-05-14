import { HttpModule } from '@nestjs/axios';
import { Global, Module } from '@nestjs/common';
import { CoingeckoProvider } from './coingecko/coingecko.provider';
import { ExchangeRateProvider } from './exchangerate/exchangerate.provider';
import { FrankfurterProvider } from './frankfurter/frankfurter.provider';

@Global()
@Module({
  imports: [
    HttpModule.register({
      timeout: 10000,
      maxRedirects: 3,
    }),
  ],
  providers: [CoingeckoProvider, ExchangeRateProvider, FrankfurterProvider],
  exports: [CoingeckoProvider, ExchangeRateProvider, FrankfurterProvider],
})
export class ProvidersModule {}
