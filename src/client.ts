import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { env } from './config/env';

// Adapter do Prisma 7: ele administra o pool internamente.
const adapter = new PrismaPg({ connectionString: env.databaseUrl });

// Instância única por processo para não esgotar conexões do PostgreSQL.
export const prisma = new PrismaClient({
  adapter,
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});
