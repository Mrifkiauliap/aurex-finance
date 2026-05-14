import { AppConfigService } from '@/common/config/app-config.service';
import { BaseProvider } from '@/providers/base.provider';
import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';

export interface ExchangeRateResponse {
  result: string;
  base_code: string;
  conversion_rates: { [currency: string]: number };
  time_last_update_unix: number;
}

/**
 * Provider untuk ExchangeRate-API (https://exchangerate-api.com).
 * Bertanggung jawab mengambil fiat currency exchange rates.
 * Free plan mendukung USD sebagai base currency.
 */
@Injectable()
export class ExchangeRateProvider extends BaseProvider {
  private readonly logger = new Logger(ExchangeRateProvider.name);
  private readonly baseUrl = 'https://open.er-api.com/v6/latest';

  constructor(
    httpService: HttpService,
    private readonly config: AppConfigService,
  ) {
    super(httpService);
  }

  get name(): string {
    return 'ExchangeRate-API';
  }

  /**
   * Ambil semua exchange rates dengan base currency yang ditentukan.
   * @param baseCurrency - Base currency code (default: USD)
   */
  async getRates(baseCurrency = 'USD'): Promise<ExchangeRateResponse> {
    const url = `${this.baseUrl}/${baseCurrency}`;
    this.logger.debug(`Fetching fiat rates for base: ${baseCurrency}`);
    return this.get<ExchangeRateResponse>(url);
  }
}
