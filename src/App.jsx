
// ==========================================================================
// COMPONENTE RAÍZ DE LA APLICACIÓN SPA — ALERTA HIGUAMO
// Controla el acceso (Login), la navegación entre secciones y la comunicación con la API
// ==========================================================================

// Importa hooks de React para manejar efectos secundarios y estados globales.
import { useEffect, useState } from 'react';

// Importa los componentes modulares de la interfaz.
import Header from './components/Header';
import StatCard from './components/StatCard';
import IncidentsList from './components/IncidentsList';
import ReportForm from './components/ReportForm';
import SearchIncident from './components/SearchIncident';
import DataState from './components/DataState';
import MapRegional from './components/MapRegional';
import ResourceManagement from './components/ResourceManagement';
import RefugeManagement from './components/RefugeManagement';
import Login from './components/Login';

// Importa la capa de servicio que realiza las llamadas fetch() a la API REST.
import { api } from './services/api';

// Componente principal de la aplicación.
function App() {
    // Estado de autenticación persistido en sessionStorage para proteger el acceso en la web.
    const [autenticado, setAutenticado] = useState(
        () => sessionStorage.getItem('alerta_higuamo_auth') === 'true'
    );
    // Estado que controla qué pestaña/sección de la SPA está activa en pantalla.
    const [seccionActiva, setSeccionActiva] = useState('inicio');

    // Estados globales con los datos descargados desde PostgreSQL a través de la API.
    const [incidencias, setIncidencias] = useState([]);
    const [estadisticas, setEstadisticas] = useState(null);
    const [refugios, setRefugios] = useState([]);
    const [recursos, setRecursos] = useState([]);

    // Estados de carga y error para las peticiones iniciales.
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Estados de carga específicos para el formulario de reporte y el buscador por código.
    const [registrando, setRegistrando] = useState(false);
    const [consultando, setConsultando] = useState(false);

    // Estados para mostrar el resultado o error de una consulta individual por ID.
    const [resultadoConsulta, setResultadoConsulta] = useState(null);
    const [errorConsulta, setErrorConsulta] = useState('');

    // Mensaje de confirmación o alerta mostrado tras acciones del usuario.
    const [mensaje, setMensaje] = useState('');

    // Cargar los datos iniciales de la API
    async function cargarDatos() {
        try {
            setLoading(true);
            setError('');

            const [
                respuestaIncidencias,
                respuestaEstadisticas,
                respuestaRefugios,
                respuestaRecursos
            ] = await Promise.all([
                api.obtenerIncidencias(),
                api.obtenerEstadisticas(),
                api.obtenerRefugios(),
                api.obtenerRecursos()
            ]);

            setIncidencias(respuestaIncidencias.data || []);
            setEstadisticas(respuestaEstadisticas.metricas);
            setRefugios(respuestaRefugios.data || []);
            setRecursos(respuestaRecursos.data || []);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

        // Actualizar las estadísticas desde la API
    async function cargarEstadisticas() {
        try {
            const respuesta = await api.obtenerEstadisticas();
            setEstadisticas(respuesta.metricas);
        } catch (err) {
            setError(err.message);
        }
    }

    // Efecto que dispara la carga inicial de datos solo cuando el usuario está autenticado.
    useEffect(() => {
        if (autenticado) {
            cargarDatos();
        }
    }, [autenticado]);

    // Guarda la sesión en sessionStorage y desbloquea la interfaz principal.
    function iniciarSesion() {
        sessionStorage.setItem('alerta_higuamo_auth', 'true');
        setAutenticado(true);
    }

    // Limpia la sesión almacenada y regresa inmediatamente a la pantalla de Login.
    function cerrarSesion() {
        sessionStorage.removeItem('alerta_higuamo_auth');
        setAutenticado(false);
        setSeccionActiva('inicio');
        setMensaje('');
    }

    // Registrar una emergencia
    async function registrarIncidencia(datos) {
        try {
            setRegistrando(true);
            setMensaje('');

            const respuesta = await api.crearIncidencia(datos);

            setMensaje(
                `Emergencia registrada correctamente. Código asignado: ${respuesta.data.id}`
            );

            // Actualizar las listas sin recargar la página
            await cargarDatos();

            return true;

        } catch (err) {
            setMensaje(err.message);
            return false;

        } finally {
            setRegistrando(false);
        }
    }

    // Consultar una emergencia mediante su código
    async function buscarIncidencia(codigo) {
        try {
            setConsultando(true);
            setErrorConsulta('');
            setResultadoConsulta(null);

            const respuesta = await api.obtenerIncidencia(codigo);

            setResultadoConsulta(respuesta.data);

        } catch (err) {
            setErrorConsulta(err.message);

        } finally {
            setConsultando(false);
        }
    }

    // Cambiar el estado operativo de una emergencia
    async function cambiarEstado(id, nuevoEstado) {
        try {
            await api.actualizarEstado(id, nuevoEstado);

            setIncidencias((anteriores) =>
                anteriores.map((incidencia) =>
                    incidencia.id === id
                        ? { ...incidencia, estado: nuevoEstado }
                        : incidencia
                )
            );

            // Actualizar estadísticas y otras listas desde el servidor
            const respuesta = await api.obtenerEstadisticas();
            setEstadisticas(respuesta.metricas);

        } catch (err) {
            setError(err.message);
            await cargarDatos();
        }
    }


    function renderizarSeccion() {
        switch (seccionActiva) {

            // ==========================================
            // INICIO
            // ==========================================
            case 'inicio':
                return (
                    <>
                        <section className="hero-institucional">
                            <span class="hero-tag">Centro de Operaciones y Respuesta Inmediata</span>
                            <h2>Sistema Centralizado de Alerta y Coordinación de Emergencias</h2>
                            <p>Plataforma para el registro oportuno de incidencias, priorización de casos críticos, asignación de brigadas de rescate y monitoreo de albergues e insumos en las provincias de San Pedro de Macorís, Hato Mayor y Monte Plata.</p>
                        </section>

                        <DataState
                            loading={loading}
                            error={error}
                            empty={!estadisticas}
                        >
                            <section className="metricas-resumen-banner">

                                <StatCard
                                    titulo="Total de incidencias"
                                    valor={estadisticas?.incidencias?.total ?? 0}
                                    name="metrica-box"
                                />

                                <StatCard
                                    titulo="Emergencias activas"
                                    valor={estadisticas?.incidencias?.activas ?? 0}
                                    name="metrica-box metrica-alerta"
                                />

                                <StatCard
                                    titulo="Refugios disponibles"
                                    valor={estadisticas?.refugios?.espaciosDisponibles ?? 0}
                                    name="metrica-box metrica-rescate"
                                    descripcion="Espacios libres"
                                />

                                <StatCard
                                    titulo="Personas Afectadas"
                                    valor={estadisticas?.incidencias?.totalAfectadosEstimados ?? 0}
                                    name="metrica-box metrica-prevencion"
                                />

                            </section>
                        </DataState>

                        <section className="card">
                            <h2>Acciones principales</h2>

                            <div className="acciones-principales-grid">

                                <article className="accion-card accion-reporte">
                                    <h3>Reportar una emergencia</h3>

                                    <p>
                                        Registra inundaciones, derrumbes,
                                        personas atrapadas y otras situaciones
                                        de emergencia.
                                    </p>

                                    <button
                                        className="btn btn-emergencia"
                                        onClick={() => setSeccionActiva('reportar')}
                                    >
                                        Registrar emergencia
                                    </button>
                                </article>

                                <article className="accion-card accion-consulta">
                                    <h3>Consultar un reporte</h3>

                                    <p>
                                        Consulta el estado de una emergencia
                                        utilizando su código de seguimiento.
                                    </p>

                                    <button
                                        className="btn btn-primario"
                                        onClick={() => setSeccionActiva('consultar')}
                                    >
                                        Consultar reporte
                                    </button>
                                </article>

                            </div>
                        </section>

                        <section className="card">
                            <h2>Incidencias activas en la Región Higuamo</h2>

                            <DataState
                                loading={loading}
                                error={error}
                                empty={incidencias.filter(
                                    incidencia => incidencia.estado !== 'cerrada'
                                ).length === 0}
                            >
                                <IncidentsList
                                    incidencias={incidencias.filter(
                                        incidencia => incidencia.estado !== 'cerrada'
                                    )}
                                    onCambiarEstado={cambiarEstado}
                                />
                            </DataState>
                        </section>
                    </>
                );

            // ==========================================
            // REGISTRO GENERAL
            // ==========================================
            case 'registro':
                return (
                    <section className="card">
                        <h2>Registro General de Incidencias</h2>

                        <p>
                            Historial de las emergencias registradas
                            en la Región Higuamo.
                        </p>

                        <DataState
                            loading={loading}
                            error={error}
                            empty={incidencias.length === 0}
                        >
                            <IncidentsList
                                incidencias={incidencias}
                                onCambiarEstado={cambiarEstado}
                            />
                        </DataState>
                    </section>
                );

            // ==========================================
            // REPORTAR EMERGENCIA
            // ==========================================
            case 'reportar':
                return (
                    <>
                        {mensaje && (
                            <p role="status" aria-live="polite">
                                {mensaje}
                            </p>
                        )}

                        <ReportForm
                            onRegistrar={registrarIncidencia}
                            loading={registrando}
                        />
                    </>
                );

            // ==========================================
            // CONSULTAR EMERGENCIA
            // ==========================================
            case 'consultar':
                return (
                    <SearchIncident
                        onBuscar={buscarIncidencia}
                        loading={consultando}
                        resultado={resultadoConsulta}
                        error={errorConsulta}
                    />
                );

            // ==========================================
            // MAPA REGIONAL
            // ==========================================
            case 'mapa':
                return (
                    <MapRegional
                        incidencias={incidencias}
                        refugios={refugios}
                    />
                );

            // ==========================================
            // ADMINISTRACIÓN DE REFUGIOS
            // ==========================================
            case 'refugios':
                return (
                    <RefugeManagement
                        onActualizarEstadisticas={cargarEstadisticas}
                    />
                );

            // ==========================================
            // ADMINISTRACIÓN DE RECURSOS
            // ==========================================
            case 'recursos':
                return (
                    <ResourceManagement
                        onActualizarEstadisticas={cargarEstadisticas}
                    />
                );

            default:
                return (
                    <section className="card">
                        <h2>Sección no encontrada</h2>

                        <p>
                            La sección solicitada no existe.
                        </p>

                        <button
                            className="btn btn-primario"
                            onClick={() => setSeccionActiva('inicio')}
                        >
                            Volver al inicio
                        </button>
                    </section>
                );
        }
    }


    // Si el usuario aún no ha iniciado sesión, muestra únicamente la pantalla de Login institucional.
    if (!autenticado) {
        return <Login onIniciarSesion={iniciarSesion} />;
    }

    // Renderiza la estructura completa de la SPA: cabecera, sección activa y pie de página.
    return (
        <>
            <Header
                seccionActiva={seccionActiva}
                cambiarSeccion={(seccion) => {
                    setSeccionActiva(seccion);
                    setMensaje('');
                }}
                onCerrarSesion={cerrarSesion}
            />

            <main className="contenedor">
                {renderizarSeccion()}
            </main>

            <footer>
                <p>
                    <strong>ComunidadAlerta Higuamo</strong> —
                    San Pedro de Macorís • Hato Mayor • Monte Plata
                </p>

                <p>
                    © 2026 Plataforma de Gestión y Coordinación de Emergencias
                </p>
            </footer>
        </>
    );
}

export default App;
