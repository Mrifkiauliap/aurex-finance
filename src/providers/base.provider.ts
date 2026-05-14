import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { AxiosRequestConfig } from 'axios';
import { firstValueFrom } from 'rxjs';

/**
 * Base class untuk semua market data provider.
 * Semua provider (Coingecko, Binance, ExchangeRate, dll) extend class ini.
 */
@Injectable()
export abstract class BaseProvider {
  constructor(protected readonly httpService: HttpService) {}

  protected async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await firstValueFrom(this.httpService.get<T>(url, config));
    return response.data;
  }

  /** Nama provider untuk logging dan debugging */
  abstract get name(): string;
}
