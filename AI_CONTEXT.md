# DevSchedule & Meet Auto-Control Extension — Contexto Completo para IA (AI_CONTEXT.md)

Este documento es la **fuente única de verdad (Single Source of Truth)** sobre la arquitectura, flujo de datos, estructura de archivos, optimizaciones e integraciones del proyecto **DevSchedule**. Está diseñado específicamente para que cualquier Inteligencia Artificial (AI Assistant) que retome o colabore en el desarrollo de este repositorio comprenda el 100% del contexto sin necesidad de explorar o inferir desde cero.

---

## 1. Propósito y Resumen General del Proyecto

**DevSchedule** es un ecosistema integral compuesto por dos piezas principales:
1. **Aplicación Web / Dashboard Estudiantil y de Productividad (`index.html` + `app/`):** Un centro de control moderno con temas claro/oscuro, gestión de clases virtuales con cuenta regresiva, apuntes en vivo, temporizadores Pomodoro, tablero de tareas Kanban e integración con inteligencia artificial para generar resúmenes universitarios.
2. **Extensión de Google Chrome Manifest v3 (`chrome-extension/`):** Una extensión avanzada que automatiza el control de Google Meet (apagado automático de micrófono y cámara al entrar, autounión a llamadas, auto-salida programada y **captura en vivo de subtítulos/transcripciones deduplicadas**), además de realizar **Autologin y Scraping de Tareas en la plataforma UEDI / Ingeniería USAC** y consultas indirectas a la API de **Jira**.

---

## 2. Arquitectura del Sistema y Flujo de Comunicación

El sistema opera bajo un patrón de comunicación en 4 capas para superar las restricciones de seguridad del navegador (CORS, aislamiento de scripts y contextos de pestañas):

```mermaid
graph TD
    subgraph Google Meet Tab
        CS_Meet[actions.js / dom.js / state.js]
    end

    subgraph UEDI / USAC Tab
        CS_Uedi[uedi-autologin.js / scraper.js]
    </subgraph>

    subgraph Extension Background
        BG[background/index.js<br/>chrome.storage.local]
    end

    subgraph DevSchedule Dashboard Tab
        Bridge[content/dashboard-bridge.js]
        WebApp[index.html / app/features/notes.js]
    end

    CS_Meet -- "ACTIVE_TRANSCRIPT_UPDATE<br/>NEW_FINALIZED_LINE<br/>(Deduplicado y Filtrado)" --> BG
    CS_Uedi -- "NEW_SCRAPED_TASKS" --> BG
    BG -- "NEW_TRANSCRIPT_LINE<br/>(getCombinedTranscript)" --> Bridge
    Bridge -- "window.postMessage<br/>(devschedule-ext)" --> WebApp
    WebApp -- "window.postMessage<br/>(CLEAR_TRANSCRIPT / GET_TRANSCRIPT / FETCH_JIRA_TASKS)" --> Bridge
    Bridge -- "chrome.runtime.sendMessage" --> BG
```

### Protocolo de Mensajería:
- **`NEW_FINALIZED_LINE` / `ACTIVE_TRANSCRIPT_UPDATE`**: Emitidos por el content script en Google Meet cuando una línea de subtítulos finaliza (desaparece del DOM) o cambia dinámicamente en pantalla.
- **`NEW_TRANSCRIPT_LINE`**: Emitido por el `background/index.js` hacia el `dashboard-bridge.js` con el texto completo combinado y deduplicado.
- **`CLEAR_TRANSCRIPT`**: Enviado por la UI al hacer clic en limpiar. Borra el array en background, elimina `localStorage` en la web y notifica a las pestañas de Meet para purgar `activeBlocksMap`.
- **`GET_TRANSCRIPT`**: Solicitado por la UI al inicializarse para sincronizar la sesión activa sin esperar a que alguien hable en Meet.
- **`FETCH_JIRA_TASKS`**: La UI lo solicita vía postMessage; el background ejecuta el `fetch` con Basic Auth hacia Jira REST API v3 y devuelve el resultado (evitando bloqueo CORS del navegador).
- **`ADD_EXTRA_TIME`**: Al hacer clic en el botón de "+ Tiempo Extra" de una clase en el Dashboard (`openExtraTimeModal`), se envía este mensaje con `newEndTimeVal` (minutos totales de salida programada). El background lo retransmite a la pestaña del Meet en curso donde `setupAutoLeave` (`actions.js`) actualiza su temporizador en vivo para no abandonar la llamada hasta que se agote el tiempo extra.

