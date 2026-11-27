// ==========================================================================
// CONFIGURACIÓN DEL POOL DE CONEXIONES A POSTGRESQL / SUPABASE
// Administra las conexiones reutilizables hacia la base de datos en la nube o local
// ==========================================================================

// Carga las variables de entorno definidas en el archivo .env (DATABASE_URL, PGSSL, etc.).
require('dotenv').config();

// Importa la clase Pool del paquete pg para manejar múltiples consultas concurrentes.
const { Pool } = require('pg');

// Determina si se debe activar SSL: obligatorio por defecto cuando se usa DATABASE_URL (Supabase/Render).
const useSsl = process.env.DATABASE_URL
  ? process.env.PGSSL !== 'false'
  : process.env.PGSSL === 'true';

// Configura el objeto SSL aceptando el certificado del proveedor en la nube.
const sslConfig = useSsl ? { rejectUnauthorized: false } : undefined;

// Crea el pool de conexiones usando DATABASE_URL (nube) o credenciales individuales (local).
const pool = new Pool(
  process.env.DATABASE_URL
    ? {
        // Cadena completa de conexión PostgreSQL (incluye usuario, clave, host, puerto y BD).
        connectionString: process.env.DATABASE_URL,
        // Activa cifrado TLS/SSL para proteger los datos en tránsito.
        ssl: sslConfig
      }
    : {
        // Parámetros individuales de respaldo si se ejecuta PostgreSQL localmente sin DATABASE_URL.
        host: process.env.PGHOST || 'localhost',
        port: Number(process.env.PGPORT || 5432),
        database: process.env.PGDATABASE || 'alertahiguamo',
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD,
        ssl: sslConfig
      }
);

// Escucha errores inesperados en clientes inactivos del pool para evitar que el proceso caiga sin registro.
pool.on('error', (error) => {
  console.error('Error inesperado en el pool de PostgreSQL:', error);
});

// Exporta el pool compartido para que storage.js, app.js y los scripts puedan ejecutar consultas SQL.
module.exports = pool;
