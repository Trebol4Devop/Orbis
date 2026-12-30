# Guía de la Extensión

La extensión ubicada en `chrome-extension/` usa Manifest v3 y ejecuta las automatizaciones de Google Meet, transcripción en vivo, autologin opcional y sincronización de cursos y tareas hacia el dashboard web.

## Instalación

1. Abre `chrome://extensions/`.
2. Activa el **Modo de desarrollador**.
3. Selecciona **Cargar descomprimida**.
4. Elige la carpeta `chrome-extension/`.
5. Recarga la pestaña de Orbis.

## Componentes principales

- **Automatización en Google Meet:** `content/state.js`, `content/dom.js`, `content/actions.js`, `content/messages.js` y `content/bootstrap.js`.
- **Scrapers y autologin:** `content/portal-autologin.js`, `content/scraper.js` y `content/courses-scraper.js` con priorización explícita de enlaces de videollamada, detección de estados vacíos y cierre garantizado de pestañas temporales.
- **Puente con el dashboard:** `content/dashboard-bridge.js`, incluyendo sincronización de eliminaciones de clases (`REMOVE_SCRAPED_CLASSES` y `CLEAR_SCRAPED_CLASSES`).
- **Service worker:** `background/index.js`.
- **Popup de configuración:** `popup.html`, `popup/popup.js`, `popup/popup.css`, `popup/meet-controls.js` y `popup/portal-controls.js` con pestañas **Meet** y **Portal**, selector de tema claro/oscuro e interruptores para extensión activa, micrófono, cámara, subtítulos y autologin.

La especificación completa de arquitectura, almacenamiento y protocolo de mensajes está disponible en [chrome-extension/README.md](../chrome-extension/README.md).

## Atajos en Google Meet

La extensión delega los atajos de teclado directamente a Google Meet (`Ctrl+D` para micrófono y `Ctrl+E` para cámara) para evitar conflictos con el navegador.

## Permisos

`chrome-extension/manifest.json` declara los permisos de ejecución (`scripting`, `activeTab`, `storage`, `tabs`), acceso a Google Meet, el entorno local y los dominios de portales configurados, además de `optional_host_permissions` para integraciones externas adicionales.

## Resolución de problemas

- Si el dashboard no recibe transcripciones ni cursos, recarga la extensión en `chrome://extensions/` y luego recarga la pestaña de Orbis.
- Tras modificar archivos dentro de `chrome-extension/`, recarga la extensión antes de probar cambios.