---

## 3. Estructura Detallada de Archivos y Directorios

```text
C:/Users/emanu/OneDrive/Escritorio/Programacion/ProyectosPersonales/Clases Virtuales/
├── index.html                   -> Interfaz principal del Dashboard Web (SPA con pestañas y modales)
├── serve-local.js               -> Servidor Node/Express local simple (`node serve-local.js`)
├── Iniciar-DevSchedule.bat      -> Script batch de inicio rápido para Windows
├── backup_devschedule.json      -> Respaldo de estructura de datos de configuración
├── AI_CONTEXT.md                -> Este documento de referencia técnica para IA
├── styles/                      -> Estilos CSS organizados modularmente
├── assets/                      -> Íconos, imágenes y audios para alertas (Pomodoro/Timers)
├── scripts/                     -> Scripts de utilidades de desarrollo (ej. generate-icons.ps1)
│
├── app/                         -> Lógica cliente (Vanilla JS ES6 Modules)
│   ├── main.js                  -> Punto de entrada, manejador de temas y bootstrapping global
│   ├── core/
│   │   └── alerts.js            -> Sistema de modales y alertas UI
│   └── features/
│       ├── classes.js           -> Gestión de horario de clases, enlaces Meet y cuentas regresivas
│       ├── tasks.js             -> Tablero Kanban, tareas locales, integración con UEDI y Jira
│       ├── pomodoro.js          -> Temporizador Pomodoro con notificaciones sonoras
│       ├── timers.js            -> Temporizadores personalizados y alarmas
│       ├── navigation.js        -> Control de navegación entre pestañas en el Dashboard
│       └── notes.js             -> Panel de Transcripción en Vivo, apuntes, resumen IA (OpenRouter) y exportación
│
└── chrome-extension/            -> Extensión de Chrome / Brave (Manifest v3)
    ├── manifest.json            -> Configuración de permisos, host_permissions, background y content scripts
    ├── popup.html / popup.js    -> Ventana emergente de control rápido e ingreso de credenciales UEDI
    ├── uedi-autologin.js        -> Content script que detecta y completa el formulario de login en UEDI/USAC
    ├── background/
    │   └── index.js             -> Service Worker: Almacena transcripción, realiza merge/deduplicación y peticiones Jira
    └── content/
        ├── state.js             -> Estado global temporal de la extensión en Meet (`window.DevScheduleContent`)
        ├── dom.js               -> Selectores DOM agnósticos para encontrar botones de Meet (mic, cam, unirse, CC)
        ├── actions.js           -> Lógica central en Meet: Auto-control de dispositivos, Auto-CC y Motor de Transcripción
        ├── messages.js          -> Listener de mensajes en Meet para comandos desde el popup
        ├── bootstrap.js         -> Inicializador de listeners y atajos de teclado en Meet (`Ctrl+D`, `Ctrl+E`)
        ├── scraper.js           -> Content script en UEDI para extraer tareas y fechas de entrega
        └── dashboard-bridge.js  -> Puente entre el contexto de `localhost` / WebApp y `chrome.runtime`
```

---

## 4. Mecanismo de Transcripción y Control de Subtítulos (Diseño Crítico)

El motor de captura en Google Meet (`actions.js` + `background/index.js` + `notes.js`) está diseñado con alta tolerancia a fallos, optimización de memoria $O(1)$ y **cero duplicación**, garantizando funcionamiento perfecto desde reuniones cortas (10 min) hasta conferencias de larga duración (2+ horas).

### A. Control de Subtítulos (CC) al Iniciar vs. Apagado Manual (`actions.js`)
- **Regla de Negocio:** Al ingresar por primera vez a la llamada, los subtítulos deben activarse automáticamente si están apagados. Si posterior a eso el usuario los apaga manualmente haciendo clic en la interfaz de Meet, **la extensión no debe volver a encenderlos jamás en esa sesión**.
- **Implementación:**
  - Se utiliza la bandera de sesión `let ccAutoActivated = false;` e `isTranscriptionRunning = false;` monitoreadas cada 2 segundos por `monitorCallAndSubtitles()`.
  - Al detectar `loggedInCall = true` y encontrar el botón de subtítulos (`ccBtn`):
    - Si `isOff === true` y `!ccAutoActivated`: Se ejecuta `forceClick(ccBtn)` y se marca `ccAutoActivated = true`.
    - Si `isOff === false` (ya encendidos) y `!ccAutoActivated`: Se marca `ccAutoActivated = true`.
    - Si más adelante `isOff === true` (porque el usuario los desactivó), la condición `if (!ccAutoActivated)` bloquea cualquier clic forzado, respetando la decisión humana.
    - Al terminar o abandonar la llamada (`inCall === false`), se resetea `loggedInCall = false` y `ccAutoActivated = false` para estar listos para la próxima clase.

