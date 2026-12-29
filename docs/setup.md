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

1. Abre Orbis en `http://localhost:5500`.
2. En la barra lateral selecciona **Editar → Importar**.
3. Elige [examples/schedule.example.json](../examples/schedule.example.json).

## Verificación

```bash
npm run verify
```
