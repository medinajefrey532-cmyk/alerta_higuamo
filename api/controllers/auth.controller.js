// ==========================================================================
// CONTROLADOR DE AUTENTICACIÓN — ALERTA HIGUAMO
// Valida la clave de acceso contra la tabla usuarios_acceso en PostgreSQL/Supabase
// ==========================================================================

// Importa el pool compartido de conexiones a PostgreSQL/Supabase.
const pool = require('../config/database');

// POST /api/auth/login - Verifica la clave ingresada contra la base de datos sin exponerla en el frontend.
async function iniciarSesion(req, res, next) {
  try {
    // Extrae la clave enviada en el cuerpo JSON de la petición.
    const clave = typeof req.body?.clave === 'string' ? req.body.clave.trim() : '';

    // Valida que la clave no venga vacía antes de consultar la base de datos.
    if (!clave) {
      return res.status(400).json({
        success: false,
        mensaje: 'Por favor, ingrese la clave de acceso institucional.'
      });
    }

    // Consulta parametrizada ($1) para buscar un usuario activo con esa clave en Supabase.
    const resultado = await pool.query(
      'SELECT id, usuario, rol FROM usuarios_acceso WHERE clave = $1 AND activo = TRUE LIMIT 1',
      [clave]
    );

    // Si no hay coincidencia en la base de datos, devuelve HTTP 401 No Autorizado.
    if (resultado.rows.length === 0) {
      return res.status(401).json({
        success: false,
        mensaje: 'Clave de acceso incorrecta. Verifique e intente nuevamente.'
      });
    }

    // Extrae los datos seguros del usuario (sin devolver la clave en la respuesta).
    const usuarioAutorizado = resultado.rows[0];

    // Devuelve HTTP 200 con la confirmación de acceso autorizado.
    res.status(200).json({
      success: true,
      mensaje: 'Acceso autorizado.',
      data: {
        id: usuarioAutorizado.id,
        usuario: usuarioAutorizado.usuario,
        rol: usuarioAutorizado.rol
      }
    });
  } catch (error) {
    // Pasa cualquier fallo inesperado de base de datos al middleware global de errores.
    next(error);
  }
}

// Exporta el controlador de autenticación.
module.exports = {
  iniciarSesion
};
