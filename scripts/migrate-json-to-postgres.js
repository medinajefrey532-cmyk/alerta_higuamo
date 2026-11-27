// ==========================================================================
// SCRIPT DE MIGRACIÓN INICIAL: JSON -> POSTGRESQL (SUPABASE)
// Crea el esquema de tablas desde schema.sql e importa los datos iniciales
// Ejecución: npm run migrate
// ==========================================================================

// Carga las variables de entorno desde .env (DATABASE_URL, PGSSL).
require('dotenv').config();
// Importa módulos nativos para leer archivos y construir rutas.
const fs = require('fs');
const path = require('path');
// Importa la función writeData que inserta registros dentro de una transacción SQL.
const { writeData } = require('../base_de_datos/storage');
// Importa el pool de PostgreSQL para ejecutar schema.sql y cerrar la conexión al final.
const pool = require('../api/config/database');

// Función principal asíncrona que ejecuta la creación de tablas y la carga de datos.
async function migrar() {
  // Ubica la carpeta donde residen schema.sql y los archivos JSON semilla.
  const carpeta = path.join(__dirname, '..', 'base_de_datos');
  try {
    // Lee y ejecuta schema.sql para garantizar que todas las tablas e índices existan.
    const schemaPath = path.join(carpeta, 'schema.sql');
    if (!fs.existsSync(schemaPath)) throw new Error(`No se encontró ${schemaPath}`);
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await pool.query(schemaSql);
    console.log('Esquema PostgreSQL verificado/creado correctamente.');

    // Recorre las tres entidades principales e inserta sus registros iniciales en PostgreSQL.
    for (const entidad of ['incidencias', 'refugios', 'recursos']) {
      const archivo = path.join(carpeta, `${entidad}.json`);
      if (!fs.existsSync(archivo)) throw new Error(`No se encontró ${archivo}`);
      const registros = JSON.parse(fs.readFileSync(archivo, 'utf8'));
      if (!Array.isArray(registros)) throw new Error(`${entidad}.json debe contener un arreglo.`);
      await writeData(entidad, registros);
      console.log(`${entidad}: ${registros.length} registros importados.`);
    }
    console.log('Migración finalizada correctamente.');
  } catch (error) {
    // Muestra el error en consola y marca código de salida 1 si algo falla.
    console.error('Error durante la migración:', error);
    process.exitCode = 1;
  } finally {
    // Cierra el pool de conexiones para que Node.js finalice el script limpiamente.
    await pool.end();
  }
}

// Invoca la migración al ejecutar este archivo desde la terminal.
migrar();
