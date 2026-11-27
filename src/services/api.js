
// ==========================================================================
// CAPA DE SERVICIO HTTP (CLIENTE DE LA API REST) — ALERTA HIGUAMO
// Centraliza todas las peticiones fetch() desde React hacia /api/*
// ==========================================================================

// Prefijo relativo de la API; en desarrollo lo redirige Vite y en producción lo sirve Express.
const API_URL = '/api';

// Función auxiliar genérica que ejecuta fetch(), parsea JSON y lanza un Error claro si la API responde fallo.
async function request(endpoint, options = {}) {
    // Envía la petición HTTP al endpoint indicado agregando Content-Type JSON cuando hay body.
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            ...(options.body ? { 'Content-Type': 'application/json' } : {}),
            ...options.headers
        }
    });

    // Convierte la respuesta del servidor de texto JSON a objeto JavaScript.
    const result = await response.json();

    // Si el código HTTP no es 2xx o la API indica success: false, lanza un error legible para la UI.
    if (!response.ok || result.success === false) {
        throw new Error(
            result.errores?.join(' ') ||
            result.mensaje ||
            'Error al comunicarse con el servidor.'
        );
    }

    // Devuelve el cuerpo JSON completo al componente que realizó la llamada.
    return result;
}

// Objeto exportado con todos los métodos CRUD organizados por recurso.
export const api = {
    // INCIDENCIAS
    obtenerIncidencias: (filtros = '') =>
        request(`/incidencias${filtros ? `?${filtros}` : ''}`),

    obtenerIncidenciasActivas: () =>
        request('/incidencias?soloActivas=true'),

    obtenerIncidencia: (id) =>
        request(`/incidencias/${encodeURIComponent(id)}`),

    crearIncidencia: (datos) =>
        request('/incidencias', {
            method: 'POST',
            body: JSON.stringify(datos)
        }),

    actualizarIncidencia: (id, datos) =>
        request(`/incidencias/${encodeURIComponent(id)}`, {
            method: 'PUT',
            body: JSON.stringify(datos)
        }),

    actualizarEstado: (id, estado, usuario = 'Coordinador Regional') =>
        request(`/incidencias/${encodeURIComponent(id)}/estado`, {
            method: 'PATCH',
            body: JSON.stringify({ estado, usuario })
        }),

    eliminarIncidencia: (id) =>
        request(`/incidencias/${encodeURIComponent(id)}`, {
            method: 'DELETE'
        }),

    // REFUGIOS
    obtenerRefugios: (filtros = '') =>
        request(`/refugios${filtros ? `?${filtros}` : ''}`),

    obtenerRefugio: (id) =>
        request(`/refugios/${encodeURIComponent(id)}`),

    crearRefugio: (datos) =>
        request('/refugios', {
            method: 'POST',
            body: JSON.stringify(datos)
        }),

    actualizarRefugio: (id, datos) =>
        request(`/refugios/${encodeURIComponent(id)}`, {
            method: 'PUT',
            body: JSON.stringify(datos)
        }),

    actualizarCapacidadRefugio: (id, variacion, usuario = 'Encargado de Refugio') =>
        request(`/refugios/${encodeURIComponent(id)}/capacidad`, {
            method: 'PATCH',
            body: JSON.stringify({ variacion, usuario })
        }),

    eliminarRefugio: (id) =>
        request(`/refugios/${encodeURIComponent(id)}`, {
            method: 'DELETE'
        }),

    // RECURSOS
    obtenerRecursos: (filtros = '') =>
        request(`/recursos${filtros ? `?${filtros}` : ''}`),

    obtenerRecurso: (id) =>
        request(`/recursos/${encodeURIComponent(id)}`),

    crearRecurso: (datos) =>
        request('/recursos', {
            method: 'POST',
            body: JSON.stringify(datos)
        }),

    actualizarRecurso: (id, datos) =>
        request(`/recursos/${encodeURIComponent(id)}`, {
            method: 'PUT',
            body: JSON.stringify(datos)
        }),

    despacharRecurso: (id, datos) =>
        request(`/recursos/${encodeURIComponent(id)}/entrega`, {
            method: 'PATCH',
            body: JSON.stringify(datos)
        }),

    eliminarRecurso: (id) =>
        request(`/recursos/${encodeURIComponent(id)}`, {
            method: 'DELETE'
        }),

    // ESTADÍSTICAS
    obtenerEstadisticas: () =>
        request('/estadisticas'),

    // AUTENTICACIÓN (validada en PostgreSQL/Supabase)
    iniciarSesion: (clave) =>
        request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ clave })
        })
};
