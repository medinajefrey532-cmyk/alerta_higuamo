
// Importa useState para controlar el código escrito en el buscador.
import { useState } from 'react';

// Componente de consulta ciudadana: permite buscar una emergencia por su código INC-xxx y ver su historial.
function SearchIncident({ onBuscar, loading, resultado, error }) {
    // Estado controlado para el texto ingresado en el campo de búsqueda.
    const [codigo, setCodigo] = useState('');

    // Maneja el envío del formulario evitando la recarga y disparando la consulta a la API.
    function manejarEnvio(e) {
        e.preventDefault();

        if (codigo.trim()) {
            onBuscar(codigo.trim());
        }
    }

    return (
        <section className="card">
            <h2>Consultar estado de una emergencia</h2>

            <p>
                Introduce el código de seguimiento que recibiste al
                registrar tu reporte, por ejemplo INC-001.
            </p>

            <form className="form-busqueda" onSubmit={manejarEnvio}>
                <label htmlFor="codigo-incidencia">
                    Código de reporte
                </label>

                <input
                    id="codigo-incidencia"
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value)}
                    placeholder="Ej: INC-001"
                    required
                />

                <button
                    type="submit"
                    className="btn btn-primario"
                    disabled={loading}
                >
                    {loading ? 'Consultando...' : 'Consultar'}
                </button>
            </form>

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            {resultado && (
                <div className="reporte-detalle-box">
                    {/* Header con título y badge de estado */}
                    <div className="reporte-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                        <h3 style={{ margin: 0, color: 'var(--azul-marino)' }}>{resultado.titulo}</h3>
                        <span className={`badge badge-${resultado.estado}`}>
                            ESTADO: {resultado.estado ? resultado.estado.replace('_', ' ').toUpperCase() : ''}
                        </span>
                    </div>

                    {/* Datos principales */}
                    <p style={{ marginBottom: '6px' }}>
                        <strong>Código de Caso:</strong> <span className="id-destacado">{resultado.id}</span>
                    </p>
                    <p style={{ marginBottom: '6px' }}>
                        <strong>Ubicación:</strong> {resultado.comunidad}, {resultado.municipio}, {resultado.provincia}
                    </p>
                    
                    {resultado.tipo && (
                        <p style={{ marginBottom: '6px' }}>
                            <strong>Tipo de Situación:</strong> {resultado.tipo.replace('_', ' ')}
                        </p>
                    )}

                    {resultado.prioridad && (
                        <p style={{ marginBottom: '6px' }}>
                            <strong>Prioridad Asignada:</strong> <span className={`badge badge-${resultado.prioridad}`}>{resultado.prioridad.toUpperCase()}</span>
                        </p>
                    )}

                    {resultado.fechaReporte && (
                        <p style={{ marginBottom: '6px' }}>
                            <strong>Fecha de Registro:</strong> {new Date(resultado.fechaReporte).toLocaleString()}
                        </p>
                    )}

                    <p style={{ marginBottom: '12px' }}>
                        <strong>Descripción:</strong>{' '}
                        {resultado.descripcion || 'Sin descripción.'}
                    </p>

                    {/* Lista de insumos enviados a esta emergencia en particular */}
                    {resultado.suministrosRecibidos && resultado.suministrosRecibidos.length > 0 && (
                        <div className="modal-suministro-item" style={{ margin: '14px 0' }}>
                            <strong>Suministros humanitarios despachados hacia esta incidencia:</strong>
                            <ul style={{ marginTop: '4px', paddingLeft: '20px' }}>
                                {resultado.suministrosRecibidos.map((s, index) => (
                                    <li key={index}>
                                        {s.cantidad} {s.unidad} de <strong>{s.nombre}</strong> ({new Date(s.fecha).toLocaleTimeString()})
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Bitácora cronológica de acciones registradas por los equipos de rescate */}
                    <h4 style={{ fontSize: '0.95rem', color: 'var(--azul-marino)', marginTop: '16px', marginBottom: '8px' }}>
                        Bitácora de Seguimiento de las Brigadas:
                    </h4>
                    <ul className="linea-tiempo">
                        {(resultado.historial || []).map((h, index) => (
                            <li key={index}>
                                <strong>{new Date(h.fecha).toLocaleTimeString()}:</strong> {h.accion}{' '}
                                <em style={{ color: '#64748B' }}>({h.usuario || 'Sistema'})</em>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    );
}

export default SearchIncident;
