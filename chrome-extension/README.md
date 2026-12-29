# Extensión Orbis

Extensión de navegador basada en Manifest v3 encargada de la automatización en Google Meet, captura de transcripciones en vivo, autologin opcional y sincronización de cursos y tareas hacia el dashboard web.

---

## Estructura

```text
chrome-extension/
├── manifest.json                 Configuración, permisos y registro de scripts
├── popup.html                    Interfaz emergente de control rápido
├── background/
│   └── index.js                  Service worker, deduplicación y enrutamiento de mensajes
├── content/
│   ├── state.js                  Estado de sesión para Google Meet
│   ├── dom.js                    Selectores DOM de controles y subtítulos
│   ├── actions.js                Automatización de audio, video, salida y captura en vivo
│   ├── messages.js               Escucha de comandos desde el popup
│   ├── bootstrap.js              Atajos de teclado e inicialización en Meet
│   ├── portal-autologin.js       Autologin configurable para portales académicos
│   ├── scraper.js                Extracción de tareas y fechas de entrega
│   ├── courses-scraper.js        Extracción de cursos y horarios
│   └── dashboard-bridge.js       Puente entre el dashboard local y el service worker
├── popup/
│   ├── popup.js                  Inicialización del popup
│   ├── popup.css                 Estilos alineados con DESIGN.md
│   ├── meet-controls.js          Controles de Google Meet
│   └── portal-controls.js        Gestión de credenciales locales del portal
├── shared/
│   └── browser-api.js            Compatibilidad de API entre navegadores Chromium y Firefox
└── icons/                        Iconos de la extensión en 16, 32, 48 y 128 px
```

---

## Responsabilidades

- **Google Meet:** desactiva micrófono y cámara al unirse según configuración, activa subtítulos al inicio de la llamada respetando el apagado manual posterior, gestiona salida automática con tiempo extra y captura subtítulos deduplicados.
- **Transcripción:** el service worker combina y elimina duplicados antes de enviar las actualizaciones al dashboard web mediante `dashboard-bridge.js`.
- **Portales académicos:** los scripts en `content/` ejecutan autologin opcional, extracción de tareas y sincronización de horarios configurables en `manifest.json`.
- **Puente local:** `dashboard-bridge.js` escucha mensajes en `http://localhost/*` y `http://127.0.0.1/*` para sincronizar datos sin exponer directamente el contexto de la extensión.

## Flujo de mensajes

| Dirección | Tipo | Propósito |
|---|---|---|
| Meet → Background | `ACTIVE_TRANSCRIPT_UPDATE`, `NEW_FINALIZED_LINE` | Envía subtítulos activos y finalizados |
| Scrapers → Background | `NEW_SCRAPED_TASKS`, `NEW_SCRAPED_CLASSES` | Registra tareas y cursos extraídos |
| Dashboard → Background | `GET_TRANSCRIPT`, `CLEAR_TRANSCRIPT` | Consulta o limpia la transcripción activa |
| Dashboard → Background | `GET_SCRAPED_TASKS`, `GET_SCRAPED_CLASSES` | Obtiene el último estado sincronizado |
| Dashboard → Background | `ADD_EXTRA_TIME` | Extiende el temporizador de salida automática |
| Background → Dashboard | `NEW_TRANSCRIPT_LINE`, `MEET_CALL_ENDED` | Actualiza apuntes y notifica fin de llamada |

## Almacenamiento

- `chrome.storage.local`: transcripción combinada, cursos extraídos, tareas sincronizadas y marcas de tiempo de última sincronización.
- `chrome.storage.sync`: preferencias de automatización de Google Meet y credenciales opcionales del portal.

## Atajos en Google Meet

- `Ctrl+D`: alternar micrófono.
- `Ctrl+E`: alternar cámara.
- `Ctrl+Shift+D`: desactivar micrófono y cámara.

## Adaptación a otros portales

Para integrar una plataforma académica diferente, actualiza los patrones `host_permissions` y `content_scripts[].matches` en `manifest.json` y ajusta los selectores en `content/portal-autologin.js`, `content/scraper.js` y `content/courses-scraper.js`.
