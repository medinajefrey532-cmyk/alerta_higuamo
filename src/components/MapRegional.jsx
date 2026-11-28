
// Importa hooks de React para el ciclo de vida del mapa, referencias al DOM y filtro activo.
import { useEffect, useRef, useState } from 'react';
// Importa la librería Leaflet y su hoja de estilos para renderizar el mapa interactivo.
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Coordenadas centrales aproximadas de la Región Higuamo para centrar el mapa al iniciar.
const CENTRO_HIGUAMO = [18.72, -69.45];

// Componente geoespacial que dibuja incidencias (rojo/ámbar) y refugios (verde) sobre OpenStreetMap.
function MapRegional({ incidencias, refugios }) {
    // Referencia al div contenedor donde Leaflet monta el mapa.
    const contenedorRef = useRef(null);
    // Referencia a la instancia del mapa Leaflet para limpiarla al desmontar.
    const mapaRef = useRef(null);
    // Referencia al grupo de capas donde se agregan y limpian los marcadores dinámicos.
    const capaRef = useRef(null);

    // Estado del filtro visual: 'todos', 'incidencias' o 'refugios'.
    const [filtro, setFiltro] = useState('todos');

    // Crear el mapa una sola vez y destruirlo al desmontar el componente
    useEffect(() => {
        if (!contenedorRef.current || mapaRef.current) return;

        const mapa = L.map(contenedorRef.current, {
            center: CENTRO_HIGUAMO,
            zoom: 10,
            zoomControl: true,
            scrollWheelZoom: true
        });

        // Consumo de API externa de mapas (OpenStreetMap): Leaflet solicita los mosaicos PNG según subdominio {s}, zoom {z} y coordenadas {x}/{y}.
        L.tileLayer(
            'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
            {
                maxZoom: 18,
                attribution: '© OpenStreetMap'
            }
        ).addTo(mapa);

        mapaRef.current = mapa;
        capaRef.current = L.layerGroup().addTo(mapa);

        const timer = setTimeout(() => {
            mapa.invalidateSize();
        }, 200);

        return () => {
            clearTimeout(timer);
            mapa.remove();
            mapaRef.current = null;
            capaRef.current = null;
        };
    }, []);

    // Actualizar marcadores cuando cambian las incidencias o refugios
    useEffect(() => {
        const mapa = mapaRef.current;
        const capa = capaRef.current;

        if (!mapa || !capa) return;

        capa.clearLayers();

        if (filtro === 'todos' || filtro === 'incidencias') {
            incidencias.forEach((inc) => {
                const coords = inc.coordenadas;

                if (
                    !coords ||
                    !Number.isFinite(Number(coords.lat)) ||
                    !Number.isFinite(Number(coords.lng))
                ) return;

                const alta = inc.prioridad === 'alta';
                const color = alta ? '#D9381E' : '#F59E0B';

                const marcador = L.circleMarker(
                    [Number(coords.lat), Number(coords.lng)],
                    {
                        radius: alta ? 11 : 9,
                        fillColor: color,
                        color: '#FFFFFF',
                        weight: 2,
                        fillOpacity: 0.9
                    }
                );

                // Crear el popup con nodos de texto para evitar inyectar HTML
                const popup = document.createElement('div');
                popup.className = 'mapa-popup';

                const titulo = document.createElement('strong');
                titulo.textContent = `${inc.id} - ${inc.titulo}`;

                const ubicacion = document.createElement('p');
                ubicacion.textContent =
                    `${inc.comunidad}, ${inc.municipio}, ${inc.provincia}`;

                const estado = document.createElement('p');
                estado.textContent =
                    `Estado: ${inc.estado} | Prioridad: ${inc.prioridad}`;

                popup.append(titulo, ubicacion, estado);
                marcador.bindPopup(popup);

                marcador.addTo(capa);
            });
        }

        if (filtro === 'todos' || filtro === 'refugios') {
            refugios.forEach((ref) => {
                const coords = ref.coordenadas;

                if (
                    !coords ||
                    !Number.isFinite(Number(coords.lat)) ||
                    !Number.isFinite(Number(coords.lng))
                ) return;

                const marcador = L.circleMarker(
                    [Number(coords.lat), Number(coords.lng)],
                    {
                        radius: 10,
                        fillColor: '#2E7D32',
                        color: '#FFFFFF',
                        weight: 2,
                        fillOpacity: 0.95
                    }
                );

                const popup = document.createElement('div');

                const titulo = document.createElement('strong');
                titulo.textContent = `${ref.id} - ${ref.nombre}`;

                const ubicacion = document.createElement('p');
                ubicacion.textContent =
                    `${ref.direccion}, ${ref.provincia}`;

                const capacidad = document.createElement('p');
                capacidad.textContent =
                    `Plazas disponibles: ${ref.espaciosDisponibles} de ${ref.capacidadTotal}`;

                popup.append(titulo, ubicacion, capacidad);
                marcador.bindPopup(popup);

                marcador.addTo(capa);
            });
        }
    }, [incidencias, refugios, filtro]);

    // Cambia suavemente la vista del mapa (flyTo) hacia la provincia seleccionada, consultando nuevos cuadrantes a OpenStreetMap si cambia el zoom.
    function enfocarRegion(region) {
        const mapa = mapaRef.current;
        if (!mapa) return;

        const regiones = {
            toda: { centro: CENTRO_HIGUAMO, zoom: 10 },
            spm: { centro: [18.4552, -69.3148], zoom: 13 },
            hato: { centro: [18.7628, -69.2568], zoom: 12 },
            monte: { centro: [18.8090, -69.7850], zoom: 12 }
        };

        const seleccion = regiones[region];

        if (seleccion) {
            mapa.flyTo(seleccion.centro, seleccion.zoom);
        }
    }

    return (
        <section className="card">
            <h2>Mapa Regional de Emergencias</h2>

            <p>
                Visualización geográfica de incidencias y refugios
                de la Región Higuamo.
            </p>

            <div className="mapa-controles">
                <label htmlFor="filtro-mapa">Mostrar:</label>

                <select
                    id="filtro-mapa"
                    value={filtro}
                    onChange={(e) => setFiltro(e.target.value)}
                >
                    <option value="todos">Todos los puntos</option>
                    <option value="incidencias">Incidencias</option>
                    <option value="refugios">Refugios</option>
                </select>

                <button onClick={() => enfocarRegion('toda')}>
                    Toda la región
                </button>

                <button onClick={() => enfocarRegion('spm')}>
                    San Pedro
                </button>

                <button onClick={() => enfocarRegion('hato')}>
                    Hato Mayor
                </button>

                <button onClick={() => enfocarRegion('monte')}>
                    Monte Plata
                </button>
            </div>

            <div
                ref={contenedorRef}
                className="mapa-regional"
                role="region"
                aria-label="Mapa interactivo de incidencias y refugios"
            />

            <div className="mapa-leyenda">
                <span>🔴 Incidencias de prioridad alta</span>
                <span>🟠 Incidencias de prioridad media o baja</span>
                <span>🟢 Refugios</span>
            </div>
        </section>
    );
}

export default MapRegional;
