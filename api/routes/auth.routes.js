// Router de Express para los endpoints de autenticación
const express = require('express');
const router = express.Router();

// Controlador que valida la clave contra PostgreSQL/Supabase
const controller = require('../controllers/auth.controller');

// POST /api/auth/login - Endpoint para validar la clave de acceso institucional
router.post('/login', controller.iniciarSesion);

// Exportación del enrutador de autenticación
module.exports = router;
