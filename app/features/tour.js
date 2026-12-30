const DEMO_ATTR = "data-tour-demo";

function createDemoClassCard() {
    const card = document.createElement("div");
    card.className = "card tour-demo-card";
    card.setAttribute(DEMO_ATTR, "true");
    card.innerHTML = `
        <div class="card-header">
            <div class="card-header-info">
                <div class="tour-demo-badge">Ejemplo temporal</div>
                <div class="subject">Cálculo Intermedio</div>
                <div class="time-badge">09:00 - 10:40</div>
                <div class="days-row">
                    <div class="day-dot">D</div>
                    <div class="day-dot active-day">L</div>
                    <div class="day-dot">M</div>
                    <div class="day-dot active-day">M</div>
                    <div class="day-dot">J</div>
                    <div class="day-dot active-day">V</div>
                    <div class="day-dot">S</div>
                </div>
            </div>
            <div class="platform-icon" aria-hidden="true">
                <i class="ph ph-video-camera"></i>
            </div>
        </div>
        <div class="card-footer">
            <small class="status-text">Se borrará al terminar el recorrido</small>
            <div class="card-actions">
                <span class="btn-launch">Abrir</span>
                <div class="card-action-group">
                    <span class="btn-action"><i class="ph ph-plus-circle" aria-hidden="true"></i></span>
                    <span class="btn-action"><i class="ph ph-copy" aria-hidden="true"></i></span>
                    <span class="btn-action"><i class="ph ph-pencil-simple" aria-hidden="true"></i></span>
                    <span class="btn-action btn-delete"><i class="ph ph-trash" aria-hidden="true"></i></span>
                </div>
            </div>
        </div>
        <div class="progress-container">
            <div class="progress-bar"></div>
        </div>
    `;
    return card;
}

function createDemoTaskItem() {
    const li = document.createElement("li");
    li.className = "tour-demo-task";
    li.setAttribute(DEMO_ATTR, "true");
    li.innerHTML = `
        <label class="checkbox-wrapper" aria-hidden="true">
            <input type="checkbox" disabled>
            <span class="checkmark"></span>
        </label>
        <div class="task-container">
            <div class="task-header">
                <span class="task-title">Entregar hoja de trabajo</span>
                <span class="priority-badge priority-alta">Alta</span>
                <span class="tour-demo-badge">Ejemplo temporal</span>
            </div>
            <div class="task-content">
                <p class="task-text">Esta tarea es solo una demostración y desaparecerá al cerrar la guía.</p>
                <div class="task-meta-row">
                    <span class="subject-badge"><i class="ph-bold ph-book-open" aria-hidden="true"></i> Cálculo Intermedio</span>
                    <span class="task-date"><i class="ph-bold ph-calendar-blank" aria-hidden="true"></i> En 3 días</span>
                </div>
            </div>
        </div>
        <div class="task-actions" aria-hidden="true">
            <span class="delete-todo"><i class="ph-bold ph-trash"></i></span>
        </div>
    `;
    return li;
}

const openedModals = new Set();
let openedPaletteMore = false;
let previousPaletteMoreHidden = true;

function openTourModal(modalSelector) {
    const modal = document.querySelector(modalSelector);
    if (!modal) return null;
    if (!modal.classList.contains("active")) {
        modal.classList.add("active");
        modal.classList.add("is-tour-preview");
        openedModals.add(modal);
    }
    return modal;
}

function closeTourModals(keepSelector = "") {
    for (const modal of Array.from(openedModals)) {
        if (keepSelector && modal.matches(keepSelector)) continue;
        modal.classList.remove("active");
        modal.classList.remove("is-tour-preview");
        openedModals.delete(modal);
    }
}

