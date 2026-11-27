// ==========================================================================
// PUNTO DE ENTRADA DEL FRONTEND REACT — ALERTA HIGUAMO
// Monta el componente raíz <App /> dentro del elemento #root de index.html
// ==========================================================================

// Importa la librería principal de React.
import React from 'react';
// Importa ReactDOM para renderizar el árbol de componentes en el navegador.
import ReactDOM from 'react-dom/client';

// Importa el componente raíz de la aplicación.
import App from './App';
// Importa la hoja de estilos global institucional.
import './styles.css';

// Selecciona el div #root del HTML y renderiza la aplicación dentro de StrictMode.
ReactDOM.createRoot(
    document.getElementById('root')
).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
