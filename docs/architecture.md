# Arquitectura

Orbis está compuesto por tres módulos locales independientes sin base de datos externa ni dependencias de npm.

## Flujo general

```mermaid
flowchart LR
    Meet["Google Meet"] --> CS["Content scripts"]
    Portal["Portales académicos"] --> Scrapers["Scrapers y autologin"]
    CS --> BG["Service worker"]
    Scrapers --> BG
    BG --> Bridge["dashboard-bridge.js"]
    Bridge <-->|"postMessage"| Web["Dashboard web"]
    Web <-->|"HTTP local"| Server["serve-local.js"]
    Server -.->|"Opcional"| AI["APIs de IA y NotebookLM"]
```

## Dashboard web

Aplicación de página única en JavaScript con módulos ES:

- `app/main.js`: inicialización general y tema.
- `app/core/`: estado compartido, apariencia y paletas, selector desplegable propio, alertas y notificaciones.
- `app/data/default-classes.js`: datos ficticios de demostración.
- `app/features/`: módulos de resumen, clases con selección múltiple, tareas, temporizadores, Pomodoro, notas, recorrido interactivo y navegación.
- `styles/style.css`: tokens y estilos definidos en [DESIGN.md](../DESIGN.md).

## Servidor local

`serve-local.js` utiliza únicamente módulos nativos de Node.js:

- Sirve archivos estáticos bloqueando rutas ocultas y directorios privados.
- Escucha en `127.0.0.1` y valida CORS contra orígenes locales.
- Expone rutas internas opcionales para NotebookLM y Vertex AI Express Mode:
  - `GET /api/notebooklm/status`
  - `POST /api/notebooklm/config`
  - `GET /api/notebooklm/auth`
  - `GET /api/notebooklm/callback`
  - `POST /api/notebooklm/disconnect`
  - `POST /api/notebooklm/upload`
  - `POST /api/ai/vertex`

## Extensión Manifest v3

Ubicada en `chrome-extension/`:

- `background/index.js`: gestión de transcripción deduplicada, estado persistente de sincronización de cursos, limpieza de clases eliminadas, sincronización de tareas y horarios, y mensajería.
- `content/`: scripts de automatización en Google Meet, scrapers de tareas y horarios, autologin opcional y puente `dashboard-bridge.js`.
- `popup.html` y `popup/`: controles rápidos, atajos de teclado y credenciales locales opcionales.

Documentación detallada en [chrome-extension/README.md](../chrome-extension/README.md).