function setPaletteMorePreview(open) {
    const primary = document.getElementById("appearance-palettes-primary");
    const panel = document.getElementById("appearance-palettes-more");
    const toggle = document.getElementById("btn-palettes-toggle");
    if (!panel || !toggle) return;
    if (open) {
        if (!openedPaletteMore) {
            previousPaletteMoreHidden = panel.hidden;
            openedPaletteMore = true;
        }
        if (primary) primary.hidden = true;
        panel.hidden = false;
        panel.scrollTop = 0;
        toggle.setAttribute("aria-expanded", "true");
        toggle.classList.add("is-open");
        const label = toggle.querySelector("span");
        if (label) label.textContent = "Principales";
    } else if (openedPaletteMore) {
        if (primary) primary.hidden = !previousPaletteMoreHidden;
        panel.hidden = previousPaletteMoreHidden;
        toggle.setAttribute("aria-expanded", String(!previousPaletteMoreHidden));
        toggle.classList.toggle("is-open", !previousPaletteMoreHidden);
        const label = toggle.querySelector("span");
        if (label) label.textContent = previousPaletteMoreHidden ? "Ver más (12)" : "Principales";
        openedPaletteMore = false;
    }
}

function cleanupDemoElements() {
    document.querySelectorAll(`[${DEMO_ATTR}="true"]`).forEach((el) => el.remove());
    closeTourModals();
    setPaletteMorePreview(false);
}

function injectDemoClass() {
    const grid = document.getElementById("grid");
    if (!grid) return null;
    const card = createDemoClassCard();
    grid.prepend(card);
    return card;
}

function injectDemoTask() {
    const list = document.getElementById("todo-list");
    if (!list) return null;
    const item = createDemoTaskItem();
    list.prepend(item);
    return item;
}

function switchToView(viewId) {
    if (!viewId) return;
    const btn = document.querySelector(`.dock-item[data-dock-target="${viewId}"]`);
    if (btn) btn.click();
}

