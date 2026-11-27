
// Importa hooks de React, el cliente HTTP de la API y el componente de estados de carga/error.
import { useEffect, useState } from 'react';
import { api } from '../services/api';
import DataState from './DataState';

// Plantilla vacía para reiniciar el formulario de registro de un nuevo albergue.
const FORM_INICIAL = {
    nombre: '',
    provincia: '',
    municipio: '',
    direccion: '',
    capacidadTotal: 1,
    encargadoNombre: '',
    encargadoTelefono: ''
};

// Componente de gestión de refugios: lista albergues, registra nuevos, ajusta ocupación (+/-) y muestra historial.
function RefugeManagement({ onActualizarEstadisticas }) {
    // Estados principales para almacenar la lista de refugios, carga, errores y avisos al usuario.
    const [refugios, setRefugios] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');

    // Estados para controlar la visibilidad y los datos del formulario de creación.
    const [mostrarFormulario, setMostrarFormulario] = useState(false);
    const [formulario, setFormulario] = useState(FORM_INICIAL);

    // Estados para variaciones de cupo por refugio, modal de historial y modal de edición.
    const [variaciones, setVariaciones] = useState({});
    const [historialActivo, setHistorialActivo] = useState(null);
    const [editando, setEditando] = useState(null);

    // Consulta todos los refugios desde GET /api/refugios y actualiza el estado local.
    async function cargarRefugios() {
        try {
            setLoading(true);
            setError('');

            const respuesta = await api.obtenerRefugios();
            setRefugios(respuesta.data || []);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    // Carga los refugios automáticamente la primera vez que se monta la vista.
    useEffect(() => {
        cargarRefugios();
    }, []);

    // Actualiza el estado del formulario controlado cuando el usuario escribe en un campo.
    function cambiarFormulario(e) {
        setFormulario(actual => ({
            ...actual,
            [e.target.name]: e.target.value
        }));
    }

    // Envía un nuevo refugio a POST /api/refugios y refresca tanto la lista como las estadísticas globales.
    async function registrarRefugio(e) {
        e.preventDefault();

        const nombre = formulario.nombre.trim();
        const municipio = formulario.municipio.trim();
        const direccion = formulario.direccion.trim();
        const capacidadTotal = Number(formulario.capacidadTotal);

        if (nombre.length < 3 || !formulario.provincia || !municipio || !direccion) {
            setMensaje('Completa nombre (mínimo 3 caracteres), provincia, municipio y dirección.');
            return;
        }

        if (!Number.isInteger(capacidadTotal) || capacidadTotal <= 0) {
            setMensaje('La capacidad máxima debe ser un número entero mayor que cero.');
            return;
        }

        try {
            const respuesta = await api.crearRefugio({
                nombre,
                provincia: formulario.provincia,
                municipio,
                direccion,
                capacidadTotal,
                encargado: {
                    nombre: formulario.encargadoNombre.trim() || 'Por asignar',
                    telefono: formulario.encargadoTelefono.trim() || 'No provisto'
                }
            });

            setMensaje(
                `${respuesta.mensaje} Código: ${respuesta.data.id}`
            );

            setFormulario(FORM_INICIAL);
            setMostrarFormulario(false);

            await cargarRefugios();
            await onActualizarEstadisticas?.();

        } catch (err) {
            setMensaje(err.message);
        }
    }

    // Valida la variación (+ ingreso / - egreso) y la envía a PATCH /api/refugios/:id/capacidad.
    async function registrarVariacion(refugio) {
        const variacion = Number(variaciones[refugio.id]);

        if (!Number.isInteger(variacion) || variacion === 0) {
            setMensaje('La variación debe ser un número entero diferente de cero.');
            return;
        }

        try {
            const respuesta = await api.actualizarCapacidadRefugio(
                refugio.id,
                variacion
            );

            setMensaje(respuesta.mensaje);

            setVariaciones(actual => ({
                ...actual,
                [refugio.id]: ''
            }));

            await cargarRefugios();
            await onActualizarEstadisticas?.();

        } catch (err) {
            setMensaje(err.message);
        }
    }

    async function consultarHistorial(id) {
        try {
            const respuesta = await api.obtenerRefugio(id);
            setHistorialActivo(respuesta.data);
        } catch (err) {
            setMensaje(err.message);
        }
    }

    async function guardarEdicion(e) {
        e.preventDefault();

        const capacidadTotal = Number(editando.capacidadTotal);
        const espaciosOcupados = Number(editando.espaciosOcupados);

        if (!editando.nombre.trim() || !editando.municipio.trim() || !editando.direccion.trim()) {
            setMensaje('Nombre, municipio y dirección no pueden quedar vacíos.');
            return;
        }

        if (!Number.isInteger(capacidadTotal) || capacidadTotal <= 0 || !Number.isInteger(espaciosOcupados) || espaciosOcupados < 0) {
            setMensaje('La capacidad y los espacios ocupados deben ser números enteros válidos.');
            return;
        }

        if (espaciosOcupados > capacidadTotal) {
            setMensaje('Las personas alojadas no pueden superar la capacidad total del refugio.');
            return;
        }

        try {
            const respuesta = await api.actualizarRefugio(editando.id, {
                nombre: editando.nombre.trim(),
                provincia: editando.provincia,
                municipio: editando.municipio.trim(),
                direccion: editando.direccion.trim(),
                capacidadTotal,
                espaciosOcupados,
                encargado: {
                    nombre: editando.encargado?.nombre?.trim() || 'Por asignar',
                    telefono: editando.encargado?.telefono?.trim() || 'No provisto'
                }
            });

            setMensaje(respuesta.mensaje);
            setEditando(null);

            await cargarRefugios();
            await onActualizarEstadisticas?.();

        } catch (err) {
            setMensaje(err.message);
        }
    }

    async function eliminarRefugio(refugio) {
        if (!window.confirm(`¿Eliminar ${refugio.nombre} (${refugio.id})?`)) {
            return;
        }

        try {
            const respuesta = await api.eliminarRefugio(refugio.id);

            setMensaje(respuesta.mensaje);
            await cargarRefugios();
            await onActualizarEstadisticas?.();

        } catch (err) {
            setMensaje(err.message);
        }
    }

    return (
        <section className="card">
            <div className="gestion-titulo">
                <div>
                    <h2>Administración de Refugios</h2>
                    <p>Control de capacidad, ocupación y movimientos.</p>
                </div>

                <button
                    type="button"
                    className="btn btn-primario"
                    onClick={() => setMostrarFormulario(!mostrarFormulario)}
                >
                    {mostrarFormulario ? 'Cancelar' : '+ Registrar refugio'}
                </button>
            </div>

            {mensaje && (
                <p role="status" aria-live="polite" className="mensaje-operacion">
                    {mensaje}
                </p>
            )}

            {mostrarFormulario && (
                <form
                    className="formulario-emergencia"
                    onSubmit={registrarRefugio}
                >
                    <h3>Registrar nuevo refugio</h3>

                    <div className="form-row">
                        <div className="form-grupo">
                            <label htmlFor="ref-nombre">Nombre *</label>
                            <input
                                id="ref-nombre"
                                name="nombre"
                                value={formulario.nombre}
                                onChange={cambiarFormulario}
                                minLength="3"
                                required
                            />
                        </div>

                        <div className="form-grupo">
                            <label htmlFor="ref-provincia">Provincia *</label>
                            <select
                                id="ref-provincia"
                                name="provincia"
                                value={formulario.provincia}
                                onChange={cambiarFormulario}
                                required
                            >
                                <option value="">Seleccionar</option>
                                <option>San Pedro de Macorís</option>
                                <option>Hato Mayor</option>
                                <option>Monte Plata</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-grupo">
                            <label htmlFor="ref-municipio">Municipio *</label>
                            <input
                                id="ref-municipio"
                                name="municipio"
                                value={formulario.municipio}
                                onChange={cambiarFormulario}
                                required
                            />
                        </div>

                        <div className="form-grupo">
                            <label htmlFor="ref-direccion">Dirección *</label>
                            <input
                                id="ref-direccion"
                                name="direccion"
                                value={formulario.direccion}
                                onChange={cambiarFormulario}
                                required
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-grupo">
                            <label htmlFor="ref-capacidad">Capacidad máxima *</label>
                            <input
                                id="ref-capacidad"
                                name="capacidadTotal"
                                type="number"
                                min="1"
                                value={formulario.capacidadTotal}
                                onChange={cambiarFormulario}
                                required
                            />
                        </div>

                        <div className="form-grupo">
                            <label htmlFor="ref-encargado">Encargado</label>
                            <input
                                id="ref-encargado"
                                name="encargadoNombre"
                                value={formulario.encargadoNombre}
                                onChange={cambiarFormulario}
                            />
                        </div>
                    </div>

                    <div className="form-grupo">
                        <label htmlFor="ref-telefono">Teléfono del encargado</label>
                        <input
                            id="ref-telefono"
                            name="encargadoTelefono"
                            value={formulario.encargadoTelefono}
                            onChange={cambiarFormulario}
                        />
                    </div>

                    <button className="btn btn-primario">
                        Registrar refugio
                    </button>
                </form>
            )}

            <DataState
                loading={loading}
                error={error}
                empty={refugios.length === 0}
            >
                <div className="lista-refugios-grid">
                    {refugios.map(refugio => {
                        const porcentaje = refugio.capacidadTotal > 0
                            ? Math.round(
                                refugio.espaciosOcupados /
                                refugio.capacidadTotal * 100
                            )
                            : 0;

                        return (
                            <article
                                className="tarjeta-refugio"
                                key={refugio.id}
                            >
                                <div className="refugio-header">
                                    <h3>{refugio.nombre}</h3>
                                    <span className={`badge badge-${refugio.estado}`}>
                                        {refugio.estado}
                                    </span>
                                </div>

                                <p><strong>Código:</strong> {refugio.id}</p>
                                <p>{refugio.provincia} — {refugio.municipio}</p>
                                <p>{refugio.direccion}</p>

                                <p>
                                    <strong>Encargado:</strong>{' '}
                                    {refugio.encargado?.nombre || 'Por asignar'}
                                </p>

                                <p>
                                    <strong>Teléfono:</strong>{' '}
                                    {refugio.encargado?.telefono || 'No provisto'}
                                </p>

                                <div className="refugio-ocupacion-actual">
                                    <strong>
                                        {refugio.espaciosOcupados}
                                        {' / '}
                                        {refugio.capacidadTotal} personas
                                    </strong>
                                    <span>
                                        {refugio.espaciosDisponibles} plazas libres
                                    </span>
                                </div>

                                <div
                                    className="barra-progreso"
                                    role="progressbar"
                                    aria-label={`Ocupación de ${refugio.nombre}`}
                                    aria-valuenow={porcentaje}
                                    aria-valuemin="0"
                                    aria-valuemax="100"
                                >
                                    <div
                                        className="barra-relleno"
                                        style={{
                                            width: `${porcentaje}%`,
                                            backgroundColor: porcentaje > 85
                                                ? 'var(--rojo-emergencia)'
                                                : 'var(--verde-rescate)'
                                        }}
                                    />
                                </div>

                                <p>Ocupación: {porcentaje}%</p>

                                <div className="refugio-actualizar-bloque">
                                    <label htmlFor={`variacion-${refugio.id}`}>
                                        Ingreso (+) o egreso (-) de personas
                                    </label>

                                    <input
                                        id={`variacion-${refugio.id}`}
                                        type="number"
                                        step="1"
                                        value={variaciones[refugio.id] || ''}
                                        onChange={(e) =>
                                            setVariaciones(actual => ({
                                                ...actual,
                                                [refugio.id]: e.target.value
                                            }))
                                        }
                                        placeholder="Ejemplo: 10 o -5"
                                    />

                                    <button
                                        type="button"
                                        className="btn btn-primario"
                                        onClick={() => registrarVariacion(refugio)}
                                    >
                                        Registrar movimiento
                                    </button>
                                </div>

                                <div className="refugio-acciones-footer">
                                    <button
                                        type="button"
                                        className="btn btn-outline"
                                        onClick={() => consultarHistorial(refugio.id)}
                                    >
                                        Ver historial
                                    </button>

                                    <button
                                        type="button"
                                        className="btn btn-outline"
                                        onClick={() => setEditando({
                                            ...refugio,
                                            encargado: {
                                                nombre: refugio.encargado?.nombre || '',
                                                telefono: refugio.encargado?.telefono || ''
                                            }
                                        })}
                                    >
                                        Editar
                                    </button>

                                    <button
                                        type="button"
                                        className="btn btn-peligro"
                                        onClick={() => eliminarRefugio(refugio)}
                                    >
                                        Eliminar
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </DataState>

            {editando && (
                <form className="formulario-emergencia" onSubmit={guardarEdicion}>
                    <h3>Editar refugio: {editando.id}</h3>

                    {[
                        ['nombre', 'Nombre'],
                        ['municipio', 'Municipio'],
                        ['direccion', 'Dirección'],
                        ['capacidadTotal', 'Capacidad total'],
                        ['espaciosOcupados', 'Personas alojadas']
                    ].map(([campo, etiqueta]) => (
                        <div className="form-grupo" key={campo}>
                            <label htmlFor={`editar-ref-${campo}`}>
                                {etiqueta}
                            </label>

                            <input
                                id={`editar-ref-${campo}`}
                                type={
                                    ['capacidadTotal', 'espaciosOcupados']
                                        .includes(campo) ? 'number' : 'text'
                                }
                                min={
                                    ['capacidadTotal', 'espaciosOcupados']
                                        .includes(campo) ? '0' : undefined
                                }
                                value={editando[campo] ?? ''}
                                onChange={e =>
                                    setEditando(actual => ({
                                        ...actual,
                                        [campo]: e.target.value
                                    }))
                                }
                                required
                            />
                        </div>
                    ))}

                    <label htmlFor="editar-ref-provincia">Provincia</label>
                    <select
                        id="editar-ref-provincia"
                        value={editando.provincia}
                        onChange={e =>
                            setEditando(actual => ({
                                ...actual,
                                provincia: e.target.value
                            }))
                        }
                    >
                        <option>San Pedro de Macorís</option>
                        <option>Hato Mayor</option>
                        <option>Monte Plata</option>
                    </select>

                    <div className="form-row">
                        <div className="form-grupo">
                            <label htmlFor="editar-encargado">Encargado</label>
                            <input
                                id="editar-encargado"
                                value={editando.encargado.nombre}
                                onChange={e =>
                                    setEditando(actual => ({
                                        ...actual,
                                        encargado: {
                                            ...actual.encargado,
                                            nombre: e.target.value
                                        }
                                    }))
                                }
                            />
                        </div>

                        <div className="form-grupo">
                            <label htmlFor="editar-telefono">Teléfono</label>
                            <input
                                id="editar-telefono"
                                value={editando.encargado.telefono}
                                onChange={e =>
                                    setEditando(actual => ({
                                        ...actual,
                                        encargado: {
                                            ...actual.encargado,
                                            telefono: e.target.value
                                        }
                                    }))
                                }
                            />
                        </div>
                    </div>

                    <button className="btn btn-primario">
                        Guardar cambios
                    </button>

                    <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => setEditando(null)}
                    >
                        Cancelar
                    </button>
                </form>
            )}

            {historialActivo && (
                <section className="card" aria-labelledby="titulo-historial-refugio">
                    <h3 id="titulo-historial-refugio">
                        Historial: {historialActivo.nombre}
                    </h3>

                    <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => setHistorialActivo(null)}
                    >
                        Cerrar historial
                    </button>

                    {!historialActivo.historial?.length ? (
                        <p>No hay movimientos registrados.</p>
                    ) : (
                        <ol className="historial-refugio">
                            {historialActivo.historial.map((movimiento, i) => (
                                <li key={`${movimiento.fecha}-${i}`}>
                                    <strong>
                                        {new Date(movimiento.fecha).toLocaleString()}
                                    </strong>

                                    <p>{movimiento.accion}</p>
                                    <small>Usuario: {movimiento.usuario}</small>
                                </li>
                            ))}
                        </ol>
                    )}
                </section>
            )}
        </section>
    );
}

export default RefugeManagement;