### B. Extracción y Deduplicación en el DOM (`actions.js`)
- Google Meet renderiza subtítulos en clases como `.CNusmb, .iTTPOb, .VbkSUe, .ygicle`, donde frecuentemente existen elementos contenedores anidados (padre e hijo con clases coincidentes).
- **Filtrado de Nodos Hoja:** `Array.from(cssNodes).filter(node => !allNodes.some(other => other !== node && node.contains(other)))` asegura que se capture únicamente el nodo de texto más profundo, eliminando la duplicación por anidamiento DOM.
- **Buffer Dinámico con `activeBlocksMap`:** Cada nodo visible se asocia con su hablante y su texto progresivo (`mergeText`). Solo los nodos que permanecen en el DOM forman el texto de actualización en vivo (`ACTIVE_TRANSCRIPT_UPDATE`).
- **Finalización de Nodos:** Cuando Meet elimina un nodo de la pantalla (`!document.body.contains(node)`), su texto limpio y verificado se envía una sola vez como `NEW_FINALIZED_LINE`.

### C. Fusión y Deduplicación en el Background (`background/index.js`)
Para evitar que interrupciones, repeticiones de voz o solapamientos entre eventos de `MutationObserver` generen líneas repetidas en el historial (`memoryTranscript`), se aplican dos algoritmos:
1. **`addOrMergeLine(list, newLineStr)` al recibir `NEW_FINALIZED_LINE`:**
   - Compara el hablante (`speaker`) y el texto normalizado de la nueva línea contra la última línea en memoria (`list[list.length - 1]`).
   - Si la nueva línea es una extensión o versión más larga de la misma oración (`normNew.startsWith(normLast)` o `normNew.includes(normLast)`), **reemplaza la línea en lugar de duplicarla**.
   - Si coinciden en un sufijo/prefijo de palabras (ej. las últimas 3 a 8 palabras se repiten al inicio de la nueva línea), concatena únicamente el excedente.
2. **`getCombinedTranscript()` al construir el mensaje `NEW_TRANSCRIPT_LINE`:**
   - Toma las líneas finalizadas en `memoryTranscript` y las líneas activas en `lastActiveText`.
   - Compara cada línea activa con las últimas 6 líneas finalizadas. Si la frase activa ya se finalizó o está contenida dentro de las líneas guardadas, la descarta. Así se emite un texto 100% limpio y sin repeticiones en el paso de en vivo a finalizado.

### D. Renderizado Incremental $O(1)$ en el Dashboard (`notes.js`)
- **Problema en llamadas de 2 horas:** Hacer `split("\n")` de 2,000 líneas y ejecutar `transcriptBox.innerHTML = ""` para crear 2,000 elementos DOM cada vez que se pronuncia una palabra congela el navegador.
- **Solución Incremental ($O(1)$):**
  - Cada elemento del DOM (`<div class="transcript-line">`) almacena el atributo `data-raw="Hablante: Texto"`.
  - Cuando llega un `NEW_TRANSCRIPT_LINE`, se comparan las líneas entrantes por índice (`i`) contra los elementos existentes en `transcriptBox`.
  - Si para la línea `i` el atributo `existingDivs[i].getAttribute("data-raw") === lineStr`, el elemento **no se toca**.
  - Si el texto de la línea `i` cambió (ej. la oración en curso del hablante actual), se muta **exclusivamente el `innerHTML` y `data-raw` de ese único elemento**.
  - Si hay nuevas líneas, se crean y añaden con `appendChild`.
- **Guardado Debounced en `localStorage`:** Para no saturar el disco con escrituras continuas durante el habla, se aplica `setTimeout(..., 1000)` (`_saveTimeout`), persistiendo en `localStorage.setItem("devschedule_transcript", ...)` como máximo una vez por segundo.

