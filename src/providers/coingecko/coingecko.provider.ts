import { AppConfigService } from '@/common/config/app-config.service';
import { BaseProvider } from '@/providers/base.provider';
import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';

export interface CoingeckoPrice {
  [coinId: string]: {
    [key: string]: number; // Handle mata uang (usd, idr) DAN field tambahan (usd_market_cap, dll)
  };
}

export interface CoingeckoExchangeRate {
  [coinId: string]: {
    name: string;
    unit: string;
    value: number;
    type: string;
  };
}

/**
 * Provider untuk Coingecko API.
 * Bertanggung jawab mengambil harga cryptocurrency dan exchange rates.
 */
@Injectable()
export class CoingeckoProvider extends BaseProvider {
  private readonly logger = new Logger(CoingeckoProvider.name);
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(
    httpService: HttpService,
    private readonly config: AppConfigService,
  ) {
    super(httpService);
    this.apiKey = this.config.coingeckoApiKey;
    // Jika ada API Key, gunakan endpoint Pro, jika tidak gunakan Public
    this.baseUrl = 'https://api.coingecko.com/api/v3';
  }

  /**
   * Helper untuk menambahkan header API Key jika ada
   */
  private getHeaders() {
    return this.apiKey ? { 'x-cg-demo-api-key': this.apiKey } : {};
  }

  get name(): string {
    return 'Coingecko';
  }

  /**
   * Ambil harga beberapa coin sekaligus terhadap satu atau lebih fiat currency.
   */
  async getPrices(
    coinIds: string[],
    vsCurrencies: string[],
  ): Promise<CoingeckoPrice> {
    const url = `${this.baseUrl}/simple/price`;
    this.logger.debug(`Fetching prices for: ${coinIds.join(', ')}`);

    return this.get<CoingeckoPrice>(url, {
      params: {
        ids: coinIds.join(','),
        vs_currencies: vsCurrencies.join(','),
        include_market_cap: true,
        include_24hr_vol: true,
        include_24hr_change: true,
        precision: 8,
      },
      headers: this.getHeaders(),
    });
  }

  /**
   * Ambil semua exchange rates relatif terhadap BTC dari Coingecko.
   */
  async getExchangeRates(): Promise<CoingeckoExchangeRate> {
    const url = `${this.baseUrl}/exchange_rates`;
    const response = await this.get<{ rates: CoingeckoExchangeRate }>(url, {
      headers: this.getHeaders(),
    });
    return response.rates;
  }
}
