#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_SCRIPT="$PROJECT_DIR/serve-local.js"
PORT="${PORT:-${DEVSCHEDULE_PORT:-5500}}"
URL="http://localhost:${PORT}"
PID_FILE="${XDG_RUNTIME_DIR:-/tmp}/devschedule-server-${PORT}.pid"
LOG_DIR="${XDG_CACHE_HOME:-$HOME/.cache}/devschedule"
LOG_FILE="$LOG_DIR/server.log"

is_server_ready() {
    if command -v curl >/dev/null 2>&1; then
        curl -sf "${URL}/api/notebooklm/status" >/dev/null 2>&1
    else
        node -e "const http=require('http');http.get('${URL}/api/notebooklm/status',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1));" >/dev/null 2>&1
    fi
}

if [[ "${1:-}" == "--stop" ]]; then
    if [[ -f "$PID_FILE" ]]; then
        PID="$(cat "$PID_FILE")"
        if [[ -n "$PID" ]] && kill -0 "$PID" 2>/dev/null; then
            kill "$PID"
            echo "Servidor DevSchedule detenido (PID $PID)."
        else
            echo "El servidor DevSchedule no estaba en ejecución."
        fi
        rm -f "$PID_FILE"
    else
        echo "No se encontró archivo PID para el puerto ${PORT}."
    fi
    exit 0
fi

if ! command -v node >/dev/null 2>&1; then
    echo "Error: Node.js no está instalado o no se encuentra en PATH." >&2
    echo "Instala Node.js (por ejemplo, con tu gestor de paquetes o nvm) e inténtalo de nuevo." >&2
    exit 1
fi

if [[ ! -f "$SERVER_SCRIPT" ]]; then
    echo "Error: No se encontró serve-local.js en $PROJECT_DIR" >&2
    exit 1
fi

if ! is_server_ready; then
    mkdir -p "$LOG_DIR"
    PORT="$PORT" nohup node "$SERVER_SCRIPT" > "$LOG_FILE" 2>&1 &
    SERVER_PID=$!
    echo "$SERVER_PID" > "$PID_FILE"

    ready=0
    for _ in $(seq 1 25); do
        if is_server_ready; then
            ready=1
            break
        fi
        if ! kill -0 "$SERVER_PID" 2>/dev/null; then
            break
        fi
        sleep 0.2
    done

    if [[ "$ready" -ne 1 ]]; then
        echo "Error: No se pudo iniciar DevSchedule en $URL." >&2
        if [[ -f "$LOG_FILE" ]]; then
            echo "--- Últimas líneas de $LOG_FILE ---" >&2
            tail -n 20 "$LOG_FILE" >&2 || true
        fi
        exit 1
    fi
fi

if [[ "$(uname -s)" == "Darwin" ]] && command -v open >/dev/null 2>&1; then
    open "$URL" >/dev/null 2>&1 &
elif command -v xdg-open >/dev/null 2>&1 && [[ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ]]; then
    xdg-open "$URL" >/dev/null 2>&1 &
else
    echo "DevSchedule listo en $URL"
fi
