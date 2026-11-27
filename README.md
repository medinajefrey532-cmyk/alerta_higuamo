# Alerta Higuamo — Sistema de Gestión y Respuesta a Emergencias

> **Universidad Autónoma de Santo Domingo (UASD)**  
> **Facultad de Ciencias — Escuela de Informática**  
> **Proyecto Final Integrador**  
>
> **Integrantes del Equipo:**  
> • **Jefrey Encarnación Medina** — Matrícula: **100687695**  
> • **Jomil José Mota** — Matrícula: **100617004**
> 
> • **Felix De los Santos** — Matrícula: **CF3167**
> 
>
> **Región Asignada:** Región Higuamo (**San Pedro de Macorís**, **Hato Mayor** y **Monte Plata**)  
> **Repositorio en GitHub:** [https://github.com/medinajefrey532-cmyk/alerta_higuamo](https://github.com/medinajefrey532-cmyk/alerta_higuamo)  
> **Aplicación Desplegada (Render + Supabase):** [https://alertahiguamo-react.onrender.com](https://alertahiguamo-react.onrender.com)  
> **Verificación de API en vivo:** [https://alertahiguamo-react.onrender.com/api/health](https://alertahiguamo-react.onrender.com/api/health)

---

## 1. Descripción del Problema y Solución

Ante eventos hidrometeorológicos y emergencias comunitarias en la **Región Higuamo**, los ciudadanos y los organismos de socorro (Defensa Civil, COE, Bomberos) necesitan un canal centralizado para reportar incidentes, consultar su estado en tiempo real, monitorear la ocupación de albergues y controlar el despacho de suministros humanitarios.

**Alerta Higuamo** resuelve este problema mediante una aplicación web fullstack con flujo completo:

```text
Usuario → Interfaz React (SPA) → API REST (Express) → Base de Datos PostgreSQL (Supabase) → Respuesta JSON → Actualización dinámica de la interfaz
```

### Acceso a la Aplicación (Login)
Para proteger la plataforma desplegada frente a modificaciones no autorizadas, el sistema incluye una pantalla de acceso institucional (`src/components/Login.jsx`) validada directamente contra PostgreSQL/Supabase mediante `POST /api/auth/login` (tabla `usuarios_acceso`), de modo que la contraseña no queda expuesta en el código fuente del repositorio.

---

## 2. Cumplimiento de Requisitos del Proyecto Final

| Requisito | Estado | Implementación |
| :--- | :---: | :--- |
| **Interfaz desarrollada en React** | Cumplido | SPA con React 19 y Vite 8 (`src/App.jsx`, `src/main.jsx`). |
| **Componentes reutilizables** | Cumplido | 10 componentes modulares en `src/components/`: `Login`, `Header`, `StatCard`, `IncidentsList`, `ReportForm`, `SearchIncident`, `DataState`, `MapRegional`, `RefugeManagement`, `ResourceManagement`. |
| **Formularios funcionales y validación** | Cumplido | Formularios controlados en `Login`, `ReportForm`, `SearchIncident`, `RefugeManagement` y `ResourceManagement` con validación en cliente y middlewares en `api/middlewares/validators.js`. |
| **Consumo de API propia y operaciones CRUD** | Cumplido | Cliente HTTP centralizado en `src/services/api.js` usando `fetch()` para `GET`, `POST`, `PUT`, `PATCH` y `DELETE`. |
| **Manejo de errores y respuestas JSON** | Cumplido | Todas las respuestas usan JSON estructurado (`success`, `mensaje`, `data`, `errores`) y `api/middlewares/errorHandler.js` captura rutas 404 y errores 500. |
| **Base de datos y persistencia** | Cumplido | PostgreSQL en la nube (**Supabase**) con esquema relacional en `base_de_datos/schema.sql` y adaptador transaccional en `base_de_datos/storage.js`. |
| **Diseño responsive y accesibilidad** | Cumplido | CSS3 adaptable a móviles (`src/styles.css`), etiquetas `<label htmlFor>`, atributos `aria-label`, `aria-current`, `role="status"` y `role="alert"`. |
| **Publicación web y documentación** | Cumplido | Desplegado en **Render** conectado a **Supabase**, con 25 pruebas automatizadas (`npm test`) y código comentado bloque a bloque. |

---

## 3. Arquitectura y Estructura del Proyecto

```text
alerta_higuamo/
├── api/                                # Backend Node.js + Express (API REST)
│   ├── config/database.js              # Pool de conexiones PostgreSQL/Supabase con SSL
│   ├── controllers/                    # Lógica CRUD: incidencias, refugios, recursos, estadísticas
│   ├── middlewares/                    # Validaciones de entrada y manejo de errores JSON
│   ├── routes/                         # Enrutadores REST por entidad
│   ├── tests/test-api.js               # Suite con 25 pruebas automatizadas
│   └── app.js                          # Servidor Express (sirve /api/* y frontend dist/)
├── base_de_datos/                      # Persistencia relacional
│   ├── schema.sql                      # Definición de tablas e índices en PostgreSQL
│   ├── storage.js                      # Adaptador transaccional (readData, writeData, generateId)
│   └── *.json                          # Datos semilla iniciales para migración
├── scripts/
│   └── migrate-json-to-postgres.js     # Crea tablas en Supabase e importa datos semilla
├── src/                                # Frontend React + Vite
│   ├── components/                     # 10 componentes modulares reutilizables
│   ├── services/api.js                 # Cliente fetch() hacia la API REST
│   ├── App.jsx                         # Estado global, Login y navegación SPA
│   ├── main.jsx                        # Punto de entrada React
│   └── styles.css                      # Estilos institucionales responsive
├── .env.example                        # Plantilla de variables de entorno
├── package.json                        # Dependencias y scripts (start, dev, build, migrate, test)
├── render.yaml                         # Configuración de despliegue en Render
├── server.js                           # Arranque del servidor HTTP en producción/local
└── vite.config.js                      # Configuración de Vite y proxy /api
```

---

## 4. Endpoints Principales de la API REST

| Recurso | Método | Endpoint | Descripción |
| :--- | :--- | :--- | :--- |
| **Salud** | `GET` | `/api/health` | Verifica operatividad de Express y conexión real a PostgreSQL (`SELECT 1`). |
| **Incidencias** | `GET` | `/api/incidencias` | Lista emergencias con filtros opcionales (`provincia`, `estado`, `prioridad`, `tipo`, `search`, `soloActivas`). |
| **Incidencias** | `GET` | `/api/incidencias/:id` | Consulta una incidencia por código (`INC-001`) con su historial. |
| **Incidencias** | `POST` | `/api/incidencias` | Registra una nueva emergencia validando campos obligatorios. |
| **Incidencias** | `PUT` | `/api/incidencias/:id` | Actualiza completamente los datos de una incidencia. |
| **Incidencias** | `PATCH` | `/api/incidencias/:id/estado` | Cambia el estado (`pendiente`, `en_proceso`, `atendida`, `cerrada`) y registra bitácora. |
| **Incidencias** | `DELETE` | `/api/incidencias/:id` | Elimina una incidencia del registro. |
| **Refugios** | `GET` | `/api/refugios` | Lista albergues oficiales (filtros por `provincia`, `estado`, `soloDisponibles`, `search`). |
| **Refugios** | `GET` | `/api/refugios/:id` | Consulta un refugio y su historial de ocupación. |
| **Refugios** | `POST` | `/api/refugios` | Registra un nuevo refugio. |
| **Refugios** | `PUT` | `/api/refugios/:id` | Actualiza los datos generales de un refugio. |
| **Refugios** | `PATCH` | `/api/refugios/:id/capacidad` | Registra ingresos (`+`) o egresos (`-`) validando cupo disponible. |
| **Refugios** | `DELETE` | `/api/refugios/:id` | Elimina un refugio. |
| **Recursos** | `GET` | `/api/recursos` | Lista el inventario de suministros humanitarios. |
| **Recursos** | `GET` | `/api/recursos/:id` | Consulta un suministro por su código (`REC-001`). |
| **Recursos** | `POST` | `/api/recursos` | Registra un nuevo suministro en almacén. |
| **Recursos** | `PUT` | `/api/recursos/:id` | Actualiza los datos de un recurso. |
| **Recursos** | `PATCH` | `/api/recursos/:id/entrega` | Despacha insumos hacia una comunidad o incidencia vinculada descontando stock. |
| **Recursos** | `DELETE` | `/api/recursos/:id` | Elimina un recurso del inventario. |
| **Estadísticas** | `GET` | `/api/estadisticas` | Consolida métricas en tiempo real de incidencias, refugios y suministros. |

---

## 5. Instalación, Configuración y Ejecución

### Requisitos previos
* **Node.js** 18 o superior (probado en Node 20–24).
* Una base de datos **PostgreSQL** (por ejemplo, **Supabase**).

### Pasos para ejecutar en local

1. **Clonar el repositorio e instalar dependencias:**
   ```bash
   git clone https://github.com/medinajefrey532-cmyk/alerta_higuamo.git
   cd alerta_higuamo
   npm install
   ```

2. **Configurar variables de entorno:**
   Copia `.env.example` a `.env` en la raíz del proyecto y coloca tu cadena de conexión de Supabase/PostgreSQL:
   ```env
   DATABASE_URL=postgresql://postgres.<PROJECT-REF>:<PASSWORD>@aws-0-<REGION>.pooler.supabase.com:5432/postgres
   PGSSL=true
   PORT=3000
   ```

3. **Crear tablas y cargar datos iniciales en Supabase:**
   ```bash
   npm run migrate
   ```

4. **Ejecutar pruebas automatizadas de la API (25 pruebas):**
   ```bash
   npm test
   ```

5. **Compilar el frontend y levantar la aplicación completa:**
   ```bash
   npm run build
   npm start
   ```
   Luego abre `http://localhost:3000` en el navegador.

   *(Opcional para desarrollo con recarga en vivo de Vite: ejecuta `npm start` en una terminal y `npm run dev` en otra, accediendo a `http://localhost:5173`).*

---

## 6. Despliegue en Producción (Render + Supabase)

1. Crear un proyecto en **Supabase** y copiar la URI del **Session Pooler** (puerto `5432`).
2. Ejecutar `npm run migrate` una vez para crear las tablas (`schema.sql`) e importar los registros iniciales.
3. En **Render**, crear un **Web Service** conectado al repositorio de GitHub usando:
   * **Build Command:** `npm install && npm run build`
   * **Start Command:** `npm start`
   * **Variables de entorno:** `NODE_ENV=production`, `PGSSL=true` y `DATABASE_URL=<URI_SUPABASE>`.
