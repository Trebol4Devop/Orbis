# Política de Seguridad

## Versiones con soporte

| Versión | Soporte |
|---|---|
| `1.6.x` | Sí |
| `< 1.6` | No |

## Reporte de vulnerabilidades

No abras issues públicos para problemas de seguridad. Utiliza **Private vulnerability reporting** en la pestaña **Security** del repositorio e incluye:

- Descripción clara del problema y su impacto.
- Pasos para reproducirlo.
- Archivos y versión afectados.

## Controles de seguridad

- `serve-local.js` escucha únicamente en `127.0.0.1` mediante `ORBIS_HOST`.
- El servidor estático bloquea rutas ocultas, `definitions/`, `node_modules/` y respaldos locales.
- Las cabeceras CORS admiten únicamente `http://localhost:<puerto>` y `http://127.0.0.1:<puerto>`.
- Las claves de IA y tokens OAuth se almacenan localmente y no forman parte del repositorio.
- Los datos dinámicos mostrados en HTML deben escaparse antes de renderizarse.

## Recomendaciones de uso

- No definas `ORBIS_HOST=0.0.0.0` ni expongas el servidor local en redes públicas.
- No compartas ni publiques el archivo `.notebooklm-auth.json`.
- Revisa los permisos activos de la extensión en `chrome://extensions/`.
