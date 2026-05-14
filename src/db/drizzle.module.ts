import { Global, Module } from '@nestjs/common';
import { DRIZZLE_PROVIDER, DrizzleProvider } from './drizzle.provider';
import { DrizzleService } from './drizzle.service';

@Global()
@Module({
  providers: [DrizzleProvider, DrizzleService],
  exports: [DRIZZLE_PROVIDER, DrizzleService],
})
export class DrizzleModule {}
