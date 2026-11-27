
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();

const pool = require('./config/database');

// Controladores de rutas
const incidenciasRoutes = require('./routes/incidencias.routes');
const refugiosRoutes = require('./routes/refugios.routes');
const recursosRoutes = require('./routes/recursos.routes');
const estadisticasRoutes = require('./routes/estadisticas.routes');

// Middlewares de errores
const {
    notFoundHandler,
    errorHandler
} = require('./middlewares/errorHandler');

// Middlewares generales
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Comprobación de disponibilidad de la API y conexión a PostgreSQL
app.get('/api/health', async (req, res) => {
    try {
        await pool.query('SELECT 1');
        res.status(200).json({
            success: true,
            mensaje: 'API Alerta Higuamo operativa',
            region: 'Higuamo',
            version: '2.0.0',
            database: 'connected',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(503).json({
            success: false,
            mensaje: 'API operativa pero sin conexión a PostgreSQL',
            database: 'disconnected',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Rutas REST: se conservan sin modificar
app.use('/api/incidencias', incidenciasRoutes);
app.use('/api/refugios', refugiosRoutes);
app.use('/api/recursos', recursosRoutes);
app.use('/api/estadisticas', estadisticasRoutes);

// Frontend compilado por Vite
const rutaFrontend = path.join(__dirname, '..', 'dist');

if (fs.existsSync(rutaFrontend)) {
    app.use(express.static(rutaFrontend));

    // React controla las rutas que no pertenecen a la API
    app.get(/^\/(?!api).*/, (req, res, next) => {
        res.sendFile(
            path.join(rutaFrontend, 'index.html'),
            (error) => {
                if (error) next(error);
            }
        );
    });
}

// Rutas inexistentes
app.use(notFoundHandler);

// Errores generales
app.use(errorHandler);

module.exports = app;
