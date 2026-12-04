import { buildWorkerDataSourceOptions } from './data-source';

describe('buildWorkerDataSourceOptions', () => {
  it('uses DATABASE_URL with SSL for Neon and ignores local DB_HOST fallback', () => {
    const url =
      'postgresql://neondb_owner:pass@ep-demo.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';
    const options = buildWorkerDataSourceOptions({
      DATABASE_URL: url,
      DB_HOST: 'postgres',
      DB_PORT: '5432',
    });

    expect(options).toMatchObject({
      type: 'postgres',
      url,
      ssl: { rejectUnauthorized: true },
      migrationsRun: false,
      synchronize: false,
    });
    expect('host' in options).toBe(false);
  });

  it('keeps local DB_* settings without SSL when DATABASE_URL is absent', () => {
    const options = buildWorkerDataSourceOptions({
      DB_HOST: 'localhost',
      DB_PORT: '5433',
      DB_USERNAME: 'vetclinic',
      DB_PASSWORD: 'secret',
      DB_DATABASE: 'veterinary_clinic',
    });

    expect(options).toMatchObject({
      type: 'postgres',
      host: 'localhost',
      port: 5433,
      username: 'vetclinic',
      password: 'secret',
      database: 'veterinary_clinic',
    });
    expect('ssl' in options).toBe(false);
  });
});