const SECTION_TOURS = {
    resumen: [
        {
            view: "view-resumen",
            selector: ".summary-card-featured",
            title: "Resumen del día",
            text: "Aquí ves la clase activa o próxima, su tiempo restante y el acceso directo para entrar."
        },
        {
            view: "view-resumen",
            selector: ".summary-grid",
            title: "Panorama rápido",
            text: "Consulta de un vistazo el Pomodoro, las tareas pendientes y el estado de tus apuntes."
        }
    ],
    clases: [
        {
            view: "view-clases",
            selector: "#wrap-auto-sync-portal",
            title: "Sincronización automática",
            text: "Activa este interruptor para extraer tus clases, horarios y enlaces de Google Meet desde el portal."
        },
        {
            view: "view-clases",
            selector: "#btn-select-classes",
            title: "Eliminar varias clases",
            text: "Abre el modo de selección múltiple con barra flotante inferior para borrar varias tarjetas a la vez."
        },
        {
            view: "view-clases",
            selector: "#btn-add-class",
            title: "Crear una clase",
            text: "También puedes añadir clases manualmente con nombre, enlace, horario y días."
        },
        {
            view: "view-clases",
            modal: "#class-modal",
            selector: "#class-modal .modal-content",
            title: "Formulario de clase",
            text: "En este panel lateral defines el nombre, plataforma, enlace de videollamada, hora de inicio/fin y los días."
        },
        {
            view: "view-clases",
            selector: `[${DEMO_ATTR}="true"]`,
            setup: injectDemoClass,
            demo: true,
            title: "Tarjeta de ejemplo",
            text: "Así se ve una clase con su horario, días y botones para abrir, añadir tiempo extra (+), copiar enlace, editar o borrar. Este ejemplo se borra solo al salir."
        },
        {
            view: "view-clases",
            modal: "#extra-time-modal",
            selector: "#extra-time-modal .modal-content",
            title: "Submenú de tiempo extra",
            text: "Desde el botón (+) de cada clase puedes extender la hora de salida y retrasar el cierre automático de Google Meet."
        }
    ],
    tareas: [
        {
            view: "view-tareas",
            selector: "#new-todo",
            title: "Agregar tareas",
            text: "Escribe el título y añade una nueva tarea al instante."
        },
        {
            view: "view-tareas",
            selector: "#btn-upload-screenshot",
            title: "Importar desde captura",
            text: "Sube una imagen con tareas para detectarlas automáticamente con IA y revisarlas antes de guardar."
        },
        {
            view: "view-tareas",
            selector: "#filter-status",
            title: "Filtros de tareas",
            text: "Filtra por estado (Hoy, Vencidas, Pendientes o Completadas), prioridad o materia."
        },
        {
            view: "view-tareas",
            selector: "#btn-stats",
            title: "Botón de analíticas",
            text: "Abre el resumen de carga de trabajo, distribución por prioridad y días con muchas entregas."
        },
        {
            view: "view-tareas",
            modal: "#analytics-modal",
            selector: "#analytics-modal .modal-content",
            title: "Panel de analíticas",
            text: "Aquí revisas cuántas tareas hay por prioridad y qué días tienen sobrecarga."
        },
        {
            view: "view-tareas",
            selector: `[${DEMO_ATTR}="true"]`,
            setup: injectDemoTask,
            demo: true,
            title: "Tarea de ejemplo",
            text: "Pulsa cualquier tarjeta real para editar todos sus detalles o arrástrala al calendario. Este ejemplo no se guarda y se elimina al salir."
        }
    ],
    calendario: [
        {
            view: "view-calendario",
            selector: "#btn-prev-month",
            title: "Cambiar de mes",
            text: "Usa las flechas superiores para moverte entre meses y planificar entregas futuras."
        },
        {
            view: "view-calendario",
            selector: "#calendar-grid",
            title: "Calendario de entregas",
            text: "Visualiza tus tareas por fecha y arrástralas entre días para reprogramarlas. En móvil se muestran barras por prioridad."
        }
    ],
    notas: [
        {
            view: "view-notas",
            selector: "#btn-clear-transcript",
            title: "Transcripción en vivo",
            text: "El panel izquierdo recibe lo que se habla en Google Meet; este botón permite limpiar la transcripción."
        },
        {
            view: "view-notas",
            selector: "#class-notes",
            title: "Editor en Markdown",
            text: "Escribe apuntes y resúmenes con soporte para encabezados, listas, código y citas."
        },
        {
            view: "view-notas",
            selector: "#btn-notes-preview",
            title: "Barra de herramientas",
            text: "Alterna edición y vista previa Markdown, copia, descarga en .md, guarda en el historial o borra el apunte."
        },
        {
            view: "view-notas",
            modal: "#notes-history-modal",
            selector: "#notes-history-modal .modal-content",
            title: "Historial de apuntes",
            text: "Desde aquí recuperas apuntes guardados manualmente y resúmenes generados al finalizar una clase."
        }
    ],
    pomodoro: [
        {
            view: "view-pomodoro",
            selector: "#btn-pomodoro-start",
            title: "Controles del bloque",
            text: "Inicia, pausa o reinicia la sesión. Al terminar un bloque aparecerá Aceptar para registrar el tiempo."
        },
        {
            view: "view-pomodoro",
            selector: ".pomodoro-settings",
            title: "Duración personalizada",
            text: "Ajusta los minutos de trabajo y de descanso según tu ritmo de estudio."
        },
        {
            view: "view-pomodoro",
            selector: "#btn-pomodoro-reset-stats",
            title: "Estadísticas de enfoque",
            text: "Consulta el tiempo acumulado de trabajo y descanso, o reinícialo al iniciar una nueva jornada."
        }
    ],
    tiempos: [
        {
            view: "view-tiempos",
            selector: ".timer-card",
            title: "Tarjetas de tiempo",
            text: "Pulsa una tarjeta para expandirla en vista de enfoque y usa Escape o clic fuera para volver."
        },
        {
            view: "view-tiempos",
            modal: "#timer-config-modal",
            selector: "#timer-config-modal .modal-content",
            title: "Configurar categoría",
            text: "El icono de lápiz abre este submenú para renombrar el temporizador y definir una meta diaria con barra de progreso."
        }
    ],
    api: [
        {
            selector: "#menu-api-btn",
            title: "Acceso a API y NotebookLM",
            text: "Pulsa el icono de llave en la barra lateral para configurar la inteligencia artificial."
        },
        {
            modal: "#api-config-modal",
            selector: "#api-config-modal .modal-content",
            title: "Submenú de API y NotebookLM",
            text: "Guarda tu API Key de IA localmente en el navegador y gestiona la conexión con NotebookLM."
        }
    ],
    apariencia: [
        {
            selector: "#btn-theme-toggle",
            title: "Acceso a Apariencia",
            text: "Pulsa el icono de paleta en la parte inferior de la barra lateral para personalizar todo el diseño."
        },
        {
            modal: "#appearance-modal",
            selector: "#appearance-modal .appearance-segment",
            title: "Modo Claro, Oscuro o Sistema",
            text: "Elige el modo base de la interfaz; en Sistema se adapta automáticamente a tu equipo."
        },
        {
            modal: "#appearance-modal",
            selector: "#appearance-modal .appearance-palettes",
            title: "Paletas principales",
            text: "Selecciona entre 6 paletas diseñadas para modo claro y oscuro."
        },
        {
            modal: "#appearance-modal",
            setup: () => setPaletteMorePreview(true),
            selector: "#appearance-palettes-more",
            title: "Más paletas y acento propio",
            text: "Desplázate sin barra de scroll para elegir entre 12 paletas adicionales o define tu propio color de acento con el selector."
        },
        {
            modal: "#appearance-modal",
            selector: "#appearance-font-select",
            title: "Tipografía",
            text: "Cambia la fuente de toda la aplicación desde este selector desplegable."
        },
        {
            modal: "#appearance-modal",
            selector: "#btn-wallpaper-pick",
            title: "Fondo de pantalla",
            text: "Carga una imagen local para el área principal y regula su atenuación; la barra lateral mantiene color sólido."
        }
    ]
};