---

## 5. Autologin y Scraping de UEDI / Ingeniería USAC

### A. Autologin (`uedi-autologin.js`)
- Se inyecta en `https://auth.ingenieria.usac.edu.gt/*` y `https://uedi.ingenieria.usac.edu.gt/*`.
- Lee las credenciales (`uediUsername`, `uediPassword`, `autoLoginUEDI`) desde `chrome.storage.sync`.
- Mediante selectores heurísticos (`findInputField`), localiza los campos de usuario y contraseña, despacha eventos `input` / `change` / `blur` para activar frameworks de frontend (React/Angular/Vue si los hubiere) y busca el botón de envío o ejecuta `.submit()` automáticamente tras 500 ms de seguridad.

### B. Extracción de Tareas (`scraper.js`)
- Se ejecuta en páginas de curso dentro de UEDI (`uedi.ingenieria.usac.edu.gt/*`).
- Busca elementos de actividad (`.activity.assign`, `.activity.quiz`) o eventos del timeline (`[data-region="event-list-item"]`).
- Parse las fechas escritas en español (`dd de mes de yyyy`, ej. "15 de julio de 2026") convirtiéndolas al formato estándar `YYYY-MM-DD`.
- Envía el array de tareas extraídas vía `NEW_SCRAPED_TASKS` al background, el cual lo retransmite al Dashboard donde `tasks.js` las integra en el tablero con prioridad "alta".

---

## 6. Integraciones con APIs Externas y Almacenamiento

### A. Resumen con IA de OpenRouter (`notes.js`)
- El botón **"Procesar con IA"** en la pestaña de Apuntes/Transcripción toma el texto completo de `transcriptBox.innerText`.
- Obtiene la clave desde `localStorage.getItem("devschedule_api_key")` (configurada desde el modal de API en la barra superior).
- Envía una petición `POST` a `https://openrouter.ai/api/v1/chat/completions` utilizando el modelo `openrouter/free`.
- **Prompt Académico Estructurado:** Instruye rigurosamente a la IA para generar:
  1. Título formal.
  2. Resumen ejecutivo (máx 3 líneas).
  3. Secciones organizadas con subtítulos claros y viñetas.
  4. Resaltado en negrita de términos técnicos y fórmulas.
  5. Sección final de "Conclusiones o Puntos Clave".
  6. **Sección obligatoria: "Fechas, Tareas y Anuncios"** (extracción estricta de entregas mencionadas verbalmente por el catedrático).
- **Mecanismo de Autorreintento (`fetchWithRetry`):** Cuenta con hasta 15 reintentos automáticos con retroceso exponencial (y lectura de cabeceras/mensajes de cuota `retry in Xs`) en caso de errores `429 Too Many Requests` o `503 Service Unavailable`.

### B. Jira REST API v3 (`tasks.js` & `background/index.js`)
- Para evitar problemas de CORS y preflight (`OPTIONS`), la webapp no hace `fetch` directo a Jira.
- Envía un mensaje `FETCH_JIRA_TASKS` al background con el `domain`, `email` y `token`.
- El Background Service Worker autentica usando cabecera `Authorization: Basic btoa(email:token)` y consulta el endpoint `/rest/api/3/search/jql` con el JQL: `assignee=currentUser() AND statusCategory != Done`.

### C. Tokens de Almacenamiento Local (`localStorage` / `chrome.storage` / `IndexedDB`)
- `localStorage` (WebApp):
  - `devschedule_transcript`: Contenido HTML actual del panel de transcripción.
  - `devschedule_notes`: Texto en el área de apuntes de clase.
  - `devschedule_api_key`: API Key de OpenRouter.
  - `devScheduleTheme`: Tema visual ("light" | "dark").
  - `devScheduleClasses`: Array JSON de las clases configuradas en el horario.
  - `devScheduleTasks`: Array JSON de tareas en el tablero Kanban.
- `chrome.storage.local` (Background Extension):
  - `fullTranscript`: Array de cadenas con el historial de oraciones finalizadas del Meet en curso.
- `chrome.storage.sync` (Extension Popup):
  - `autoLoginUEDI`, `uediUsername`, `uediPassword`: Configuración de autologin y scraping.
