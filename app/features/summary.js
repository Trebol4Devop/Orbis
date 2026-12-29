import { state } from "../core/state.js";

const PRIORITY_RANK = {
    alta: 0,
    media: 1,
    normal: 2
};

function formatDuration(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(safe / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    if (hours > 0) {
        return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
}

function formatClock(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const minutes = Math.floor(safe / 60);
    const seconds = safe % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function parseMinutes(hhmm) {
    if (!hhmm || !hhmm.includes(":")) return null;
    const [h, m] = hhmm.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
}

function formatCountdownMinutes(mins) {
    const safe = Math.max(0, Math.ceil(mins));
    const hours = Math.floor(safe / 60);
    const rem = safe % 60;
    if (hours > 0) {
        return `${hours}h ${rem}m`;
    }
    return `${rem} min`;
}

function navigateTo(viewId) {
    const target = document.querySelector(`.dock-item[data-dock-target="${viewId}"]`);
    if (target) target.click();
}

function renderSummaryClass(now) {
    const titleEl = document.getElementById("summary-class-title");
    const metaEl = document.getElementById("summary-class-meta");
    const timerEl = document.getElementById("summary-class-timer");
    const subEl = document.getElementById("summary-class-timer-label");
    const barEl = document.getElementById("summary-class-bar");
    const actionEl = document.getElementById("summary-class-action");
    if (!titleEl || !metaEl || !timerEl || !subEl || !barEl || !actionEl) return;

    const currentDay = now.getDay();
    const currentMin = now.getHours() * 60 + now.getMinutes();

    const todayClasses = (state.classes || [])
        .filter((cls) => cls.id !== 0 && Array.isArray(cls.days) && cls.days.includes(currentDay))
        .map((cls) => {
            const start = parseMinutes(cls.startTime);
            const end = parseMinutes(cls.endTime);
            return { ...cls, start, end };
        })
        .filter((cls) => cls.start !== null && cls.end !== null && cls.end > cls.start)
        .sort((a, b) => a.start - b.start);

    const active = todayClasses.find((cls) => currentMin >= cls.start && currentMin < cls.end);
    const upcoming = todayClasses.find((cls) => cls.start > currentMin);

    if (active) {
        const total = active.end - active.start;
        const elapsed = currentMin - active.start;
        const pct = Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
        const remaining = active.end - currentMin;

        titleEl.textContent = active.name || "Clase";
        metaEl.textContent = `${active.startTime} – ${active.endTime}${active.platform ? ` · ${active.platform}` : ""}`;
        timerEl.textContent = formatCountdownMinutes(remaining);
        subEl.textContent = `Restantes · ${pct}% completado`;
        barEl.style.width = `${pct}%`;
        actionEl.textContent = "Abrir clase";
        actionEl.onclick = () => {
            if (active.url) {
                window.open(active.url, "_blank", "noopener,noreferrer");
            } else {
                navigateTo("view-clases");
            }
        };
        return;
    }

    if (upcoming) {
        const until = upcoming.start - currentMin;
        titleEl.textContent = upcoming.name || "Próxima clase";
        metaEl.textContent = `${upcoming.startTime} – ${upcoming.endTime}${upcoming.platform ? ` · ${upcoming.platform}` : ""}`;
        timerEl.textContent = formatCountdownMinutes(until);
        subEl.textContent = "Para iniciar";
        barEl.style.width = "0%";
        actionEl.textContent = "Ver clases";
        actionEl.onclick = () => navigateTo("view-clases");
        return;
    }

    const totalClasses = (state.classes || []).filter((cls) => cls.id !== 0).length;
    titleEl.textContent = "Sin clases pendientes hoy";
    metaEl.textContent = totalClasses > 0
        ? `${totalClasses} ${totalClasses === 1 ? "clase registrada" : "clases registradas"} en tu horario`
        : "Agrega tus clases para ver el seguimiento del día";
    timerEl.textContent = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    subEl.textContent = "Hora actual";
    barEl.style.width = "0%";
    actionEl.textContent = "Ver clases";
    actionEl.onclick = () => navigateTo("view-clases");
}

function renderSummaryPomodoro() {
    const timeEl = document.getElementById("summary-pomo-time");
    const modeEl = document.getElementById("summary-pomo-mode");
    const barEl = document.getElementById("summary-pomo-bar");
    const workedEl = document.getElementById("summary-pomo-worked");
    if (!timeEl || !modeEl || !barEl || !workedEl) return;

    const p = state.pomodoroState;
    const total = p.totalTime > 0 ? p.totalTime : (p.workMinutes || 25) * 60;
    const remaining = Math.max(0, p.timeLeft ?? total);
    const pct = Math.min(100, Math.max(0, Math.round(((total - remaining) / total) * 100)));

    timeEl.textContent = formatClock(remaining);
    if (p.isWaitingAcceptance) {
        modeEl.textContent = "Esperando confirmación";
    } else if (p.isRunning) {
        modeEl.textContent = p.isWorkTime ? "Trabajo en curso" : "Descanso en curso";
    } else {
        modeEl.textContent = p.isWorkTime ? "Listo para trabajar" : "Listo para descanso";
    }
    barEl.style.width = `${pct}%`;
    workedEl.textContent = `Acumulado: ${formatDuration(p.totalWorkSeconds || 0)}`;
}

function renderSummaryTasks() {
    const countEl = document.getElementById("summary-tasks-count");
    const listEl = document.getElementById("summary-tasks-list");
    if (!countEl || !listEl) return;

    const pending = (state.tasks || [])
        .filter((task) => !task.completed)
        .sort((a, b) => {
            const pa = PRIORITY_RANK[a.priority] ?? 2;
            const pb = PRIORITY_RANK[b.priority] ?? 2;
            if (pa !== pb) return pa - pb;
            if (a.date && b.date) return a.date.localeCompare(b.date);
            if (a.date) return -1;
            if (b.date) return 1;
            return 0;
        });

    countEl.textContent = String(pending.length);
    listEl.textContent = "";

    if (pending.length === 0) {
        const empty = document.createElement("li");
        empty.className = "summary-task-empty";
        empty.textContent = "Sin tareas pendientes";
        listEl.appendChild(empty);
        return;
    }

    pending.slice(0, 4).forEach((task) => {
        const item = document.createElement("li");
        item.className = "summary-task-item";

        const dot = document.createElement("span");
        dot.className = `summary-priority-dot priority-${task.priority || "normal"}`;
        dot.setAttribute("aria-hidden", "true");

        const text = document.createElement("span");
        text.className = "summary-task-name";
        text.textContent = task.name || "Tarea sin título";

        item.appendChild(dot);
        item.appendChild(text);

        if (task.subject) {
            const subject = document.createElement("span");
            subject.className = "summary-task-subject";
            subject.textContent = task.subject;
            item.appendChild(subject);
        }

        listEl.appendChild(item);
    });
}

function renderSummaryNotesAndTimers() {
    const timersEl = document.getElementById("summary-timers-total");
    const notesEl = document.getElementById("summary-notes-status");
    const transcriptEl = document.getElementById("summary-transcript-status");
    if (!timersEl || !notesEl || !transcriptEl) return;

    const now = Date.now();
    let totalMs = 0;
    Object.values(state.timers || {}).forEach((timer) => {
        if (!timer) return;
        totalMs += timer.accumulated || 0;
        if (timer.isRunning && timer.startTime > 0) {
            totalMs += Math.max(0, now - timer.startTime);
        }
    });
    timersEl.textContent = formatDuration(totalMs / 1000);

    const savedNotes = (localStorage.getItem("devschedule_notes") || "").trim();
    if (savedNotes) {
        const words = savedNotes.split(/\s+/).filter(Boolean).length;
        notesEl.textContent = `${words} ${words === 1 ? "palabra" : "palabras"} en apuntes`;
    } else {
        notesEl.textContent = "Sin apuntes guardados";
    }

    const savedTranscript = (localStorage.getItem("devschedule_transcript") || "").trim();
    const hasTranscript = savedTranscript && !savedTranscript.includes("waiting-text");
    transcriptEl.textContent = hasTranscript ? "Transcripción disponible" : "Sin transcripción activa";
}

function formatTodayLabel(now) {
    try {
        const text = new Intl.DateTimeFormat("es", {
            weekday: "long",
            day: "numeric",
            month: "long"
        }).format(now);
        return text.charAt(0).toUpperCase() + text.slice(1);
    } catch {
        return "";
    }
}

export function renderSummary() {
    const now = new Date();
    const dateEl = document.getElementById("summary-date");
    if (dateEl) dateEl.textContent = formatTodayLabel(now);

    renderSummaryClass(now);
    renderSummaryPomodoro();
    renderSummaryTasks();
    renderSummaryNotesAndTimers();
}

export function initSummary() {
    document.querySelectorAll("[data-summary-nav]").forEach((btn) => {
        btn.addEventListener("click", () => {
            navigateTo(btn.getAttribute("data-summary-nav"));
        });
    });

    window.addEventListener("devschedule:viewchange", (event) => {
        if (event.detail?.viewId === "view-resumen") {
            renderSummary();
        }
    });

    renderSummary();
    setInterval(() => {
        const view = document.getElementById("view-resumen");
        if (view && view.classList.contains("active")) {
            renderSummary();
        }
    }, 1000);
}
