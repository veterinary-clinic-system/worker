import { config as loadDotenv } from 'dotenv';
import { DataSource, DataSourceOptions } from 'typeorm';

loadDotenv({ path: ['../veterinary-clinic-backend/.env', '.env'] });

function resolveDatabaseSsl(
  rawSsl?: string,
  databaseUrl?: string,
): boolean | { rejectUnauthorized: boolean } | undefined {
  const explicit = rawSsl?.trim().toLowerCase();
  if (explicit) {
    if (explicit === 'false' || explicit === '0' || explicit === 'disable') return false;
    if (explicit === 'no-verify') return { rejectUnauthorized: false };
    if (
      explicit === 'true' ||
      explicit === '1' ||
      explicit === 'require' ||
      explicit === 'verify-ca' ||
      explicit === 'verify-full'
    ) {
      return { rejectUnauthorized: true };
    }
  }

  if (!databaseUrl) return undefined;
  try {
    const parsed = new URL(databaseUrl);
    const sslMode = parsed.searchParams.get('sslmode')?.trim().toLowerCase();
    if (sslMode === 'disable') return false;
    if (sslMode === 'no-verify') return { rejectUnauthorized: false };
    if (
      sslMode === 'require' ||
      sslMode === 'verify-ca' ||
      sslMode === 'verify-full' ||
      sslMode === 'prefer'
    ) {
      return { rejectUnauthorized: true };
    }
    if (parsed.hostname.endsWith('.neon.tech')) {
      return { rejectUnauthorized: true };
    }
  } catch {
    return undefined;
  }

  return undefined;
}

export function buildWorkerDataSourceOptions(
  env: NodeJS.ProcessEnv = process.env,
): DataSourceOptions {
  const url = env.DATABASE_URL?.trim() || undefined;
  const ssl = resolveDatabaseSsl(env.DB_SSL, url);
  const common = {
    type: 'postgres' as const,
    entities: [],
    // Worker KHONG BAO GIO chay migration: chi backend duoc phep doi schema, neu khong
    // hai tien trinh se dua nhau chay migration luc khoi dong.
    migrationsRun: false,
    synchronize: false,
    logging: env.DB_LOGGING === 'true',
  };

  if (url) {
    return {
      ...common,
      url,
      ...(ssl !== undefined ? { ssl } : {}),
    };
  }

  const host = env.DB_HOST?.trim() || 'localhost';
  const defaultSsl = host.endsWith('.neon.tech') ? { rejectUnauthorized: true } : undefined;
  const resolvedSsl = ssl ?? defaultSsl;

  return {
    ...common,
    host,
    port: parseInt(env.DB_PORT ?? '5432', 10),
    username: env.DB_USERNAME ?? 'vetclinic',
    password: env.DB_PASSWORD ?? 'vetclinic',
    database: env.DB_DATABASE ?? 'veterinary_clinic',
    ...(resolvedSsl !== undefined ? { ssl: resolvedSsl } : {}),
  };
}

export const workerDataSourceOptions: DataSourceOptions = buildWorkerDataSourceOptions();

export const WorkerDataSource = new DataSource(workerDataSourceOptions);
