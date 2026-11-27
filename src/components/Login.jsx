// Importa el hook useState de React para manejar el estado local del formulario de acceso.
import { useState } from 'react';

// Define la clave de acceso predeterminada del sistema institucional para proteger la web desplegada.
const CLAVE_PREDETERMINADA = 'higuamo2026';

// Define el componente funcional Login que recibe la función onIniciarSesion desde App.jsx.
function Login({ onIniciarSesion }) {
    // Estado local para almacenar la contraseña escrita por el usuario en el input.
    const [clave, setClave] = useState('');
    // Estado booleano para alternar entre ocultar o mostrar los caracteres de la contraseña.
    const [mostrarClave, setMostrarClave] = useState(false);
    // Estado para guardar el mensaje de error si el usuario envía una contraseña incorrecta.
    const [error, setError] = useState('');

    // Función manejadora que se ejecuta al enviar el formulario de inicio de sesión.
    function manejarSubmit(evento) {
        // Evita que el navegador recargue la página al enviar el formulario HTML.
        evento.preventDefault();

        // Verifica que el campo no esté vacío eliminando espacios al inicio y al final.
        if (!clave.trim()) {
            // Muestra un mensaje de advertencia accesible si no se escribió ninguna clave.
            setError('Por favor, ingrese la clave de acceso institucional.');
            return;
        }

        // Compara la clave ingresada contra la contraseña predeterminada del sistema.
        if (clave.trim() !== CLAVE_PREDETERMINADA) {
            // Informa al usuario que la contraseña no coincide sin recargar la vista.
            setError('Clave de acceso incorrecta. Verifique e intente nuevamente.');
            return;
        }

        // Limpia cualquier mensaje de error previo antes de conceder el acceso.
        setError('');
        // Llama al callback del componente padre (App.jsx) para desbloquear la aplicación.
        onIniciarSesion();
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
                    <button type="submit" className="btn-primario login-boton">
                        Ingresar al Sistema
                    </button>
                </form>
            </section>
        </main>
    );
}

// Exporta el componente Login para importarlo en App.jsx.
export default Login;
