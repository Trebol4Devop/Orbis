# Changelog

Registro de cambios relevantes de **Orbis**. Sigue el formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

### Added
- Documentación base en español: `README.md`, `LICENSE`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `DESIGN.md` y guías en `docs/`.
- Archivos de configuración y soporte: `package.json`, `.editorconfig`, `.env.example`, `examples/schedule.example.json` y `scripts/verify.js`.
- Automatización en `.github/` con plantillas de issues, plantilla de pull request, flujo CI y Dependabot.
- Tokens formales de tipografía, espaciado, radios y dimensiones de control en `styles/style.css`.

### Changed
- Endurecimiento de `serve-local.js`: escucha en `127.0.0.1` con `ORBIS_HOST`, CORS restringido a origen local, bloqueo de archivos ocultos y carpetas internas, límite de tamaño de solicitud, cabeceras de seguridad y escape HTML en callback OAuth.
- Lanzadores estandarizados en `scripts/start.sh` y `scripts/start.bat`.
- Datos iniciales de `app/data/default-classes.js` sustituidos por ejemplos ficticios.
- `chrome-extension/manifest.json` actualizado con `optional_host_permissions` para dominios externos.
- Interfaz principal y popup de extensión actualizados según `DESIGN.md`, con tipografía mínima de `12px`, controles desde `36px` y eliminación de elementos decorativos sin función.
- Recursos de iconos en `assets/icons/phosphor/` reducidos de ~57 MB a menos de 1 MB conservando únicamente archivos `.woff2` para `regular`, `fill` y `bold`.

### Removed
- Archivos de fuentes duplicados y paquetes comprimidos en `assets/icons/`.
- Documentos heredados con rutas y datos personales en la raíz.
- Carga externa redundante de Phosphor desde CDN en `index.html`.

## [1.6.0] - 2026-12-28

### Added
- Rediseño general de Orbis con barra lateral vertical, tema claro y oscuro, integración con NotebookLM y lanzador para sistemas Unix.
