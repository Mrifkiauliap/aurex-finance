import { BaseProvider } from '@/providers/base.provider';
import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';

export interface FrankfurterResponse {
  amount: number;
  base: string;
  date: string;
  rates: { [currency: string]: number };
}

/**
 * Provider untuk Frankfurter API v1.
 * Bertanggung jawab mengambil kurs mata uang fiat.
 */
@Injectable()
export class FrankfurterProvider extends BaseProvider {
  private readonly logger = new Logger(FrankfurterProvider.name);
  private readonly baseUrl = 'https://api.frankfurter.app/v1';

  constructor(httpService: HttpService) {
    super(httpService);
  }

  get name(): string {
    return 'Frankfurter-API';
  }

  /**
   * Ambil kurs terbaru dengan base USD
   */
  async getLatestRates(base = 'USD'): Promise<FrankfurterResponse> {
    const url = `${this.baseUrl}/latest?from=${base}`;
    this.logger.debug(`Fetching fiat rates from Frankfurter (Base: ${base})`);
    return this.get<FrankfurterResponse>(url);
  }
}
