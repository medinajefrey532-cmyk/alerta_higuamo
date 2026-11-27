// Define el componente de cabecera institucional; recibe la sección activa, el cambiador de vista y el cierre de sesión.
function Header({ seccionActiva, cambiarSeccion, onCerrarSesion }) {
    // Arreglo con las pestañas de navegación principal de la SPA.
    const enlaces = [
        { id: 'inicio', texto: 'Inicio' },
        { id: 'reportar', texto: 'Reportar Emergencia' },
        { id: 'consultar', texto: 'Consultar Estado' },
        { id: 'registro', texto: 'Registro' },
        { id: 'mapa', texto: 'Mapa Regional' },
        { id: 'refugios', texto: 'Refugios' },
        { id: 'recursos', texto: 'Recursos' }
    ];

    // Renderiza la barra superior fija con el logotipo, el menú de pestañas y el botón de salida.
    return (
        // Etiqueta semántica header con identificador institucional.
        <header id="encabezado-principal">
            {/* Contenedor centrado que alinea el logotipo y la barra de navegación */}
            <div className="encabezado-contenido">

                {/* Enlace del logotipo que redirige a la vista de inicio sin recargar la página */}
                <a
                    href="#inicio"
                    className="logo-enlace"
                    onClick={(e) => {
                        e.preventDefault();
                        cambiarSeccion('inicio');
                    }}
                >
                    {/* Imagen oficial del logotipo de Alerta Higuamo */}
                    <img
                        src="/imagenes/logo.png"
                        alt="Logo de Alerta Higuamo"
                        className="logo"
                    />

                    {/* Título principal y subtítulo con las tres provincias de la Región Higuamo */}
                    <div className="logo-texto">
                        <h1>Alerta Higuamo</h1>
                        <p>
                            Región Higuamo • San Pedro • Hato Mayor • Monte Plata
                        </p>
                    </div>
                </a>

                {/* Barra de navegación accesible con etiqueta ARIA descriptiva */}
                <nav className="menu" aria-label="Navegación principal">
                    {/* Itera cada enlace para generar un botón de navegación dinámico */}
                    {enlaces.map((enlace) => {
                        // Determina si es el botón de reporte para resaltarlo con el estilo rojo de emergencia.
                        const esReportar = enlace.id === 'reportar';
                        // Comprueba si esta pestaña coincide con la sección actualmente visible.
                        const isActive = seccionActiva === enlace.id;

                        return (
                            <button
                                key={enlace.id}
                                type="button"
                                className={`nav-link ${
                                    isActive ? 'active' : ''
                                } ${esReportar ? 'btn-nav-alerta' : ''}`}
                                aria-current={isActive ? 'page' : undefined}
                                onClick={() => cambiarSeccion(enlace.id)}
                            >
                                {enlace.texto}
                            </button>
                        );
                    })}

                    {/* Botón para bloquear nuevamente la aplicación y volver a la pantalla de Login */}
                    {onCerrarSesion && (
                        <button
                            type="button"
                            className="btn-cerrar-sesion"
                            onClick={onCerrarSesion}
                        >
                            Salir
                        </button>
                    )}
                </nav>

            </div>
        </header>
    );
}

// Exporta el componente Header para usarlo en App.jsx.
export default Header;