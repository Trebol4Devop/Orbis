# Changelog

Registro de cambios relevantes de **Orbis**. Sigue el formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

### Added
- **Mundos interactivos**: 9 mundos (Pradera, Cerezo, Abismo, Santuario, Nube, Valle, Pokémon, Astro, Tripulación) con fondo ilustrado día/noche y compañero animado (`themes-registry.js`, `companion.js`, `companion-stage.js`, `voxel-renderer.js`, `companions-renderer.js`, `renderers/`, `fx.js`, `sfx.js`), integrados con Pomodoro y tareas.
- Documentación en `docs/interactive-worlds.md`.

### Changed
- **Nube**: el compañero y todos sus objetos se dibujan en estilo acuarela + lápiz de color para combinar con el fondo (formas y animaciones intactas).
- **Abismo**: compañero y objetos con estilo tinta + acuarela fría (contornos pizarra, grano de papel y bruma).
- **Cerezo**: fondos día/noche rehechos con cerezos basados en *Prunus serrulata*, pétalos en el aire y sin parches ni bloques colgantes.

## [1.9.0] - 2026-12-29

### Added
- Selección múltiple en **Clases** mediante el botón **Eliminar varias** y barra flotante inferior con contador, **Todas / Ninguna**, confirmación y atajos de teclado.
- 18 paletas de color completas para modo claro y oscuro (6 principales y 12 adicionales dentro del selector **Ver más (12)** con desplazamiento sin barra visible) y selector de **acento personalizado** con cálculo automático de contraste (`devScheduleCustomAccent`).
- Recorrido interactivo guiado en **Ayuda** (`app/features/tour.js`) con navegación completa o por sección, ejemplos temporales en el DOM sin modificar datos reales, apertura automática de submenús y modales en modo solo lectura y navegación por teclado.
- Mensajes `REMOVE_SCRAPED_CLASSES` y `CLEAR_SCRAPED_CLASSES` en la extensión para mantener sincronizadas las eliminaciones de clases con `chrome.storage.local`.

### Changed
- El fondo de pantalla local ahora se aplica únicamente dentro del área principal (`.app-window`), manteniendo la barra lateral y el marco exterior con color sólido acorde a la paleta activa.
- El panel de **Apariencia** intercambia las paletas principales y adicionales en el mismo espacio de altura fija (`128px`), evitando scroll en el menú principal.
- Documentación sincronizada en `README.md`, `DESIGN.md`, `docs/architecture.md`, `docs/extension-guide.md` y `chrome-extension/README.md`.

### Fixed
- `content/courses-scraper.js` prioriza explícitamente la columna y enlaces de Google Meet frente a enlaces del portal, extrae el código desde la columna `Código`, evita bucles al seleccionar año y período, amplía la detección de estados vacíos y añade un tope absoluto para finalizar la extracción.
- `background/index.js` persiste el estado de sincronización en `chrome.storage.local` (`orbisAutoScrapeState`) para sobrevivir reinicios del service worker MV3, serializa operaciones, agrega timeout de 8 s en consultas de horario oficial, cierra pestañas ante redirecciones inesperadas o login sin autologin y conserva enlaces Meet válidos al deduplicar.
- `app/core/state.js` conserva listas vacías `[]` en `devScheduleClasses` en lugar de restaurar las clases por defecto al recargar.
- `app/features/classes.js` solo solicita o aplica clases de la extensión cuando la sincronización automática está activada.

## [1.8.0] - 2026-12-29

### Added
- Rediseño del popup de la extensión alineado con `DESIGN.md`: navegación por pestañas segmentadas (**Meet** y **Portal**), tema claro y oscuro con selector manual (`popupTheme`), logotipo oficial de Orbis, interruptores `.orbis-switch` y etiquetas visibles en el formulario del portal.
- Interruptor **Activar subtítulos al entrar** (`autoEnableCaptions`) en la pestaña **Meet**, sincronizado en `chrome.storage.sync`.
- Sincronización en vivo de preferencias en Google Meet mediante `chrome.storage.onChanged`.

### Changed
- Popup de la extensión con superficies 100% opacas (colores hexadecimales sólidos sin transparencias ni bordes) y sin barra de scroll visible.
- Simplificación de la pestaña **Meet** dejando únicamente **Configuración** (se eliminaron los botones manuales, la sección **Estado en vivo** y el listado de atajos redundantes).
- Etiqueta **Autologin opcional** simplificada a **Autologin** en el popup.
- Toast de sincronización en `content/courses-scraper.js` alineado con tipografía, radio y relleno de Orbis.
- Documentación actualizada en `chrome-extension/README.md` y `docs/extension-guide.md`.

