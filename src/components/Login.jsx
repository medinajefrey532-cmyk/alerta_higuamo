// Importa el hook useState de React para manejar el estado local del formulario de acceso.
import { useState } from 'react';
// Importa el cliente de la API para validar la clave directamente contra PostgreSQL/Supabase.
import { api } from '../services/api';

// Define el componente funcional Login que recibe la función onIniciarSesion desde App.jsx.
function Login({ onIniciarSesion }) {
    // Estado local para almacenar la contraseña escrita por el usuario en el input.
    const [clave, setClave] = useState('');
    // Estado booleano para alternar entre ocultar o mostrar los caracteres de la contraseña.
    const [mostrarClave, setMostrarClave] = useState(false);
    // Estado booleano que indica si se está esperando respuesta del servidor.
    const [verificando, setVerificando] = useState(false);
    // Estado para guardar el mensaje de error si la API rechaza la contraseña o falla la conexión.
    const [error, setError] = useState('');

    // Función manejadora asíncrona que envía la clave a POST /api/auth/login para validarla en Supabase.
    async function manejarSubmit(evento) {
        // Evita que el navegador recargue la página al enviar el formulario HTML.
        evento.preventDefault();

        // Verifica que el campo no esté vacío eliminando espacios al inicio y al final.
        if (!clave.trim()) {
            // Muestra un mensaje de advertencia accesible si no se escribió ninguna clave.
            setError('Por favor, ingrese la clave de acceso institucional.');
            return;
        }

        try {
            // Activa el indicador de carga y limpia errores anteriores.
            setVerificando(true);
            setError('');

            // Envía la clave al backend Express para verificarla en la tabla usuarios_acceso de Supabase.
            await api.iniciarSesion(clave.trim());

            // Si la API respondió HTTP 200, llama al callback de App.jsx para desbloquear la aplicación.
            onIniciarSesion();
        } catch (err) {
            // Muestra el mensaje de error devuelto por la API (ej. clave incorrecta).
            setError(err.message || 'No fue posible validar el acceso.');
        } finally {
            // Desactiva el estado de carga al finalizar la petición.
            setVerificando(false);
        }
    }

    // Renderiza la tarjeta institucional centrada con el logotipo, formulario y controles accesibles.
    return (
        // Contenedor principal a pantalla completa centrado vertical y horizontalmente.
        <main className="login-pantalla" aria-label="Acceso al sistema Alerta Higuamo">
            {/* Tarjeta principal del formulario con estilo institucional */}
            <section className="login-tarjeta">
                {/* Franja superior azul marino con el logo y el nombre de la plataforma */}
                <div className="login-encabezado">
                    <img
                        src="/imagenes/logo.png"
                        alt="Logo de Alerta Higuamo"
                        className="login-logo"
                    />
                    <div>
                        <h1 className="login-titulo">Alerta Higuamo</h1>
                        <p className="login-subtitulo">
                            Centro de Operaciones de Emergencia • Región Higuamo
                        </p>
                    </div>
                </div>

                {/* Cuerpo del formulario de acceso */}
                <form className="login-formulario" onSubmit={manejarSubmit} noValidate>
                    {/* Texto informativo que indica que el panel es de acceso restringido */}
                    <p className="login-descripcion">
                        Ingrese la clave de acceso autorizada para consultar y gestionar incidencias,
                        refugios y suministros de la Región Higuamo.
                    </p>

                    {/* Grupo de campo controlado para la contraseña */}
                    <div className="login-campo">
                        {/* Etiqueta asociada al input mediante htmlFor para cumplir accesibilidad */}
                        <label htmlFor="login-clave" className="login-label">
                            Clave de acceso
                        </label>

                        {/* Contenedor flexible que alinea el input y el botón de mostrar/ocultar */}
                        <div className="login-input-grupo">
                            <input
                                id="login-clave"
                                type={mostrarClave ? 'text' : 'password'}
                                className="login-input"
                                value={clave}
                                onChange={(e) => {
                                    // Actualiza el estado de la clave en cada pulsación de tecla.
                                    setClave(e.target.value);
                                    // Limpia el error en cuanto el usuario vuelve a escribir.
                                    if (error) setError('');
                                }}
                                placeholder="Ingrese la clave institucional"
                                autoComplete="current-password"
                                disabled={verificando}
                                autoFocus
                            />
                            {/* Botón secundario para alternar visibilidad de la contraseña */}
                            <button
                                type="button"
                                className="login-toggle"
                                onClick={() => setMostrarClave((prev) => !prev)}
                                aria-label={mostrarClave ? 'Ocultar clave' : 'Mostrar clave'}
                            >
                                {mostrarClave ? 'Ocultar' : 'Ver'}
                            </button>
                        </div>
                    </div>

                    {/* Muestra la alerta de error con role="alert" solo cuando existe un fallo */}
                    {error && (
                        <div className="login-error" role="alert">
                            {error}
                        </div>
                    )}

                    {/* Botón principal de envío con el color azul marino institucional */}
                    <button
                        type="submit"
                        className="btn-primario login-boton"
                        disabled={verificando}
                    >
                        {verificando ? 'Verificando acceso...' : 'Ingresar al Sistema'}
                    </button>
                </form>
            </section>
        </main>
    );
}

// Exporta el componente Login para importarlo en App.jsx.
export default Login;