const FULL_TOUR_KEYS = ["resumen", "clases", "tareas", "calendario", "notas", "pomodoro", "tiempos", "api", "apariencia"];

function ensureTourElements() {
    let layer = document.getElementById("tour-layer");
    if (layer) return layer;

    layer = document.createElement("div");
    layer.id = "tour-layer";
    layer.className = "tour-layer";
    layer.hidden = true;
    layer.innerHTML = `
        <div id="tour-backdrop" class="tour-backdrop" aria-hidden="true"></div>
        <div id="tour-spotlight" class="tour-spotlight" aria-hidden="true"></div>
        <div id="tour-popover" class="tour-popover" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text">
            <div class="tour-popover-head">
                <div class="tour-step-meta">
                    <span id="tour-step-count" class="tour-step-count">Paso 1 de 1</span>
                    <span id="tour-demo-pill" class="tour-demo-badge" hidden>Ejemplo temporal</span>
                </div>
                <button id="tour-btn-close" class="tour-close-btn" type="button" aria-label="Cerrar recorrido" title="Cerrar">
                    <i class="ph-bold ph-x" aria-hidden="true"></i>
                </button>
            </div>
            <h3 id="tour-title" class="tour-title"></h3>
            <p id="tour-text" class="tour-text"></p>
            <div class="tour-progress" aria-hidden="true">
                <div id="tour-progress-bar" class="tour-progress-bar"></div>
            </div>
            <div class="tour-actions">
                <button id="tour-btn-prev" class="btn-secondary tour-nav-btn" type="button">Anterior</button>
                <button id="tour-btn-next" class="btn-action-primary tour-nav-btn" type="button">Siguiente</button>
            </div>
        </div>
    `;
    document.body.appendChild(layer);
    return layer;
}