- `IndexedDB` (`devschedule_obsidian_db` -> `handles`):
  - `vaultDir`: Almacena el `FileSystemDirectoryHandle` otorgado por el usuario (File System Access API) para la carpeta raíz de su Bóveda de Obsidian en el Escritorio (`Escritorio/USAC/Bóveda USAC`).

### D. Exportación Directa a Bóveda Obsidian (`notes.js` / `initObsidianExport`)
- **Objetivo:** Guardar apuntes e historiales directamente en la estructura local del usuario (`Escritorio/USAC/Bóveda USAC/[Curso]/[Clase Magistral | Laboratorio]/[Fecha - Tema].md`) en formato Markdown compatible con Obsidian (`.md`).
- **File System Access API & IndexedDB:** En Chromium (`showDirectoryPicker`), el usuario selecciona su carpeta principal (`Bóveda USAC`) una sola vez. El handle de directorio se guarda en IndexedDB.
- **Creación automática de estructura de directorios:** Al confirmar la exportación, `initObsidianExport` ejecuta `vaultDirHandle.getDirectoryHandle(courseName, { create: true })` y posteriormente `.getDirectoryHandle(classType, { create: true })`, creando o accediendo dinámicamente a la carpeta de la materia y subcarpeta del tipo de clase (`Clase Magistral` vs `Laboratorio`).
- **Formato Markdown Nativo de Obsidian (`generateObsidianMarkdown`):**
  - **YAML Frontmatter:** Incluye propiedades tipadas (`tags`, `curso`, `tipo`, `fecha`, `creado`).
  - **Backlinks y Etiquetas:** Conecta cursos vía `[[Nombre del Curso]]` y etiquetas `#clase_magistral` / `#laboratorio`.
  - **Callouts Desplegables (`> [!NOTE]-`):** La transcripción en vivo de Google Meet se guarda dentro de un callout plegable (inicia cerrado por el sufijo `-`), manteniendo el documento enfocado en los apuntes del estudiante sin perder el historial completo de la clase.

---

## 7. Guía Rápida para el Asistente IA (Cómo Operar o Modificar Este Repositorio)

Al recibir una nueva solicitud del usuario para añadir o modificar funcionalidades en este proyecto, sigue escrupulosamente estas directrices:

1. **Preservar el Diseño Incremental del DOM en Transcripción (`notes.js`):** Si modificas cómo se muestran o formatean los subtítulos en el Dashboard, **mantén la lógica incremental por índices (`data-raw`)**. Nunca reintroduzcas la limpieza total (`transcriptBox.innerHTML = ""`) por cada mensaje entrante, o volverás a causar congelamientos en reuniones largas.
2. **Respetar la Lógica de Control de Subtítulos (`actions.js`):** No elimines la comprobación `if (!ccAutoActivated)` en `monitorCallAndSubtitles()`. Si el usuario solicita cambios en el encendido automático de cámara/micrófono, asegúrate de mantener aislada y protegida la bandera de control de los subtítulos.
3. **Manejo del Hilo Principal y Seguridad en UI:** Siempre envuelve el contenido dinámico entrante con las funciones helper como `escapeHtml()` para evitar inyecciones XSS, especialmente con nombres de hablantes de Meet o títulos de tareas extraídos de UEDI/Jira.
4. **Comunicación Extensión $\leftrightarrow$ Dashboard:** Si creas un nuevo tipo de evento (ej. extraer algo nuevo de Meet o UEDI), debes declararlo y enrutarlo en la cadena completa:
   - Emitir vía `chrome.runtime.sendMessage({ type: "TU_TIPO", ... })` en content script.
   - Recibir y purgar/almacenar si es necesario en `background/index.js`.
   - Retransmitir al Dashboard en `background/index.js` vía `broadcastToDashboard()` o `chrome.tabs.sendMessage`.
   - Capturar en `content/dashboard-bridge.js` y pasar a `window.postMessage({ from: "devschedule-ext", data: ... }, "*")`.
   - Recibir finalmente en `window.addEventListener("message", ...)` en el módulo respectivo de `app/features/`.
5. **No Usar Bash/Terminal para Editar Código:** Siempre utiliza herramientas nativas de edición (`replace_file_content` para bloques contiguos o `multi_replace_file_content` para múltiples cambios distantes en un mismo archivo). Prioriza siempre inspeccionar las líneas del archivo antes de editar (`view_file`).
