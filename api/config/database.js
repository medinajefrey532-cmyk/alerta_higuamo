// Pool compartido de conexiones a PostgreSQL.
require('dotenv').config();

const { Pool } = require('pg');

const useSsl = process.env.DATABASE_URL
  ? process.env.PGSSL !== 'false'
  : process.env.PGSSL === 'true';

const sslConfig = useSsl ? { rejectUnauthorized: false } : undefined;

const pool = new Pool(
  process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: sslConfig
      }
    : {
        host: process.env.PGHOST || 'localhost',
        port: Number(process.env.PGPORT || 5432),
        database: process.env.PGDATABASE || 'alertahiguamo',
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD,
        ssl: sslConfig
      }
);

pool.on('error', (error) => {
  console.error('Error inesperado en el pool de PostgreSQL:', error);
});

module.exports = pool;