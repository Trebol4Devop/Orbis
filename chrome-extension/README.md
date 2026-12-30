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
│   ├── popup.js                  Inicialización, tema claro/oscuro y pestañas (Meet / Portal)
│   ├── popup.css                 Estilos opacos sin bordes ni barra de scroll (DESIGN.md)
│   ├── meet-controls.js          Configuración automática de Google Meet y subtítulos
│   └── portal-controls.js        Gestión de credenciales locales del portal y autologin
├── shared/
│   └── browser-api.js            Compatibilidad de API entre navegadores Chromium y Firefox
└── icons/                        Iconos de la extensión en 16, 32, 48 y 128 px
```

---

## Responsabilidades

- **Google Meet:** carga las preferencias guardadas en `chrome.storage.sync` al abrir la llamada (y las actualiza en vivo mediante `chrome.storage.onChanged`), desactiva micrófono y cámara al unirse si el estado detectado es activo, activa subtítulos al inicio de la llamada cuando el interruptor está encendido respetando el apagado manual posterior, gestiona salida automática con tiempo extra y captura subtítulos deduplicados.
- **Popup:** interfaz compacta con pestañas **Meet** y **Portal**, selector de tema claro/oscuro, superficies sólidas opacas sin bordes ni barra de scroll e interruptores tipo pill (`.orbis-switch`).
- **Transcripción:** el service worker combina y elimina duplicados antes de enviar las actualizaciones al dashboard web mediante `dashboard-bridge.js`.
- **Portales académicos:** los scripts en `content/` ejecutan autologin opcional, extracción de tareas y sincronización de horarios configurables en `manifest.json`. `courses-scraper.js` prioriza explícitamente columnas y enlaces de videollamada, excluye enlaces internos del portal y emite el cierre tras detectar tablas vacías o completar el tiempo máximo; el service worker persiste el estado de sincronización en `chrome.storage.local` (`orbisAutoScrapeState`) para cerrar la pestaña incluso tras reinicios de MV3 o redirecciones inesperadas.
- **Puente local:** `dashboard-bridge.js` escucha mensajes en `http://localhost/*` y `http://127.0.0.1/*` para sincronizar datos sin exponer directamente el contexto de la extensión.

## Flujo de mensajes

| Dirección | Tipo | Propósito |
|---|---|---|
| Meet → Background | `ACTIVE_TRANSCRIPT_UPDATE`, `NEW_FINALIZED_LINE` | Envía subtítulos activos y finalizados |
| Scrapers → Background | `NEW_SCRAPED_TASKS`, `NEW_SCRAPED_CLASSES` | Registra tareas y cursos extraídos |
| Dashboard → Background | `GET_TRANSCRIPT`, `CLEAR_TRANSCRIPT` | Consulta o limpia la transcripción activa |
| Dashboard → Background | `GET_SCRAPED_TASKS`, `GET_SCRAPED_CLASSES` | Obtiene el último estado sincronizado |
| Dashboard → Background | `REMOVE_SCRAPED_CLASSES`, `CLEAR_SCRAPED_CLASSES` | Elimina clases borradas de la caché local de la extensión |
| Dashboard → Background | `ADD_EXTRA_TIME` | Extiende el temporizador de salida automática |
| Background → Dashboard | `NEW_TRANSCRIPT_LINE`, `MEET_CALL_ENDED` | Actualiza apuntes y notifica fin de llamada |

## Almacenamiento

- `chrome.storage.local`: transcripción combinada, cursos extraídos, tareas sincronizadas, marcas de tiempo de última sincronización, tema (`popupTheme`) y pestaña activa (`popupTab`) del popup.
- `chrome.storage.sync`: preferencias de automatización de Google Meet (`extensionEnabled`, `autoDisableAudio`, `autoDisableVideo`, `autoEnableCaptions`) y credenciales opcionales del portal.

## Atajos en Google Meet

La extensión no intercepta combinaciones de teclado para evitar conflictos con el navegador; puedes seguir utilizando los atajos nativos de Google Meet (`Ctrl+D` para micrófono y `Ctrl+E` para cámara).

## Adaptación a otros portales

Para integrar una plataforma académica diferente, actualiza los patrones `host_permissions` y `content_scripts[].matches` en `manifest.json` y ajusta los selectores en `content/portal-autologin.js`, `content/scraper.js` y `content/courses-scraper.js`.
