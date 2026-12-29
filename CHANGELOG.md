# Changelog

Registro de cambios relevantes de **Orbis**. Sigue el formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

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
