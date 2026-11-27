// Importa useState para controlar todos los campos del formulario de reporte ciudadano.
import { useState } from 'react';

// Componente controlado que valida y envía nuevos reportes de emergencia mediante POST /api/incidencias.
function ReportForm({ onRegistrar, loading }) {
    // Estado inicial con todos los campos requeridos y opcionales del reporte.
    const [formulario, setFormulario] = useState({
        titulo: '',
        descripcion: '',
        tipo: '',
        provincia: '',
        municipio: '',
        comunidad: '',
        prioridad: 'media',
        afectadosEstimados: 0,
        reportadoPor: {
            nombre: '',
            contacto: ''
        }
    });

    // Estado para mostrar mensajes de validación local antes de enviar a la API.
    const [errorLocal, setErrorLocal] = useState('');

    // Actualiza dinámicamente el campo modificado; si pertenece a reportadoPor, actualiza el objeto anidado.
    function manejarCambio(e) {
        const { name, value } = e.target;

        // Limpia el aviso local en cuanto el usuario corrige cualquier campo.
        if (errorLocal) setErrorLocal('');

        // Los campos 'nombre' y 'contacto' viven dentro de formulario.reportadoPor.
        if (name === 'nombre' || name === 'contacto') {
            setFormulario((anterior) => ({
                ...anterior,
                reportadoPor: {
                    ...anterior.reportadoPor,
                    [name]: value
                }
            }));
            return;
        }

        // Actualiza los campos de primer nivel del formulario.
        setFormulario((anterior) => ({
            ...anterior,
            [name]: value
        }));
    }

    // Valida coherencia local, envía los datos limpios a App.jsx y reinicia el formulario si todo salió bien.
    async function manejarEnvio(e) {
        e.preventDefault();

        const tituloLimpio = formulario.titulo.trim();
        const municipioLimpio = formulario.municipio.trim();
        const comunidadLimpia = formulario.comunidad.trim();
        const nombreLimpio = formulario.reportadoPor.nombre.trim();
        const contactoLimpio = formulario.reportadoPor.contacto.trim();
        const afectados = Math.max(0, Math.trunc(Number(formulario.afectadosEstimados) || 0));

        if (tituloLimpio.length < 5) {
            setErrorLocal('El título de la emergencia debe tener al menos 5 caracteres.');
            return;
        }

        if (!formulario.tipo || !formulario.provincia || !municipioLimpio || !comunidadLimpia) {
            setErrorLocal('Completa el tipo, la provincia, el municipio y la comunidad sin dejar espacios vacíos.');
            return;
        }

        if (!contactoLimpio || !nombreLimpio) {
            setErrorLocal('Ingresa el nombre y el contacto de la persona que reporta.');
            return;
        }

        setErrorLocal('');

        const registrado = await onRegistrar({
            ...formulario,
            titulo: tituloLimpio,
            descripcion: formulario.descripcion.trim(),
            municipio: municipioLimpio,
            comunidad: comunidadLimpia,
            afectadosEstimados: afectados,
            reportadoPor: {
                nombre: nombreLimpio,
                contacto: contactoLimpio
            }
        });

        if (registrado) {
            setFormulario({
                titulo: '',
                descripcion: '',
                tipo: '',
                provincia: '',
                municipio: '',
                comunidad: '',
                prioridad: 'media',
                afectadosEstimados: 0,
                reportadoPor: {
                    nombre: '',
                    contacto: ''
                }
            });
        }
    }

    return (
        <section className="card card-alerta">
            <h2>Formulario de Reporte de Emergencia</h2>

            <p>
                Completa los datos para alertar a los equipos de socorro
                de la Región Higuamo.
            </p>

            <form
                className="formulario-emergencia"
                onSubmit={manejarEnvio}
            >
                <div className="form-grupo">
                    <label htmlFor="titulo">Título de la emergencia *</label>

                    <input
                        id="titulo"
                        name="titulo"
                        value={formulario.titulo}
                        onChange={manejarCambio}
                        minLength="5"
                        required
                        placeholder="Ej: Inundación en calle principal"
                    />
                </div>

                <div className="form-row">
                    <div className="form-grupo">
                        <label htmlFor="tipo">Tipo de emergencia *</label>

                        <select
                            id="tipo"
                            name="tipo"
                            value={formulario.tipo}
                            onChange={manejarCambio}
                            required
                        >
                            <option value="">Seleccionar tipo</option>
                            <option value="inundacion">Inundación</option>
                            <option value="deslizamiento">Deslizamiento</option>
                            <option value="carretera_bloqueada">
                                Carretera bloqueada
                            </option>
                            <option value="comunidad_aislada">
                                Comunidad aislada
                            </option>
                            <option value="necesidad_suministros">
                                Necesidad de suministros
                            </option>
                            <option value="colapso_estructura">
                                Colapso de estructura
                            </option>
                            <option value="otro">Otro</option>
                        </select>
                    </div>

                    <div className="form-grupo">
                        <label htmlFor="provincia">Provincia *</label>

                        <select
                            id="provincia"
                            name="provincia"
                            value={formulario.provincia}
                            onChange={manejarCambio}
                            required
                        >
                            <option value="">Seleccionar provincia</option>
                            <option value="San Pedro de Macorís">
                                San Pedro de Macorís
                            </option>
                            <option value="Hato Mayor">Hato Mayor</option>
                            <option value="Monte Plata">Monte Plata</option>
                        </select>
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-grupo">
                        <label htmlFor="municipio">Municipio *</label>

                        <input
                            id="municipio"
                            name="municipio"
                            value={formulario.municipio}
                            onChange={manejarCambio}
                            required
                            placeholder="Ej: Consuelo, Sabana de la Mar, Bayaguana..."
                        />
                    </div>

                    <div className="form-grupo">
                        <label htmlFor="comunidad">
                            Comunidad, sector o calle *
                        </label>

                        <input
                            id="comunidad"
                            name="comunidad"
                            value={formulario.comunidad}
                            onChange={manejarCambio}
                            required
                            placeholder="Ej: Barrio Blanco, Sector El Puerto, Km 15"
                        />
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-grupo">
                        <label htmlFor="prioridad">Gravedad</label>

                        <select
                            id="prioridad"
                            name="prioridad"
                            value={formulario.prioridad}
                            onChange={manejarCambio}
                        >
                            <option value="alta">Alta (Vidas en peligro inmediato o personas incomunicadas)</option>
                            <option value="media">Media (Viviendas o caminos anegados sin peligro vital inminente)</option>
                            <option value="baja">Baja (Riesgo menor o daño preventivo)</option>
                        </select>
                    </div>

                    <div className="form-grupo">
                        <label htmlFor="afectadosEstimados">
                            Personas afectadas
                        </label>

                        <input
                            id="afectadosEstimados"
                            name="afectadosEstimados"
                            type="number"
                            min="0"
                            value={formulario.afectadosEstimados}
                            onChange={manejarCambio}
                        />
                    </div>
                </div>

                <div className="form-grupo">
                    <label htmlFor="descripcion">Descripción</label>

                    <textarea
                        id="descripcion"
                        name="descripcion"
                        rows="4"
                        value={formulario.descripcion}
                        onChange={manejarCambio}
                        placeholder="Describe los accesos bloqueados, familias afectadas, presencia de niños o ancianos que requieran rescate..."
                    />
                </div>

                <div className="form-row">
                    <div className="form-grupo">
                        <label htmlFor="contacto">Contacto*</label>

                        <input
                            id="contacto"
                            name="contacto"
                            value={formulario.reportadoPor.contacto}
                            onChange={manejarCambio}
                            required
                            placeholder="Ej: 809-555-0423"
                        />
                    </div>

                    <div className="form-grupo">
                        <label htmlFor="nombre">
                            Nombre *
                        </label>

                        <input
                            id="nombre"
                            name="nombre"
                            value={formulario.reportadoPor.nombre}
                            onChange={manejarCambio}
                            required
                            placeholder="Introduczca su nombre"
                        />
                    </div>
                </div>

                {errorLocal && (
                    <p role="alert" className="mensaje-error">
                        {errorLocal}
                    </p>
                )}

                <button
                    type="submit"
                    className="btn btn-emergencia btn-grande"
                    disabled={loading}
                >
                    {loading ? 'Registrando...' : 'Registrar emergencia'}
                </button>
            </form>
        </section>
    );
}

export default ReportForm;
