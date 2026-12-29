# Instalación

## Requisitos

- Node.js 18 o superior.
- Navegador basado en Chromium para usar la extensión.

## Ejecución local

```bash
git clone https://github.com/trebol4devop/Orbis.git
cd Orbis
npm start
```

La aplicación queda disponible en `http://localhost:5500`.

### Personalización de puerto

```bash
PORT=5600 npm start
```

Para configuración persistente, copia [.env.example](../.env.example) a `.env`. Mantén `ORBIS_HOST=127.0.0.1` para limitar el acceso al equipo local.

## Lanzadores

- **Linux / macOS:** `./scripts/start.sh` para iniciar y `./scripts/start.sh --stop` para detener.
- **Windows:** `scripts\start.bat`.

## Horario de ejemplo

Consulta la estructura JSON de referencia en [examples/schedule.example.json](../examples/schedule.example.json). Dentro de la aplicación, el botón de **Ayuda** en la barra lateral muestra las instrucciones de cada sección.

## Verificación

```bash
npm run verify
```
