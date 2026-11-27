// Componente reutilizable de tarjeta de métrica; recibe título, valor, descripción y clase CSS por props.
function StatCard({ titulo, valor, descripcion, name }) {
    return (
        // Etiqueta semántica article con la clase visual correspondiente (ej. azul, rojo, verde, ámbar).
        <article className={name}>
            {/* Muestra el número de la métrica o 0 si todavía no hay valor */}
            <div className="metrica-num">
                {valor ?? 0}
            </div>

            {/* Muestra el título descriptivo de la métrica */}
            <div className="metrica-txt">
                {titulo}
            </div>

            {/* Si se recibe una descripción adicional, la renderiza debajo del título */}
            {descripcion && (
                <p>{descripcion}</p>
            )}
        </article>
    );
}

// Exporta StatCard para usarlo en el tablero principal de App.jsx.
export default StatCard;
