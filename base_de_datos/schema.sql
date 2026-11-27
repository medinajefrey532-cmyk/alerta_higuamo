-- ==========================================================================
-- ESQUEMA RELACIONAL POSTGRESQL — ALERTA HIGUAMO
-- Define las tablas principales (incidencias, refugios, recursos), sus tablas
-- hijas de historial/servicios/suministros y los índices de consulta rápida.
-- ==========================================================================

-- Tabla principal de incidencias o emergencias reportadas en la Región Higuamo.
CREATE TABLE IF NOT EXISTS incidencias (
  id TEXT PRIMARY KEY,
  titulo TEXT NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  tipo TEXT NOT NULL,
  provincia TEXT NOT NULL,
  municipio TEXT NOT NULL,
  comunidad TEXT NOT NULL,
  latitud DOUBLE PRECISION,
  longitud DOUBLE PRECISION,
  prioridad TEXT NOT NULL,
  estado TEXT NOT NULL,
  reportado_nombre TEXT,
  reportado_contacto TEXT,
  afectados_estimados INTEGER NOT NULL DEFAULT 0,
  fecha_reporte TIMESTAMPTZ NOT NULL,
  fecha_ultima_modificacion TIMESTAMPTZ
);

-- Tabla hija que almacena la bitácora cronológica de cambios de cada incidencia.
CREATE TABLE IF NOT EXISTS incidencia_historial (
  id BIGSERIAL PRIMARY KEY,
  incidencia_id TEXT NOT NULL REFERENCES incidencias(id) ON DELETE CASCADE,
  fecha TIMESTAMPTZ NOT NULL,
  accion TEXT NOT NULL,
  usuario TEXT,
  orden INTEGER NOT NULL
);

-- Tabla hija que registra los suministros despachados a cada incidencia.
CREATE TABLE IF NOT EXISTS incidencia_suministros (
  id BIGSERIAL PRIMARY KEY,
  incidencia_id TEXT NOT NULL REFERENCES incidencias(id) ON DELETE CASCADE,
  recurso_id TEXT,
  nombre TEXT NOT NULL,
  cantidad NUMERIC NOT NULL,
  unidad TEXT NOT NULL,
  fecha TIMESTAMPTZ NOT NULL,
  orden INTEGER NOT NULL
);

-- Tabla principal de refugios oficiales y su capacidad disponible.
CREATE TABLE IF NOT EXISTS refugios (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  provincia TEXT NOT NULL,
  municipio TEXT NOT NULL,
  direccion TEXT NOT NULL,
  latitud DOUBLE PRECISION,
  longitud DOUBLE PRECISION,
  encargado_nombre TEXT,
  encargado_telefono TEXT,
  capacidad_total INTEGER NOT NULL,
  espacios_ocupados INTEGER NOT NULL,
  espacios_disponibles INTEGER NOT NULL,
  estado TEXT NOT NULL,
  fecha_actualizacion TIMESTAMPTZ
);

-- Tabla hija con la lista de servicios disponibles en cada refugio (agua, planta eléctrica, etc.).
CREATE TABLE IF NOT EXISTS refugio_servicios (
  id BIGSERIAL PRIMARY KEY,
  refugio_id TEXT NOT NULL REFERENCES refugios(id) ON DELETE CASCADE,
  servicio TEXT NOT NULL,
  orden INTEGER NOT NULL
);

-- Tabla hija con el historial de ingresos y egresos de personas en cada refugio.
CREATE TABLE IF NOT EXISTS refugio_historial (
  id BIGSERIAL PRIMARY KEY,
  refugio_id TEXT NOT NULL REFERENCES refugios(id) ON DELETE CASCADE,
  fecha TIMESTAMPTZ NOT NULL,
  variacion INTEGER NOT NULL DEFAULT 0,
  ocupados_resultante INTEGER NOT NULL DEFAULT 0,
  accion TEXT NOT NULL,
  usuario TEXT,
  orden INTEGER NOT NULL
);

-- Tabla principal del inventario de recursos y suministros humanitarios.
CREATE TABLE IF NOT EXISTS recursos (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  categoria TEXT NOT NULL,
  unidad TEXT NOT NULL,
  cantidad_total NUMERIC NOT NULL,
  cantidad_disponible NUMERIC NOT NULL,
  cantidad_entregada NUMERIC NOT NULL DEFAULT 0,
  ubicacion_almacen TEXT,
  provincia TEXT NOT NULL,
  responsable TEXT,
  fecha_actualizacion TIMESTAMPTZ
);

-- Tabla hija con el registro de entregas realizadas desde cada recurso hacia comunidades o incidencias.
CREATE TABLE IF NOT EXISTS recurso_historial_entregas (
  id BIGSERIAL PRIMARY KEY,
  recurso_id TEXT NOT NULL REFERENCES recursos(id) ON DELETE CASCADE,
  fecha TIMESTAMPTZ NOT NULL,
  cantidad NUMERIC NOT NULL,
  unidad TEXT NOT NULL,
  incidencia_id TEXT,
  destino TEXT,
  orden INTEGER NOT NULL
);

-- Tabla de acceso institucional para validar la clave desde PostgreSQL (sin exponerla en el frontend).
CREATE TABLE IF NOT EXISTS usuarios_acceso (
  id SERIAL PRIMARY KEY,
  usuario TEXT NOT NULL UNIQUE,
  clave TEXT NOT NULL,
  rol TEXT NOT NULL DEFAULT 'Coordinador',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para acelerar los filtros por estado, provincia y ordenamiento por fecha.
CREATE INDEX IF NOT EXISTS idx_incidencias_estado ON incidencias(estado);
CREATE INDEX IF NOT EXISTS idx_incidencias_provincia ON incidencias(provincia);
CREATE INDEX IF NOT EXISTS idx_incidencias_fecha ON incidencias(fecha_reporte DESC);
CREATE INDEX IF NOT EXISTS idx_refugios_provincia ON refugios(provincia);
CREATE INDEX IF NOT EXISTS idx_refugios_estado ON refugios(estado);
CREATE INDEX IF NOT EXISTS idx_recursos_provincia ON recursos(provincia);
