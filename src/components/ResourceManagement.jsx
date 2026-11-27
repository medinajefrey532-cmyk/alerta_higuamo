
// Importa hooks de React, el cliente HTTP de la API y el componente de estados de carga/error.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import DataState from './DataState';

// Valores iniciales para el formulario de registro de un nuevo recurso humanitario.
const FORMULARIO_INICIAL = {
    nombre: '',
    categoria: '',
    unidad: '',
    cantidadTotal: 1,
    provincia: '',
    ubicacionAlmacen: '',
    responsable: ''
};

// Catálogo oficial de las tres provincias de la Región Higuamo para los selectores.
const PROVINCIAS = [
    'San Pedro de Macorís',
    'Hato Mayor',
    'Monte Plata'
];

// Componente de inventario y despacho: administra suministros y los vincula a incidencias activas.
function ResourceManagement({ onActualizarEstadisticas }) {
    // Estados de listas principales (recursos e incidencias), formularios y despachos por tarjeta.
    const [recursos, setRecursos] = useState([]);
    const [incidencias, setIncidencias] = useState([]);

    const [formulario, setFormulario] = useState(FORMULARIO_INICIAL);
    const [editando, setEditando] = useState(null);
    const [despachos, setDespachos] = useState({});

    // Estados de control de interfaz: modal de alta, carga inicial, guardado y mensajes de retroalimentación.
    const [mostrarFormulario, setMostrarFormulario] = useState(false);
    const [loading, setLoading] = useState(true);
    const [guardando, setGuardando] = useState(false);

    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');

    // Descarga en paralelo el inventario de recursos y el listado de incidencias desde la API.
    const cargarDatos = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const [resRecursos, resIncidencias] = await Promise.all([
                api.obtenerRecursos(),
                api.obtenerIncidencias()
            ]);

            setRecursos(resRecursos.data || []);
            setIncidencias(resIncidencias.data || []);
        } catch (err) {
            setError(err.message || 'No fue posible cargar los recursos.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        cargarDatos();
    }, [cargarDatos]);

    const actualizarDatosRelacionados = async () => {
        await cargarDatos();

        if (onActualizarEstadisticas) {
            await onActualizarEstadisticas();
        }
    };

    function cambiarCampo(e) {
        const { name, value } = e.target;

        setFormulario(actual => ({
            ...actual,
            [name]: value
        }));
    }

    function cambiarDespacho(id, campo, valor) {
        setDespachos(actuales => ({
            ...actuales,
            [id]: {
                ...actuales[id],
                [campo]: valor
            }
        }));
    }

    function iniciarEdicion(recurso) {
        setEditando({
            id: recurso.id,
            nombre: recurso.nombre || '',
            categoria: recurso.categoria || 'otros',
            unidad: recurso.unidad || '',
            cantidadTotal: recurso.cantidadTotal ?? 0,
            cantidadEntregada: recurso.cantidadEntregada ?? 0,
            provincia: recurso.provincia || '',
            ubicacionAlmacen: recurso.ubicacionAlmacen || '',
            responsable: recurso.responsable || ''
        });

        setMostrarFormulario(false);
        setMensaje('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    async function registrarRecurso(e) {
        e.preventDefault();

        const cantidad = Number(formulario.cantidadTotal);

        if (!Number.isInteger(cantidad) || cantidad <= 0) {
            setMensaje('La cantidad total debe ser un entero mayor que cero.');
            return;
        }

        try {
            setGuardando(true);
            setMensaje('');

            const datos = {
                nombre: formulario.nombre.trim(),
                categoria: formulario.categoria,
                unidad: formulario.unidad.trim(),
                cantidadTotal: cantidad,
                provincia: formulario.provincia,
                ubicacionAlmacen: formulario.ubicacionAlmacen.trim(),
                responsable: formulario.responsable.trim()
            };

            const respuesta = await api.crearRecurso(datos);

            setMensaje(
                `${respuesta.mensaje || 'Recurso registrado correctamente.'} ${
                    respuesta.data?.id
                        ? `Código: ${respuesta.data.id}`
                        : ''
                }`
            );

            setFormulario({ ...FORMULARIO_INICIAL });
            setMostrarFormulario(false);

            await actualizarDatosRelacionados();
        } catch (err) {
            setMensaje(err.message || 'No fue posible registrar el recurso.');
        } finally {
            setGuardando(false);
        }
    }

    async function guardarEdicion(e) {
        e.preventDefault();

        if (!editando) return;

        if (editando.nombre.trim().length < 3) {
            setMensaje('El nombre debe tener al menos tres caracteres.');
            return;
        }

        if (!editando.unidad.trim()) {
            setMensaje('La unidad de medida es obligatoria.');
            return;
        }

        const cantidadTotal = Number(editando.cantidadTotal);
        const cantidadEntregada = Number(editando.cantidadEntregada || 0);
        if (!Number.isInteger(cantidadTotal) || cantidadTotal < 0) {
            setMensaje('La cantidad total debe ser un número entero mayor o igual a cero.');
            return;
        }

        if (cantidadTotal < cantidadEntregada) {
            setMensaje(`La cantidad total no puede ser menor que lo ya entregado (${cantidadEntregada}).`);
            return;
        }

        try {
            setGuardando(true);
            setMensaje('');

            const datos = {
                nombre: editando.nombre.trim(),
                categoria: editando.categoria,
                unidad: editando.unidad.trim(),
                cantidadTotal,
                provincia: editando.provincia,
                ubicacionAlmacen: editando.ubicacionAlmacen.trim(),
                responsable: editando.responsable.trim()
            };

            const respuesta = await api.actualizarRecurso(
                editando.id,
                datos
            );

            setMensaje(
                respuesta.mensaje || 'Recurso actualizado correctamente.'
            );

            setEditando(null);
            await actualizarDatosRelacionados();
        } catch (err) {
            setMensaje(err.message || 'No fue posible actualizar el recurso.');
        } finally {
            setGuardando(false);
        }
    }

    async function despacharRecurso(recurso) {
        const datos = despachos[recurso.id] || {};
        const cantidad = Number(datos.cantidad);
        const incidenciaId = datos.incidenciaId;

        if (!Number.isInteger(cantidad) || cantidad <= 0) {
            setMensaje('La cantidad debe ser un entero mayor que cero.');
            return;
        }

        if (cantidad > Number(recurso.cantidadDisponible)) {
            setMensaje('No hay suficiente inventario disponible.');
            return;
        }

        if (!incidenciaId) {
            setMensaje('Selecciona una incidencia de destino.');
            return;
        }

        if (incidencias.length === 0) {
            setMensaje('No existen incidencias activas para el despacho.');
            return;
        }

        try {
            setGuardando(true);
            setMensaje('');

            const respuesta = await api.despacharRecurso(recurso.id, {
                cantidadEntregar: cantidad,
                incidenciaId,
                usuario: 'Encargado de Recursos'
            });

            setMensaje(
                respuesta.mensaje || 'Despacho registrado correctamente.'
            );

            setDespachos(actuales => ({
                ...actuales,
                [recurso.id]: {
                    cantidad: '',
                    incidenciaId: ''
                }
            }));

            await actualizarDatosRelacionados();
        } catch (err) {
            setMensaje(err.message || 'No fue posible realizar el despacho.');
        } finally {
            setGuardando(false);
        }
    }

    async function eliminarRecurso(recurso) {
        const confirmar = window.confirm(
            `¿Eliminar el recurso ${recurso.nombre} (${recurso.id})?`
        );

        if (!confirmar) return;

        try {
            setGuardando(true);
            setMensaje('');

            const respuesta = await api.eliminarRecurso(recurso.id);

            setMensaje(
                respuesta.mensaje || 'Recurso eliminado correctamente.'
            );

            await actualizarDatosRelacionados();
        } catch (err) {
            setMensaje(err.message || 'No fue posible eliminar el recurso.');
        } finally {
            setGuardando(false);
        }
    }

    const historial = useMemo(() => {
        return recursos
            .flatMap(recurso =>
                (recurso.historialEntregas || []).map(entrega => ({
                    ...entrega,
                    recursoNombre: recurso.nombre,
                    recursoId: recurso.id
                }))
            )
            .sort(
                (a, b) =>
                    new Date(b.fecha).getTime() -
                    new Date(a.fecha).getTime()
            );
    }, [recursos]);

    return (
        <section className="card">
            <div className="gestion-titulo">
                <div>
                    <h2>Administración de Recursos</h2>
                    <p>
                        Inventario, suministros y despacho de emergencias.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn btn-primario"
                    onClick={() => {
                        setMostrarFormulario(actual => !actual);
                        setMensaje('');
                    }}
                    disabled={guardando}
                >
                    {mostrarFormulario ? 'Cancelar' : '+ Registrar recurso'}
                </button>
            </div>

            {mensaje && (
                <p
                    role="status"
                    aria-live="polite"
                    className="mensaje-operacion"
                >
                    {mensaje}
                </p>
            )}

            {error && (
                <div role="alert" className="mensaje-operacion">
                    {error}
                    <button
                        type="button"
                        className="btn btn-outline"
                        onClick={cargarDatos}
                    >
                        Reintentar
                    </button>
                </div>
            )}

            {mostrarFormulario && (
                <form
                    className="formulario-emergencia"
                    onSubmit={registrarRecurso}
                >
                    <h3>Registrar nuevo recurso</h3>

                    <div className="form-row">
                        <div className="form-grupo">
                            <label htmlFor="rec-nombre">Nombre *</label>
                            <input
                                id="rec-nombre"
                                name="nombre"
                                value={formulario.nombre}
                                onChange={cambiarCampo}
                                minLength="3"
                                required
                            />
                        </div>

                        <div className="form-grupo">
                            <label htmlFor="rec-categoria">Categoría *</label>
                            <select
                                id="rec-categoria"
                                name="categoria"
                                value={formulario.categoria}
                                onChange={cambiarCampo}
                                required
                            >
                                <option value="">Seleccionar</option>
                                <option value="agua">Agua</option>
                                <option value="alimentos">Alimentos</option>
                                <option value="salud">Salud</option>
                                <option value="vehiculos_rescate">
                                    Vehículos de rescate
                                </option>
                                <option value="otros">Otros</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-grupo">
                            <label htmlFor="rec-unidad">Unidad *</label>
                            <input
                                id="rec-unidad"
                                name="unidad"
                                value={formulario.unidad}
                                onChange={cambiarCampo}
                                required
                            />
                        </div>

                        <div className="form-grupo">
                            <label htmlFor="rec-cantidad">
                                Cantidad total *
                            </label>
                            <input
                                id="rec-cantidad"
                                name="cantidadTotal"
                                type="number"
                                min="1"
                                step="1"
                                value={formulario.cantidadTotal}
                                onChange={cambiarCampo}
                                required
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-grupo">
                            <label htmlFor="rec-provincia">Provincia *</label>
                            <select
                                id="rec-provincia"
                                name="provincia"
                                value={formulario.provincia}
                                onChange={cambiarCampo}
                                required
                            >
                                <option value="">Seleccionar provincia</option>
                                {PROVINCIAS.map(provincia => (
                                    <option key={provincia} value={provincia}>
                                        {provincia}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-grupo">
                            <label htmlFor="rec-almacen">
                                Ubicación del almacén
                            </label>
                            <input
                                id="rec-almacen"
                                name="ubicacionAlmacen"
                                value={formulario.ubicacionAlmacen}
                                onChange={cambiarCampo}
                            />
                        </div>
                    </div>

                    <div className="form-grupo">
                        <label htmlFor="rec-responsable">Responsable</label>
                        <input
                            id="rec-responsable"
                            name="responsable"
                            value={formulario.responsable}
                            onChange={cambiarCampo}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={guardando}
                        className="btn btn-primario"
                    >
                        {guardando ? 'Guardando...' : 'Guardar recurso'}
                    </button>
                </form>
            )}

            {editando && (
                <form
                    className="formulario-emergencia"
                    onSubmit={guardarEdicion}
                >
                    <h3>Editar recurso: {editando.id}</h3>

                    <div className="form-row">
                        <div className="form-grupo">
                            <label htmlFor="editar-rec-nombre">Nombre *</label>
                            <input
                                id="editar-rec-nombre"
                                value={editando.nombre}
                                onChange={e =>
                                    setEditando(actual => ({
                                        ...actual,
                                        nombre: e.target.value
                                    }))
                                }
                                minLength="3"
                                required
                            />
                        </div>

                        <div className="form-grupo">
                            <label htmlFor="editar-rec-categoria">
                                Categoría *
                            </label>
                            <select
                                id="editar-rec-categoria"
                                value={editando.categoria}
                                onChange={e =>
                                    setEditando(actual => ({
                                        ...actual,
                                        categoria: e.target.value
                                    }))
                                }
                                required
                            >
                                <option value="agua">Agua</option>
                                <option value="alimentos">Alimentos</option>
                                <option value="salud">Salud</option>
                                <option value="vehiculos_rescate">
                                    Vehículos de rescate
                                </option>
                                <option value="otros">Otros</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-grupo">
                            <label htmlFor="editar-rec-unidad">Unidad *</label>
                            <input
                                id="editar-rec-unidad"
                                value={editando.unidad}
                                onChange={e =>
                                    setEditando(actual => ({
                                        ...actual,
                                        unidad: e.target.value
                                    }))
                                }
                                required
                            />
                        </div>

                        <div className="form-grupo">
                            <label htmlFor="editar-rec-provincia">
                                Provincia *
                            </label>
                            <select
                                id="editar-rec-provincia"
                                value={editando.provincia}
                                onChange={e =>
                                    setEditando(actual => ({
                                        ...actual,
                                        provincia: e.target.value
                                    }))
                                }
                                required
                            >
                                {PROVINCIAS.map(provincia => (
                                    <option key={provincia} value={provincia}>
                                        {provincia}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-grupo">
                            <label htmlFor="editar-rec-cantidad">
                                Cantidad total * (entregado: {editando.cantidadEntregada})
                            </label>
                            <input
                                id="editar-rec-cantidad"
                                type="number"
                                min={editando.cantidadEntregada || 0}
                                step="1"
                                value={editando.cantidadTotal}
                                onChange={e =>
                                    setEditando(actual => ({
                                        ...actual,
                                        cantidadTotal: e.target.value
                                    }))
                                }
                                required
                            />
                        </div>

                        <div className="form-grupo">
                            <label htmlFor="editar-rec-almacen">
                                Ubicación del almacén
                            </label>
                            <input
                                id="editar-rec-almacen"
                                value={editando.ubicacionAlmacen}
                                onChange={e =>
                                    setEditando(actual => ({
                                        ...actual,
                                        ubicacionAlmacen: e.target.value
                                    }))
                                }
                            />
                        </div>
                    </div>

                    <div className="form-grupo">
                        <label htmlFor="editar-rec-responsable">
                            Responsable
                        </label>
                        <input
                            id="editar-rec-responsable"
                            value={editando.responsable}
                            onChange={e =>
                                setEditando(actual => ({
                                    ...actual,
                                    responsable: e.target.value
                                }))
                            }
                        />
                    </div>

                    <div className="refugio-acciones-footer">
                        <button
                            type="submit"
                            className="btn btn-primario"
                            disabled={guardando}
                        >
                            {guardando ? 'Guardando...' : 'Guardar cambios'}
                        </button>

                        <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => setEditando(null)}
                            disabled={guardando}
                        >
                            Cancelar
                        </button>
                    </div>
                </form>
            )}

            <DataState
                loading={loading}
                error=""
                empty={recursos.length === 0}
            >
                <div className="lista-recursos-grid">
                    {recursos.map(recurso => {
                        const despacho = despachos[recurso.id] || {};

                        return (
                            <article
                                className="tarjeta-recurso"
                                key={recurso.id}
                            >
                                <div className="recurso-header">
                                    <h3>{recurso.nombre}</h3>
                                    <span className="badge badge-categoria">
                                        {recurso.categoria}
                                    </span>
                                </div>

                                <p><strong>Código:</strong> {recurso.id}</p>
                                <p>
                                    <strong>Almacén:</strong>{' '}
                                    {recurso.ubicacionAlmacen || 'No especificado'}
                                </p>
                                <p>
                                    <strong>Provincia:</strong>{' '}
                                    {recurso.provincia}
                                </p>
                                <p>
                                    <strong>Responsable:</strong>{' '}
                                    {recurso.responsable || 'No asignado'}
                                </p>

                                <div className="recurso-metricas-grid">
                                    <div className="metrica-col">
                                        <span className="col-label">Total</span>
                                        <span className="col-val">
                                            {recurso.cantidadTotal}
                                        </span>
                                    </div>

                                    <div className="metrica-col disponible">
                                        <span className="col-label">
                                            Disponible
                                        </span>
                                        <span className="col-val">
                                            {recurso.cantidadDisponible}
                                        </span>
                                    </div>

                                    <div className="metrica-col entregado">
                                        <span className="col-label">
                                            Entregado
                                        </span>
                                        <span className="col-val">
                                            {recurso.cantidadEntregada}
                                        </span>
                                    </div>
                                </div>

                                <div className="recurso-despacho-box">
                                    <h4>Despachar a una emergencia</h4>

                                    <label htmlFor={`cantidad-${recurso.id}`}>
                                        Cantidad ({recurso.unidad})
                                    </label>

                                    <input
                                        id={`cantidad-${recurso.id}`}
                                        type="number"
                                        min="1"
                                        max={recurso.cantidadDisponible}
                                        step="1"
                                        value={despacho.cantidad || ''}
                                        placeholder={`Cantidad a enviar (${recurso.unidad})`}
                                        onChange={e =>
                                            cambiarDespacho(
                                                recurso.id,
                                                'cantidad',
                                                e.target.value
                                            )
                                        }
                                    />

                                    <label htmlFor={`incidencia-${recurso.id}`}>
                                        Incidencia de destino
                                    </label>

                                    <select
                                        id={`incidencia-${recurso.id}`}
                                        value={despacho.incidenciaId || ''}
                                        onChange={e =>
                                            cambiarDespacho(
                                                recurso.id,
                                                'incidenciaId',
                                                e.target.value
                                            )
                                        }
                                    >
                                        <option value="">
                                            Seleccionar emergencia
                                        </option>

                                        {incidencias.map(inc => (
                                            <option key={inc.id} value={inc.id}>
                                                {inc.id} — {inc.comunidad} ({inc.provincia})
                                            </option>
                                        ))}
                                    </select>

                                    <button
                                        type="button"
                                        className="btn btn-primario"
                                        disabled={
                                            guardando ||
                                            Number(recurso.cantidadDisponible) <= 0 ||
                                            incidencias.length === 0
                                        }
                                        onClick={() => despacharRecurso(recurso)}
                                    >
                                        Confirmar despacho
                                    </button>

                                    {incidencias.length === 0 && (
                                        <small>
                                            No hay incidencias activas disponibles.
                                        </small>
                                    )}
                                </div>

                                <div className="refugio-acciones-footer">
                                    <button
                                        type="button"
                                        className="btn btn-outline"
                                        disabled={guardando}
                                        onClick={() => iniciarEdicion(recurso)}
                                    >
                                        Editar recurso
                                    </button>

                                    <button
                                        type="button"
                                        className="btn btn-peligro"
                                        disabled={guardando}
                                        onClick={() => eliminarRecurso(recurso)}
                                    >
                                        Eliminar recurso
                                    </button>
                                </div>

                                <details>
                                    <summary>Historial de entregas</summary>

                                    {(recurso.historialEntregas || []).length === 0 ? (
                                        <p>Sin entregas registradas.</p>
                                    ) : (
                                        <ul>
                                            {recurso.historialEntregas.map((entrega, i) => (
                                                <li key={`${entrega.fecha}-${i}`}>
                                                    {new Date(entrega.fecha).toLocaleString()}
                                                    {' — '}
                                                    {entrega.cantidad} {entrega.unidad}
                                                    {' — '}
                                                    {entrega.destino}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </details>
                            </article>
                        );
                    })}
                </div>
            </DataState>

            <section className="card">
                <h3>Historial regional de despachos</h3>

                {historial.length === 0 ? (
                    <p>No hay despachos registrados.</p>
                ) : (
                    <div className="tabla-despachos-wrapper">
                        <table className="tabla-despachos">
                            <thead>
                                <tr>
                                    <th>Fecha</th>
                                    <th>Recurso</th>
                                    <th>Cantidad</th>
                                    <th>Destino</th>
                                </tr>
                            </thead>

                            <tbody>
                                {historial.map((entrega, i) => (
                                    <tr
                                        key={`${entrega.recursoId}-${entrega.fecha}-${i}`}
                                    >
                                        <td>
                                            {new Date(entrega.fecha).toLocaleString()}
                                        </td>
                                        <td>{entrega.recursoNombre}</td>
                                        <td>
                                            {entrega.cantidad} {entrega.unidad}
                                        </td>
                                        <td>{entrega.destino}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </section>
    );
}

export default ResourceManagement;
