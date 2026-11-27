// ==========================================================================
// CONFIGURACIÓN DE VITE — ALERTA HIGUAMO
// Define cómo se compila el frontend React y cómo se redirige /api en desarrollo
// ==========================================================================

// Importa la función defineConfig de Vite para declarar la configuración del empaquetador.
const { defineConfig } = require('vite');
// Importa el plugin oficial de React para compilar JSX y habilitar Fast Refresh.
const react = require('@vitejs/plugin-react');

// Exporta la configuración utilizada por los comandos "npm run dev" y "npm run build".
module.exports = defineConfig({
    // Usa rutas relativas en el build para servir recursos correctamente desde cualquier ruta base.
    base: './',
    // Activa el plugin de React dentro de Vite.
    plugins: [react()],

    // Configuración del servidor de desarrollo local (Vite).
    server: {
        // Expone el servidor en todas las interfaces de red locales.
        host: '0.0.0.0',
        // Puerto donde corre la interfaz React en modo desarrollo.
        port: 5173,

        // Proxy que redirige todas las peticiones /api hacia el backend Express en el puerto 3000.
        proxy: {
            '/api': {
                target: 'http://localhost:3000',
                changeOrigin: true
            }
        }
    },

    // Configuración de la compilación final para producción.
    build: {
        // Carpeta de salida donde se guardan los archivos listos para Express/Render.
        outDir: 'dist',
        // Limpia la carpeta dist/ antes de generar un nuevo build.
        emptyOutDir: true
    }
});
