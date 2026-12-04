# To-Do List App

Aplicación web (SPA / PWA) para gestionar tareas pendientes. Permite agregar tareas con **nombre, descripción y tipo** (Trabajo, Casa, Negocios), listarlas, marcarlas como completadas, eliminarlas y ver su detalle.

**Autor:** Armando Flores — Carnet 24000104 — Universidad Galileo, Técnico en Desarrollo de Software

**Demo en línea:** https://mandito1017.github.io/todo-list-app/

## Funcionalidades

| Pantalla | Qué hace |
|---|---|
| **Inicio** | Resumen de tareas pendientes y completadas, barra de progreso, pendientes por tipo y próximas pendientes. |
| **Agregar tarea** | Formulario con nombre, descripción y tipo. Valida que ningún campo quede vacío. |
| **Lista de tareas** | Pestañas Pendientes / Completadas / Todas, búsqueda y filtro por tipo. Marcar como completada (círculo) y eliminar (🗑, con confirmación). |
| **Detalle de tarea** | Al hacer clic en una tarea: título, descripción, tipo, estado, fechas. Permite completarla o eliminarla. |

Las tareas se guardan en el `localStorage` del navegador, así que se conservan al cerrar o recargar la página. La primera vez que se abre la app se cargan 3 tareas de ejemplo.

## Tecnologías

- HTML5, CSS3 y JavaScript (ES6) sin frameworks ni dependencias.
- Enrutamiento por hash (`#/`, `#/agregar`, `#/lista`, `#/tarea/:id`).
- `localStorage` como almacenamiento.
- PWA: `manifest.json` + service worker (`sw.js`) para instalarla en el celular o escritorio y usarla sin internet.

## Estructura

```
todo-list-app/
├── index.html        # Las 4 pantallas (vistas)
├── css/styles.css    # Estilos (diseño mobile-first)
├── js/storage.js     # Modelo de datos: CRUD sobre localStorage
├── js/app.js         # Controlador: rutas, renderizado y eventos
├── manifest.json     # Configuración PWA
├── sw.js             # Service worker (modo offline)
└── icons/icon.svg    # Ícono de la app
```

## Cómo ejecutarla

**Opción 1 — En línea:** abrir https://mandito1017.github.io/todo-list-app/

**Opción 2 — Sin instalar nada:** descargar el ZIP del repositorio (Code → Download ZIP), descomprimirlo y abrir `index.html` con doble clic en Chrome, Edge o Firefox.

**Opción 3 — Servidor local (habilita modo offline/PWA):**

```bash
git clone https://github.com/mandito1017/todo-list-app.git
cd todo-list-app
python -m http.server 8080      # o: npx serve .
```

Luego abrir http://localhost:8080

**Instalar como app:** con la app abierta en Chrome/Edge, usar el ícono "Instalar" de la barra de direcciones (en Android: menú ⋮ → *Agregar a la pantalla principal*).

## Reiniciar los datos

En el navegador: DevTools → Application → Local Storage → borrar las claves `todo-app.tasks.v1` y `todo-app.tasks.v1.seeded`, y recargar.