### Fixed
- Carga inicial de preferencias guardadas desde `chrome.storage.sync` en `content/bootstrap.js` antes de inicializar la automatización en Google Meet.
- `disableMicrophone()` y `disableCamera()` en `content/actions.js` ahora solo hacen clic cuando el estado es explícitamente `true`, evitando activar dispositivos si la etiqueta es `null`.
- Eliminado el retraso innecesario de `800 ms` en `disableBoth()`.
- Eliminada la intercepción de atajos en `content/bootstrap.js` que entraba en conflicto con los atajos nativos de Google Meet (`Ctrl+D` / `Ctrl+E`) y Chrome (`Ctrl+Shift+D`).

## [1.7.0] - 2026-12-29

### Added
- Vista de resumen diario (`app/features/summary.js`) accesible desde el logotipo oficial de Orbis con estado de clases, Pomodoro, tareas y tiempo registrado.
- Editor y visor Markdown para apuntes locales en `app/features/notes.js`.
- Panel de apariencia (`app/core/appearance.js`) con selector de tema (claro, oscuro o del sistema), catálogo de tipografías modernas y fondo de pantalla local.
- Selector desplegable propio (`app/core/custom-select.js`) en reemplazo de selectores nativos.
- Panel de instrucciones integrado en sustitución de los controles de importar y exportar.
- Capturas actuales de todas las vistas en `assets/screenshots/` e imagen de vista previa social `assets/social-preview.png`.

### Changed
- Escala global de interfaz y controles ampliada con superficies opacas, mejor contraste, alineación y accesibilidad según `DESIGN.md`.
- Paneles deslizantes desde los bordes en reemplazo de modales con botón de cierre.
- Rediseño de clases, tareas (cuadrícula y lista a ancho completo, tarjeta clickable, edición en sitio y filtros mejorados), Pomodoro y temporizadores con controles más amplios.
- Reordenamiento de la barra lateral y logotipo oficial adaptable de Orbis sin borde exterior.
- Credenciales OAuth de NotebookLM y URI de redirección migradas a variables en `.env` (documentadas en `.env.example`).
- Documentación sincronizada en `README.md`, `DESIGN.md`, `docs/setup.md` y `docs/notebooklm-setup.md`.

### Fixed
- Priorización de AI Studio y modelos Gemini vigentes para claves `AQ` en apuntes.
- Desactivación de caché local de módulos en `serve-local.js`.
- Desbordes del selector de materias y ajustes de responsividad móvil en tareas.
- Asignación de ID de portal en datos de demostración de clases.

## [1.6.0] - 2026-12-28

### Added
- Rediseño general de Orbis con barra lateral vertical, tema claro y oscuro, integración con NotebookLM y lanzador para sistemas Unix.
- Documentación base en español: `README.md`, `LICENSE`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `DESIGN.md` y guías en `docs/`.
- Archivos de configuración y soporte: `package.json`, `.editorconfig`, `.env.example`, `examples/schedule.example.json` y `scripts/verify.js`.
- Automatización en `.github/` con plantillas de issues, plantilla de pull request, flujo CI y Dependabot.
- Tokens formales de tipografía, espaciado, radios y dimensiones de control en `styles/style.css`.

### Changed
- Endurecimiento de `serve-local.js`: escucha en `127.0.0.1` con `ORBIS_HOST`, CORS restringido a origen local, bloqueo de archivos ocultos y carpetas internas, límite de tamaño de solicitud, cabeceras de seguridad y escape HTML en callback OAuth.
- Lanzadores estandarizados en `scripts/start.sh` y `scripts/start.bat`.
- Datos iniciales de `app/data/default-classes.js` sustituidos por ejemplos ficticios.
- `chrome-extension/manifest.json` actualizado con `optional_host_permissions` para dominios externos y módulos renombrados a `portal-autologin.js` y `portal-controls.js`.
- Interfaz principal y popup de extensión actualizados según `DESIGN.md`, con tipografía mínima de `12px`, controles desde `36px` y eliminación de elementos decorativos sin función.
- Recursos de iconos en `assets/icons/phosphor/` reducidos de ~57 MB a menos de 1 MB conservando únicamente archivos `.woff2` para `regular`, `fill` y `bold`.

### Removed
- Archivos de fuentes duplicados y paquetes comprimidos en `assets/icons/`.
- Documentos heredados con rutas y datos personales en la raíz.
- Carga externa redundante de Phosphor desde CDN en `index.html`.
