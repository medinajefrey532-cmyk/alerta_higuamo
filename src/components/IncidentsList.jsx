// Componente reutilizable que renderiza el listado de incidencias y permite cambiar su estado en vivo.
function IncidentsList({ incidencias, onCambiarEstado }) {
    // Si el arreglo de incidencias está vacío, muestra un mensaje informativo y detiene el renderizado.
    if (!incidencias.length) {
        return <p>No hay incidencias registradas.</p>;
    }

    // Renderiza una cuadrícula de tarjetas, una por cada incidencia recibida por props.
    return (
        <div className="lista-tarjetas-grid">
            {/* Itera sobre el arreglo de incidencias usando el id único como key de React */}
            {incidencias.map((incidencia) => (
                <article
                    key={incidencia.id}
                    className={`tarjeta-incidencia prioridad-${incidencia.prioridad}`}
                >
                    {/* Cabecera de la tarjeta con el código INC-xxx y la etiqueta de prioridad */}
                    <div className="incidencia-header">
                        <span className="incidencia-id">
                            {incidencia.id}
                        </span>

                        <span className={`badge badge-${incidencia.prioridad}`}>
                            {incidencia.prioridad}
                        </span>
                    </div>

                    {/* Título principal del evento reportado */}
                    <h3 className="incidencia-titulo">
                        {incidencia.titulo}
                    </h3>

                    {/* Descripción detallada o texto por defecto si no fue ingresada */}
                    <p className="incidencia-desc">
                        {incidencia.descripcion || 'Sin descripción adicional.'}
                    </p>

                    {/* Metadatos geográficos y tipo de emergencia */}
                    <div className="incidencia-meta">
                        <span>
                            <strong>Tipo:</strong> {incidencia.tipo}
                        </span>

                        <span>
                            <strong>Provincia:</strong> {incidencia.provincia}
                        </span>

                        <span>
                            <strong>Municipio:</strong> {incidencia.municipio}
                        </span>

                        <span>
                            <strong>Comunidad:</strong> {incidencia.comunidad}
                        </span>
                    </div>

                    {/* Selector accesible para actualizar el estado operativo mediante PATCH /api/incidencias/:id/estado */}
                    <div className="incidencia-acciones">
                        <label
                            className="control-estado-grupo"
                            htmlFor={`estado-${incidencia.id}`}
                        >
                            Estado:

                            <select
                                id={`estado-${incidencia.id}`}
                                className="select-estado"
                                value={incidencia.estado}
                                onChange={(e) =>
                                    onCambiarEstado(
                                        incidencia.id,
                                        e.target.value
                                    )
                                }
                            >
                                <option value="pendiente">Pendiente</option>
                                <option value="en_proceso">En proceso</option>
                                <option value="atendida">Atendida</option>
                                <option value="cerrada">Cerrada</option>
                            </select>
                        </label>
                    </div>
                </article>
            ))}
        </div>
    );
}

// Exporta el componente IncidentsList para reutilizarlo en Inicio y Registro.
export default IncidentsList;
