// Importa los datos iniciales desde los JSON a las tablas relacionales PostgreSQL.
// node scripts/migrate-json-to-postgres.js 
// Luego de ejecutar el comando anterior se pueden borrar los JSON y esta misma carpeta scripts
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { writeData } = require('../base_de_datos/storage');
const pool = require('../api/config/database');

async function migrar() {
  const carpeta = path.join(__dirname, '..', 'base_de_datos');
  try {
    const schemaPath = path.join(carpeta, 'schema.sql');
    if (!fs.existsSync(schemaPath)) throw new Error(`No se encontró ${schemaPath}`);
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await pool.query(schemaSql);
    console.log('Esquema PostgreSQL verificado/creado correctamente.');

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
    console.error('Error durante la migración:', error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
migrar();