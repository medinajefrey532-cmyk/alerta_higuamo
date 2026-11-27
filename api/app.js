// ==========================================================================
// CONFIGURACIÓN PRINCIPAL DE LA APLICACIÓN EXPRESS — ALERTA HIGUAMO
// Registra middlewares, rutas REST (/api/*), frontend compilado (dist/) y errores
// ==========================================================================

// Importa el framework Express para crear el servidor HTTP y enrutar peticiones.
const express = require('express');
// Importa CORS para permitir peticiones desde otros orígenes durante desarrollo o integraciones.
const cors = require('cors');
// Importa utilidades nativas de Node.js para construir rutas de archivos y verificar carpetas.
const path = require('path');
const fs = require('fs');

// Crea la instancia principal de la aplicación Express.
const app = express();

// Importa el pool de PostgreSQL para verificar la conexión en el endpoint de salud.
const pool = require('./config/database');

// Importa los enrutadores modulares para cada recurso de la API REST.
const incidenciasRoutes = require('./routes/incidencias.routes');
const refugiosRoutes = require('./routes/refugios.routes');
const recursosRoutes = require('./routes/recursos.routes');
const estadisticasRoutes = require('./routes/estadisticas.routes');
const authRoutes = require('./routes/auth.routes');

// Importa los middlewares que capturan rutas inexistentes (404) y errores internos (500).
const {
    notFoundHandler,
    errorHandler
} = require('./middlewares/errorHandler');

// Habilita CORS en todas las rutas de la aplicación.
app.use(cors());
// Permite que Express interprete automáticamente cuerpos de petición en formato JSON.
app.use(express.json());
// Permite interpretar datos enviados desde formularios codificados en URL.
app.use(express.urlencoded({ extended: true }));

// Endpoint GET /api/health: comprueba que la API y la base de datos PostgreSQL respondan correctamente.
app.get('/api/health', async (req, res) => {
    try {
        // Ejecuta una consulta mínima (SELECT 1) para confirmar conectividad real con Supabase/PostgreSQL.
        await pool.query('SELECT 1');
        // Responde HTTP 200 con el estado operativo del servicio y de la base de datos.
        res.status(200).json({
            success: true,
            mensaje: 'API Alerta Higuamo operativa',
            region: 'Higuamo',
            version: '2.0.0',
            database: 'connected',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        // Responde HTTP 503 Service Unavailable si la base de datos no está accesible.
        res.status(503).json({
            success: false,
            mensaje: 'API operativa pero sin conexión a PostgreSQL',
            database: 'disconnected',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Monta cada grupo de rutas REST bajo su prefijo correspondiente en /api/*.
app.use('/api/incidencias', incidenciasRoutes);
app.use('/api/refugios', refugiosRoutes);
app.use('/api/recursos', recursosRoutes);
app.use('/api/estadisticas', estadisticasRoutes);
app.use('/api/auth', authRoutes);

// Calcula la ruta absoluta donde Vite genera el frontend React compilado para producción.
const rutaFrontend = path.join(__dirname, '..', 'dist');

// Si existe la carpeta dist/, Express sirve tanto los archivos estáticos como la SPA de React.
if (fs.existsSync(rutaFrontend)) {
    // Sirve los archivos estáticos compilados (JS, CSS, imágenes).
    app.use(express.static(rutaFrontend));

    // Redirige cualquier ruta que no empiece por /api hacia index.html para que React controle la navegación.
    app.get(/^\/(?!api).*/, (req, res, next) => {
        res.sendFile(
            path.join(rutaFrontend, 'index.html'),
            (error) => {
                if (error) next(error);
            }
        );
    });
}

// Registra el middleware para devolver JSON 404 cuando ninguna ruta anterior coincide.
app.use(notFoundHandler);

// Registra el middleware global de manejo de errores para devolver respuestas JSON estructuradas.
app.use(errorHandler);

// Exporta la aplicación Express para que server.js y las pruebas automatizadas la utilicen.
module.exports = app;
