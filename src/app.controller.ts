import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  MemoryHealthIndicator,
} from '@nestjs/terminus';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly health: HealthCheckService,
    private readonly memory: MemoryHealthIndicator,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  @HealthCheck()
  check() {
    return this.health.check([
      // Cek apakah penggunaan memori heap melebihi 150MB
      () => this.memory.checkHeap('memory_heap', 150 * 1024 * 1024),
      // Cek apakah database terhubung dengan baik via Drizzle
      () => this.appService.checkDatabase('database'),
      // Cek apakah Redis terhubung dengan baik
      () => this.appService.checkRedis('redis'),
    ]);
  }
}