export function initTour() {
    const infoModal = document.getElementById("info-modal");
    const fullTourBtn = document.getElementById("btn-start-full-tour");
    const layer = ensureTourElements();
    const backdrop = document.getElementById("tour-backdrop");
    const spotlight = document.getElementById("tour-spotlight");
    const popover = document.getElementById("tour-popover");
    const stepCount = document.getElementById("tour-step-count");
    const demoPill = document.getElementById("tour-demo-pill");
    const titleEl = document.getElementById("tour-title");
    const textEl = document.getElementById("tour-text");
    const progressBar = document.getElementById("tour-progress-bar");
    const btnClose = document.getElementById("tour-btn-close");
    const btnPrev = document.getElementById("tour-btn-prev");
    const btnNext = document.getElementById("tour-btn-next");

    let activeSteps = [];
    let currentIndex = 0;
    let isOpen = false;
    let repositionRaf = null;
    let renderTimer = null;

    function resolveTarget(step) {
        if (!step?.selector) return null;
        let el = document.querySelector(step.selector);
        if (!el) return null;
        const customSelect = el.closest?.(".orbis-select");
        if (customSelect) {
            el = customSelect;
        } else if (el.tagName === "SELECT" && el.nextElementSibling?.classList.contains("orbis-select")) {
            el = el.nextElementSibling;
        }
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return null;
        return el;
    }

    function positionOverlay(step) {
        if (!isOpen || !step) return;
        const target = resolveTarget(step);
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const popRect = popover.getBoundingClientRect();
        const popW = Math.min(360, vw - 24);
        const popH = popRect.height || 210;
        const gap = 14;

        popover.style.width = `${popW}px`;

        if (!target) {
            backdrop.hidden = false;
            spotlight.hidden = true;
            popover.style.left = `${Math.max(12, (vw - popW) / 2)}px`;
            popover.style.top = `${Math.max(12, (vh - popH) / 2)}px`;
            return;
        }

        backdrop.hidden = true;
        spotlight.hidden = false;
        const pad = 8;
        const r = target.getBoundingClientRect();
        const sTop = Math.max(4, r.top - pad);
        const sLeft = Math.max(4, r.left - pad);
        const sWidth = Math.min(vw - sLeft - 4, r.width + pad * 2);
        const sHeight = Math.min(vh - sTop - 4, r.height + pad * 2);

        spotlight.style.top = `${sTop}px`;
        spotlight.style.left = `${sLeft}px`;
        spotlight.style.width = `${Math.max(24, sWidth)}px`;
        spotlight.style.height = `${Math.max(24, sHeight)}px`;

        const spaceBelow = vh - (sTop + sHeight);
        const spaceAbove = sTop;
        const spaceRight = vw - (sLeft + sWidth);
        const spaceLeft = sLeft;

        let left = sLeft;
        let top = sTop + sHeight + gap;

        const preferSide = Boolean(step.modal);
        if (preferSide && spaceRight >= popW + gap) {
            left = sLeft + sWidth + gap;
            top = Math.min(Math.max(12, sTop), vh - popH - 12);
        } else if (preferSide && spaceLeft >= popW + gap) {
            left = sLeft - popW - gap;
            top = Math.min(Math.max(12, sTop), vh - popH - 12);
        } else if (spaceBelow >= popH + gap) {
            top = sTop + sHeight + gap;
            left = Math.min(Math.max(12, sLeft), vw - popW - 12);
        } else if (spaceAbove >= popH + gap) {
            top = sTop - popH - gap;
            left = Math.min(Math.max(12, sLeft), vw - popW - 12);
        } else if (spaceRight >= popW + gap) {
            left = sLeft + sWidth + gap;
            top = Math.min(Math.max(12, sTop), vh - popH - 12);
        } else if (spaceLeft >= popW + gap) {
            left = sLeft - popW - gap;
            top = Math.min(Math.max(12, sTop), vh - popH - 12);
        } else {
            left = Math.max(12, (vw - popW) / 2);
            top = Math.max(12, vh - popH - 16);
        }

        popover.style.left = `${left}px`;
        popover.style.top = `${top}px`;
    }

    function scheduleReposition() {
        if (!isOpen) return;
        if (repositionRaf) cancelAnimationFrame(repositionRaf);
        repositionRaf = requestAnimationFrame(() => {
            positionOverlay(activeSteps[currentIndex]);
        });
    }

    function stopTour() {
        if (renderTimer) {
            clearTimeout(renderTimer);
            renderTimer = null;
        }
        isOpen = false;
        activeSteps = [];
        currentIndex = 0;
        layer.hidden = true;
        cleanupDemoElements();
    }

    function renderStep(index) {
        if (renderTimer) {
            clearTimeout(renderTimer);
            renderTimer = null;
        }
        if (!activeSteps.length) {
            stopTour();
            return;
        }
        currentIndex = Math.max(0, Math.min(index, activeSteps.length - 1));
        const step = activeSteps[currentIndex];

        document.querySelectorAll(`[${DEMO_ATTR}="true"]`).forEach((el) => el.remove());
        closeTourModals(step.modal || "");
        if (!step.setup || step.selector !== "#appearance-palettes-more") {
            setPaletteMorePreview(false);
        }

        if (step.view) {
            switchToView(step.view);
        }
        let waitedForModal = false;
        if (step.modal) {
            const modalEl = document.querySelector(step.modal);
            waitedForModal = Boolean(modalEl && !modalEl.classList.contains("active"));
            openTourModal(step.modal);
        }
        if (typeof step.setup === "function") {
            step.setup();
        }

        stepCount.textContent = `Paso ${currentIndex + 1} de ${activeSteps.length}`;
        demoPill.hidden = !step.demo;
        titleEl.textContent = step.title;
        textEl.textContent = step.text;
        progressBar.style.width = `${((currentIndex + 1) / activeSteps.length) * 100}%`;

        btnPrev.disabled = currentIndex === 0;
        btnNext.textContent = currentIndex === activeSteps.length - 1 ? "Finalizar" : "Siguiente";

        layer.hidden = false;

        const alignStep = () => {
            if (!isOpen || activeSteps[currentIndex] !== step) return;
            const target = resolveTarget(step);
            if (target && typeof target.scrollIntoView === "function") {
                target.scrollIntoView({ behavior: "auto", block: "nearest", inline: "nearest" });
            }
            requestAnimationFrame(() => positionOverlay(step));
        };

        renderTimer = setTimeout(alignStep, waitedForModal ? 260 : 40);
    }

    function startTour(tourId) {
        infoModal?.classList.remove("active");
        const steps = tourId === "full"
            ? FULL_TOUR_KEYS.flatMap((key) => SECTION_TOURS[key] || [])
            : (SECTION_TOURS[tourId] || []);

        if (!steps.length) return;
        activeSteps = steps;
        currentIndex = 0;
        isOpen = true;
        renderStep(0);
        btnNext.focus();
    }

    fullTourBtn?.addEventListener("click", () => startTour("full"));

    document.querySelectorAll("[data-tour-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-tour-id");
            if (id) startTour(id);
        });
    });

    btnClose?.addEventListener("click", stopTour);
    backdrop?.addEventListener("click", stopTour);

    btnPrev?.addEventListener("click", () => {
        if (currentIndex > 0) renderStep(currentIndex - 1);
    });

    btnNext?.addEventListener("click", () => {
        if (currentIndex >= activeSteps.length - 1) {
            stopTour();
        } else {
            renderStep(currentIndex + 1);
        }
    });

    document.addEventListener("keydown", (e) => {
        if (!isOpen) return;
        if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            stopTour();
        } else if (e.key === "ArrowRight") {
            e.preventDefault();
            if (currentIndex < activeSteps.length - 1) renderStep(currentIndex + 1);
        } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            if (currentIndex > 0) renderStep(currentIndex - 1);
        }
    }, true);

    window.addEventListener("resize", scheduleReposition);
    window.addEventListener("scroll", scheduleReposition, true);
    window.addEventListener("beforeunload", cleanupDemoElements);
}
