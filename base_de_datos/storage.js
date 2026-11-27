// ==========================================================================
// ADAPTADOR RELACIONAL POSTGRESQL — ALERTA HIGUAMO
// Traduce las operaciones readData / writeData hacia tablas SQL en PostgreSQL
// manteniendo compatibilidad total con los controladores de la API REST.
// ==========================================================================

// Importa el pool compartido de conexiones a PostgreSQL/Supabase.
const pool = require('../api/config/database');

// Conjunto cerrado de entidades permitidas para prevenir nombres de tabla inválidos.
const ENTIDADES = new Set(['incidencias', 'refugios', 'recursos']);

// Valida que la entidad solicitada pertenezca al catálogo permitido del sistema.
function validarEntidad(entity) {
  if (!ENTIDADES.has(entity)) throw new Error(`Entidad no permitida: ${entity}`);
}

// Convierte fechas SQL a formato ISO 8601 estándar (o null si no existe valor).
function iso(value) {
  return value == null ? null : new Date(value).toISOString();
}

// Lee todos los registros de una entidad desde PostgreSQL reconstruyendo sus arreglos hijos (historial, servicios, suministros).
async function readData(entity) {
  validarEntidad(entity);
  // Solicita un cliente del pool para ejecutar las consultas de lectura.
  const client = await pool.connect();

  try {
    // Caso 1: Lectura de incidencias junto con su historial de auditoría y suministros recibidos.
    if (entity === 'incidencias') {
      // Ejecuta en paralelo las 3 consultas SQL para optimizar el tiempo de respuesta.
      const [main, history, supplies] = await Promise.all([
        client.query('SELECT * FROM incidencias ORDER BY id'),
        client.query('SELECT * FROM incidencia_historial ORDER BY incidencia_id, orden'),
        client.query('SELECT * FROM incidencia_suministros ORDER BY incidencia_id, orden')
      ]);

      // Agrupa los historiales en memoria indexados por incidencia_id.
      const histories = new Map();
      // Agrupa los suministros recibidos en memoria indexados por incidencia_id.
      const received = new Map();
      for (const h of history.rows) {
        if (!histories.has(h.incidencia_id)) histories.set(h.incidencia_id, []);
        histories.get(h.incidencia_id).push({
          fecha: iso(h.fecha), accion: h.accion, usuario: h.usuario
        });
      }
      for (const s of supplies.rows) {
        if (!received.has(s.incidencia_id)) received.set(s.incidencia_id, []);
        received.get(s.incidencia_id).push({
          recursoId: s.recurso_id, nombre: s.nombre, cantidad: Number(s.cantidad),
          unidad: s.unidad, fecha: iso(s.fecha)
        });
      }

      // Transforma cada fila SQL al formato JSON esperado por los controladores y React.
      return main.rows.map(r => {
        const item = {
          id: r.id, titulo: r.titulo, descripcion: r.descripcion, tipo: r.tipo,
          provincia: r.provincia, municipio: r.municipio, comunidad: r.comunidad,
          coordenadas: r.latitud == null || r.longitud == null ? null : { lat: Number(r.latitud), lng: Number(r.longitud) },
          prioridad: r.prioridad, estado: r.estado,
          reportadoPor: { nombre: r.reportado_nombre, contacto: r.reportado_contacto },
          afectadosEstimados: r.afectados_estimados, fechaReporte: iso(r.fecha_reporte),
          suministrosRecibidos: received.get(r.id) || [], historial: histories.get(r.id) || []
        };
        if (r.fecha_ultima_modificacion) item.fechaUltimaModificacion = iso(r.fecha_ultima_modificacion);
        return item;
      });
    }

    // Caso 2: Lectura de refugios junto con sus servicios básicos y bitácora de ocupación.
    if (entity === 'refugios') {
      const [main, services, history] = await Promise.all([
        client.query('SELECT * FROM refugios ORDER BY id'),
        client.query('SELECT * FROM refugio_servicios ORDER BY refugio_id, orden'),
        client.query('SELECT * FROM refugio_historial ORDER BY refugio_id, orden')
      ]);
      const serviceMap = new Map();
      const historyMap = new Map();
      for (const s of services.rows) {
        if (!serviceMap.has(s.refugio_id)) serviceMap.set(s.refugio_id, []);
        serviceMap.get(s.refugio_id).push(s.servicio);
      }
      for (const h of history.rows) {
        if (!historyMap.has(h.refugio_id)) historyMap.set(h.refugio_id, []);
        historyMap.get(h.refugio_id).push({
          fecha: iso(h.fecha), variacion: h.variacion,
          ocupadosResultante: h.ocupados_resultante, accion: h.accion, usuario: h.usuario
        });
      }
      return main.rows.map(r => ({
        id: r.id, nombre: r.nombre, provincia: r.provincia, municipio: r.municipio,
        direccion: r.direccion,
        coordenadas: r.latitud == null || r.longitud == null ? null : { lat: Number(r.latitud), lng: Number(r.longitud) },
        encargado: { nombre: r.encargado_nombre, telefono: r.encargado_telefono },
        capacidadTotal: r.capacidad_total, espaciosOcupados: r.espacios_ocupados,
        espaciosDisponibles: r.espacios_disponibles, estado: r.estado,
        servicios: serviceMap.get(r.id) || [], historial: historyMap.get(r.id) || [],
        fechaActualizacion: iso(r.fecha_actualizacion)
      }));
    }

    // Caso 3: Lectura de recursos de inventario junto con su historial de entregas.
    const [main, history] = await Promise.all([
      client.query('SELECT * FROM recursos ORDER BY id'),
      client.query('SELECT * FROM recurso_historial_entregas ORDER BY recurso_id, orden')
    ]);
    const historyMap = new Map();
    for (const h of history.rows) {
      if (!historyMap.has(h.recurso_id)) historyMap.set(h.recurso_id, []);
      historyMap.get(h.recurso_id).push({
        fecha: iso(h.fecha), cantidad: Number(h.cantidad), unidad: h.unidad,
        incidenciaId: h.incidencia_id, destino: h.destino
      });
    }
    return main.rows.map(r => ({
      id: r.id, nombre: r.nombre, categoria: r.categoria, unidad: r.unidad,
      cantidadTotal: Number(r.cantidad_total), cantidadDisponible: Number(r.cantidad_disponible),
      cantidadEntregada: Number(r.cantidad_entregada), ubicacionAlmacen: r.ubicacion_almacen,
      provincia: r.provincia, responsable: r.responsable,
      historialEntregas: historyMap.get(r.id) || [], fechaActualizacion: iso(r.fecha_actualizacion)
    }));
  } finally {
    // Libera siempre la conexión de vuelta al pool aunque ocurra un error.
    client.release();
  }
}

