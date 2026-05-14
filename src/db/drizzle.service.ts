import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DRIZZLE_PROVIDER } from './drizzle.provider';
import * as schema from './schema';

@Injectable()
export class DrizzleService {
  constructor(
    @Inject(DRIZZLE_PROVIDER)
    public readonly db: NodePgDatabase<typeof schema>,
  ) {}
}
