// Componente reutilizable que muestra estados de carga, error o lista vacía con atributos ARIA.
function DataState({ loading, error, empty, children }) {
    // Si loading es verdadero, muestra un mensaje accesible de carga mientras responde la API.
    if (loading) {
        return (
            <p role="status" aria-live="polite">
                Cargando información...
            </p>
        );
    }

    // Si existe un mensaje de error, lo presenta con role="alert" para lectores de pantalla.
    if (error) {
        return (
            <p className="mensaje-error" role="alert">
                {error}
            </p>
        );
    }

    // Si no hay datos disponibles en la lista, muestra un aviso informativo.
    if (empty) {
        return (
            <p role="status">
                No hay información disponible.
            </p>
        );
    }

    // Si los datos cargaron correctamente y existen registros, renderiza el contenido hijo.
    return children;
}

// Exporta el componente DataState para reutilizarlo en todas las vistas.
export default DataState;