// Persiste el arreglo completo de una entidad dentro de una transacción atómica (BEGIN / COMMIT / ROLLBACK).
async function writeData(entity, data) {
  validarEntidad(entity);
  if (!Array.isArray(data)) throw new TypeError('writeData espera un arreglo.');
  const client = await pool.connect();

  try {
    // Inicia la transacción SQL para asegurar integridad de datos.
    await client.query('BEGIN');
    // Aplica un bloqueo lógico por entidad para evitar escrituras simultáneas conflictivas.
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [entity]);

    // Inserta o reemplaza las incidencias y sus tablas hijas (historial y suministros).
    if (entity === 'incidencias') {
      await client.query('DELETE FROM incidencias');
      for (const x of data) {
        const c = x.coordenadas || {};
        const p = x.reportadoPor || {};
        await client.query(
          `INSERT INTO incidencias
          (id,titulo,descripcion,tipo,provincia,municipio,comunidad,latitud,longitud,prioridad,estado,
           reportado_nombre,reportado_contacto,afectados_estimados,fecha_reporte,fecha_ultima_modificacion)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
          [x.id,x.titulo,x.descripcion || '',x.tipo,x.provincia,x.municipio,x.comunidad,
           c.lat ?? null,c.lng ?? null,x.prioridad,x.estado,p.nombre || null,p.contacto || null,
           Number(x.afectadosEstimados || 0),x.fechaReporte,x.fechaUltimaModificacion || null]
        );
        for (const [i,h] of (x.historial || []).entries()) {
          await client.query(
            'INSERT INTO incidencia_historial (incidencia_id,fecha,accion,usuario,orden) VALUES ($1,$2,$3,$4,$5)',
            [x.id,h.fecha,h.accion,h.usuario || null,i]
          );
        }
        for (const [i,s] of (x.suministrosRecibidos || []).entries()) {
          await client.query(
            'INSERT INTO incidencia_suministros (incidencia_id,recurso_id,nombre,cantidad,unidad,fecha,orden) VALUES ($1,$2,$3,$4,$5,$6,$7)',
            [x.id,s.recursoId || null,s.nombre,s.cantidad,s.unidad,s.fecha,i]
          );
        }
      }
    } else if (entity === 'refugios') {
      // Inserta o reemplaza los refugios y sus tablas hijas (servicios y bitácora).
      await client.query('DELETE FROM refugios');
      for (const x of data) {
        const c = x.coordenadas || {};
        const e = x.encargado || {};
        await client.query(
          `INSERT INTO refugios
          (id,nombre,provincia,municipio,direccion,latitud,longitud,encargado_nombre,encargado_telefono,
           capacidad_total,espacios_ocupados,espacios_disponibles,estado,fecha_actualizacion)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
          [x.id,x.nombre,x.provincia,x.municipio,x.direccion,c.lat ?? null,c.lng ?? null,
           e.nombre || null,e.telefono || null,x.capacidadTotal,x.espaciosOcupados,
           x.espaciosDisponibles,x.estado,x.fechaActualizacion || null]
        );
        for (const [i,s] of (x.servicios || []).entries()) {
          await client.query(
            'INSERT INTO refugio_servicios (refugio_id,servicio,orden) VALUES ($1,$2,$3)',
            [x.id,s,i]
          );
        }
        for (const [i,h] of (x.historial || []).entries()) {
          await client.query(
            `INSERT INTO refugio_historial
             (refugio_id,fecha,variacion,ocupados_resultante,accion,usuario,orden)
             VALUES ($1,$2,$3,$4,$5,$6,$7)`,
            [x.id,h.fecha,h.variacion || 0,h.ocupadosResultante || 0,h.accion,h.usuario || null,i]
          );
        }
      }
    } else {
      // Inserta o reemplaza los recursos de inventario y su historial de entregas.
      await client.query('DELETE FROM recursos');
      for (const x of data) {
        await client.query(
          `INSERT INTO recursos
           (id,nombre,categoria,unidad,cantidad_total,cantidad_disponible,cantidad_entregada,
            ubicacion_almacen,provincia,responsable,fecha_actualizacion)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [x.id,x.nombre,x.categoria,x.unidad,x.cantidadTotal,x.cantidadDisponible,
           x.cantidadEntregada || 0,x.ubicacionAlmacen || null,x.provincia,
           x.responsable || null,x.fechaActualizacion || null]
        );
        for (const [i,h] of (x.historialEntregas || []).entries()) {
          await client.query(
            `INSERT INTO recurso_historial_entregas
             (recurso_id,fecha,cantidad,unidad,incidencia_id,destino,orden)
             VALUES ($1,$2,$3,$4,$5,$6,$7)`,
            [x.id,h.fecha,h.cantidad,h.unidad,h.incidenciaId || null,h.destino || null,i]
          );
        }
      }
    }

    // Confirma todos los cambios de la transacción en PostgreSQL.
    await client.query('COMMIT');
  } catch (error) {
    // Revierte la transacción ante cualquier fallo para no dejar datos a medias.
    await client.query('ROLLBACK');
    throw error;
  } finally {
    // Devuelve el cliente al pool de conexiones.
    client.release();
  }
}

// Genera el siguiente identificador secuencial con formato PREFIJO-001 (ej. INC-004, REF-004, REC-005).
function generateId(prefix, existingItems = []) {
  const numbers = existingItems
    .map(item => {
      const match = (item.id || '').match(new RegExp(`^${prefix}-(\\d+)$`));
      return match ? Number.parseInt(match[1], 10) : 0;
    })
    .filter(Number.isFinite);
  const next = (numbers.length ? Math.max(...numbers) : 0) + 1;
  return `${prefix}-${String(next).padStart(3, '0')}`;
}

// Exporta las tres utilidades de persistencia consumidas por los controladores.
module.exports = { readData, writeData, generateId };
