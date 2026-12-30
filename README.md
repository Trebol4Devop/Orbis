<p align="center">
  <img src="assets/icons/orbis-logo.svg" alt="Logo de Orbis" width="88" height="88">
</p>

<h1 align="center">Orbis</h1>

<p align="center">
  Espacio de estudio local y de código abierto para estudiantes. Reúne horario de clases, tareas, calendario, temporizadores, Pomodoro y apuntes con transcripción en vivo.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-MIT-blue.svg" alt="Licencia MIT"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg" alt="Node.js >= 18"></a>
  <a href="docs/extension-guide.md"><img src="https://img.shields.io/badge/extensi%C3%B3n-Manifest%20v3-black.svg" alt="Chrome Manifest v3"></a>
</p>

---

## Características

- **Resumen:** vista inicial accesible desde el logotipo de Orbis con estado de clase activa o próxima, Pomodoro, tareas pendientes y tiempo registrado.
- **Clases:** tarjetas con cuenta regresiva, estado en vivo, tiempo extra, barra de progreso y selección múltiple mediante barra flotante inferior para eliminar varias clases a la vez.
- **Tareas y analíticas:** lista priorizable a ancho completo con filtros de estado, prioridad, materia, hoy y vencidas, arrastrar y soltar en el calendario y extracción asistida desde capturas.
- **Calendario:** vista mensual de entregas con reorganización directa.
- **Temporizadores y Pomodoro:** cronómetros por categoría con resaltado activo, nombre editable, meta diaria y ciclos de concentración con estadísticas locales.
- **Notas y transcripción:** captura deduplicada de subtítulos de Google Meet, editor y visor Markdown con copia, descarga `.md` e historial local, resúmenes con IA e integración opcional con NotebookLM.
- **Apariencia:** tema claro, oscuro o del sistema, 18 paletas de color con selector de acento personalizado, cambio de tipografía y fondo de pantalla local en el área principal con control de atenuación.
- **Ayuda interactiva:** recorrido guiado completo o por sección que abre submenús reales y muestra ejemplos temporales que se eliminan al salir.
- **Extensión de navegador:** desactiva micrófono y cámara al unirse a Google Meet, sincroniza subtítulos y habilita atajos rápidos.

Orbis opera de forma local, sin base de datos externa ni dependencias de npm.

---

## Capturas

### Resumen
![Resumen](assets/screenshots/resumen.png)

### Clases
![Clases](assets/screenshots/clases.png)

### Tareas
![Tareas](assets/screenshots/tareas.png)

### Calendario
![Calendario](assets/screenshots/calendario.png)

### Notas y visor Markdown
![Notas](assets/screenshots/notas.png)

### Pomodoro
![Pomodoro](assets/screenshots/pomodoro.png)

### Temporizadores
![Temporizadores](assets/screenshots/temporizadores.png)

### Apariencia
![Apariencia](assets/screenshots/apariencia.png)

---

## Inicio rápido

Requisitos: [Node.js 18 o superior](https://nodejs.org/) y un navegador basado en Chromium para la extensión.

```bash
git clone https://github.com/trebol4devop/Orbis.git
cd Orbis
npm start
```

Abre `http://localhost:5500` en tu navegador.

Lanzadores incluidos:
- **Linux / macOS:** `./scripts/start.sh` y `./scripts/start.sh --stop`
- **Windows:** `scripts\start.bat`

### Extensión de navegador

1. Abre `chrome://extensions/`.
2. Activa el **Modo de desarrollador**.
3. Selecciona **Cargar descomprimida** y elige la carpeta `chrome-extension/`.
4. Recarga la pestaña de Orbis.

Consulta [docs/extension-guide.md](docs/extension-guide.md) para más información.

---

## Estructura del proyecto

```text
Orbis/
├── index.html                  Interfaz principal
├── serve-local.js              Servidor HTTP local en Node.js
├── app/                        Módulos ES del cliente
│   ├── main.js                 Punto de entrada y tema
│   ├── core/                   Estado, apariencia, alertas, selectores y notificaciones
│   ├── data/                   Horario de demostración
│   └── features/               Resumen, clases, tareas, Pomodoro, temporizadores y notas
├── styles/style.css            Tokens y estilos de interfaz
├── assets/icons/               Logotipo SVG, favicons y fuentes de iconos woff2
├── assets/screenshots/         Capturas actuales de la interfaz
├── chrome-extension/           Extensión Manifest v3
├── examples/                   Archivos de ejemplo para importación
├── scripts/                    Lanzadores, utilidades y verificación
├── docs/                       Guías y documentación técnica
├── DESIGN.md                   Definición de diseño
└── .github/                    Plantillas y flujo CI
```

---

## Configuración opcional

- **Guía integrada:** el botón de ayuda en la barra lateral resume cómo funciona cada sección.
- **Datos de ejemplo:** consulta la estructura JSON en [examples/schedule.example.json](examples/schedule.example.json).
- **Puerto y host:** consulta [.env.example](.env.example). El servidor escucha por defecto en `127.0.0.1`.
- **IA y NotebookLM:** revisa [docs/notebooklm-setup.md](docs/notebooklm-setup.md).

---

## Verificación

```bash
npm run verify
```

Valida la sintaxis de los archivos JavaScript y la integridad de los archivos JSON.

---

## Documentación

- [Instalación](docs/setup.md)
- [Arquitectura](docs/architecture.md)
- [Guía de la extensión](docs/extension-guide.md)
- [IA y NotebookLM](docs/notebooklm-setup.md)
- [Definición de diseño](DESIGN.md)
- [Contribución](CONTRIBUTING.md)
- [Seguridad](SECURITY.md)
- [Cambios](CHANGELOG.md)

## Contribución

Consulta [CONTRIBUTING.md](CONTRIBUTING.md) para conocer el flujo de ramas, la convención de commits y los estándares de código y documentación.

## Licencia

Distribuido bajo la licencia [MIT](LICENSE).
