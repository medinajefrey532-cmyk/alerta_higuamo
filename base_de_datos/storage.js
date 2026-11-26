// Adaptador relacional PostgreSQL.
// Conserva la interfaz readData/writeData para no tener que reescribir los controladores.
const pool = require('../api/config/database');

const ENTIDADES = new Set(['incidencias', 'refugios', 'recursos']);

function validarEntidad(entity) {
  if (!ENTIDADES.has(entity)) throw new Error(`Entidad no permitida: ${entity}`);
}

function iso(value) {
  return value == null ? null : new Date(value).toISOString();
}

async function readData(entity) {
  validarEntidad(entity);
  const client = await pool.connect();

  try {
    if (entity === 'incidencias') {
      const [main, history, supplies] = await Promise.all([
        client.query('SELECT * FROM incidencias ORDER BY id'),
        client.query('SELECT * FROM incidencia_historial ORDER BY incidencia_id, orden'),
        client.query('SELECT * FROM incidencia_suministros ORDER BY incidencia_id, orden')
      ]);

      const histories = new Map();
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
    client.release();
  }
}

async function writeData(entity, data) {
  validarEntidad(entity);
  if (!Array.isArray(data)) throw new TypeError('writeData espera un arreglo.');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [entity]);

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

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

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

module.exports = { readData, writeData, generateId };