import { defaultClasses } from "../data/default-classes.js";

function loadClasses() {
    const raw = localStorage.getItem("devScheduleClasses");
    if (!raw) {
        return [...defaultClasses];
    }

    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...defaultClasses];
    } catch {
        return [...defaultClasses];
    }
}

function loadTasks() {
    try {
        const parsed = JSON.parse(localStorage.getItem("devScheduleTasks") || "[]");
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function loadTimersState() {
    const defaultTimers = {
        estudio: { accumulated: 0, startTime: 0, isRunning: false, label: "Estudio", goalMinutes: 0 },
        trabajo: { accumulated: 0, startTime: 0, isRunning: false, label: "Trabajo", goalMinutes: 0 },
        ejercicio: { accumulated: 0, startTime: 0, isRunning: false, label: "Ejercicio", goalMinutes: 0 },
        ocio: { accumulated: 0, startTime: 0, isRunning: false, label: "Ocio", goalMinutes: 0 }
    };
    try {
        const raw = localStorage.getItem("devScheduleTimers");
        if (raw) {
            const parsed = JSON.parse(raw);
            const merged = {};
            for (const key in defaultTimers) {
                merged[key] = {
                    ...defaultTimers[key],
                    ...(parsed?.[key] && typeof parsed[key] === "object" ? parsed[key] : {})
                };
                if (!merged[key].label || typeof merged[key].label !== "string") {
                    merged[key].label = defaultTimers[key].label;
                }
                const goal = Number(merged[key].goalMinutes);
                merged[key].goalMinutes = Number.isFinite(goal) && goal > 0 ? Math.round(goal) : 0;
            }
            return merged;
        }
    } catch (e) {}
    return defaultTimers;
}

const defaultPomodoroState = {
    isRunning: false,
    isWorkTime: true,
    timeLeft: 1500,
    totalTime: 1500,
    totalWorkSeconds: 0,
    totalBreakSeconds: 0,
    interval: null,
    endTimestamp: 0,
    workMinutes: 25,
    breakMinutes: 5,
    isWaitingAcceptance: false,
    waitingSince: 0
};

function loadPomodoroState() {
    const raw = localStorage.getItem("devSchedulePomodoro");
    if (!raw) return { ...defaultPomodoroState };

    try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") {
            return { ...defaultPomodoroState };
        }

        return {
            ...defaultPomodoroState,
            ...parsed,
            interval: null,
            timeLeft: Number(parsed.timeLeft) > 0 ? parsed.timeLeft : defaultPomodoroState.timeLeft,
            totalTime: Number(parsed.totalTime) > 0 ? parsed.totalTime : defaultPomodoroState.totalTime,
            totalWorkSeconds: Number(parsed.totalWorkSeconds) >= 0 ? parsed.totalWorkSeconds : 0,
            totalBreakSeconds: Number(parsed.totalBreakSeconds) >= 0 ? parsed.totalBreakSeconds : 0,
            endTimestamp: Number(parsed.endTimestamp) > 0 ? parsed.endTimestamp : 0,
            workMinutes: Number(parsed.workMinutes) >= 1 ? parsed.workMinutes : defaultPomodoroState.workMinutes,
            breakMinutes: Number(parsed.breakMinutes) >= 1 ? parsed.breakMinutes : defaultPomodoroState.breakMinutes,
            isWaitingAcceptance: Boolean(parsed.isWaitingAcceptance),
            waitingSince: Number(parsed.waitingSince) > 0 ? parsed.waitingSince : 0
        };
    } catch {
        return { ...defaultPomodoroState };
    }
}

export const state = {
    classes: loadClasses(),
    tasks: loadTasks(),
    autoJoinState: {},
    currentCalendarDate: new Date(),
    timers: loadTimersState(),
    pomodoroState: loadPomodoroState()
};

export function saveClasses() {
    try {
        localStorage.setItem("devScheduleClasses", JSON.stringify(state.classes));
    } catch (e) {
        console.warn("[State] No se pudo guardar devScheduleClasses en localStorage (cuota excedida).");
    }
}

export function saveTasks() {
    try {
        localStorage.setItem("devScheduleTasks", JSON.stringify(state.tasks));
    } catch (e) {
        console.warn("[State] No se pudo guardar devScheduleTasks en localStorage (cuota excedida).");
    }
}

export function saveTimersState() {
    try {
        const timersToSave = {};
        for (const key in state.timers) {
            timersToSave[key] = {
                accumulated: state.timers[key].accumulated,
                startTime: state.timers[key].startTime,
                isRunning: state.timers[key].isRunning,
                label: state.timers[key].label || key,
                goalMinutes: Number(state.timers[key].goalMinutes) > 0 ? Math.round(Number(state.timers[key].goalMinutes)) : 0
            };
        }
        localStorage.setItem("devScheduleTimers", JSON.stringify(timersToSave));
    } catch (e) {
        console.warn("[State] No se pudo guardar devScheduleTimers en localStorage (cuota excedida).");
    }
}

export function savePomodoroState() {
    try {
        const { interval, ...persisted } = state.pomodoroState;
        localStorage.setItem("devSchedulePomodoro", JSON.stringify(persisted));
    } catch (e) {
        console.warn("[State] No se pudo guardar devSchedulePomodoro en localStorage (cuota excedida).");
    }
}