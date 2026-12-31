import { state, savePomodoroState } from "../core/state.js";
import { customAlert, customConfirm } from "../core/alerts.js";
import { playNotificationSound, notify } from "../core/notifications.js";
import { grantCompanionReward, notifyCompanionEvent } from "../core/companion-stage.js";

const pomodoroTime = document.getElementById("pomodoro-time");
const pomodoroStatus = document.getElementById("pomodoro-status");
const pomodoroBar = document.getElementById("pomodoro-bar");
const btnPomodoroStart = document.getElementById("btn-pomodoro-start");
const btnPomodoroPause = document.getElementById("btn-pomodoro-pause");
const btnPomodoroAccept = document.getElementById("btn-pomodoro-accept");
const btnPomodoroReset = document.getElementById("btn-pomodoro-reset");
const pomodoroWorkTime = document.getElementById("pomodoro-work-time");
const pomodoroBreakTime = document.getElementById("pomodoro-break-time");
const pomodoroWorkTimeStat = document.getElementById("pomodoro-work-time-stat");
const pomodoroBreakTimeStat = document.getElementById("pomodoro-break-time-stat");
const pomodoroTotalTimeStat = document.getElementById("pomodoro-total-time-stat");
const btnPomodoroResetStats = document.getElementById("btn-pomodoro-reset-stats");

function getPomodoroMinutes(inputEl, fallbackMinutes) {
    const raw = parseInt(inputEl.value, 10);
    if (Number.isNaN(raw) || raw < 1) {
        inputEl.value = String(fallbackMinutes);
        return fallbackMinutes;
    }
    return raw;
}

function getCurrentModeSeconds() {
    const minutes = state.pomodoroState.isWorkTime
        ? getPomodoroMinutes(pomodoroWorkTime, state.pomodoroState.workMinutes)
        : getPomodoroMinutes(pomodoroBreakTime, state.pomodoroState.breakMinutes);
    return minutes * 60;
}

export function updatePomodoroDisplay() {
    const mins = Math.floor(state.pomodoroState.timeLeft / 60);
    const secs = state.pomodoroState.timeLeft % 60;
    pomodoroTime.textContent = `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;

    const progress = state.pomodoroState.totalTime > 0
        ? ((state.pomodoroState.totalTime - state.pomodoroState.timeLeft) / state.pomodoroState.totalTime) * 100
        : 0;
    pomodoroBar.style.width = `${progress}%`;

    if (state.pomodoroState.isWaitingAcceptance) {
        pomodoroStatus.textContent = state.pomodoroState.isWorkTime ? "Sesión Completada (Esperando)" : "Descanso Terminado (Esperando)";
        if (btnPomodoroAccept) btnPomodoroAccept.style.display = "flex";
        if (btnPomodoroStart) btnPomodoroStart.style.display = "none";
        if (btnPomodoroPause) btnPomodoroPause.style.display = "none";
    } else {
        pomodoroStatus.textContent = state.pomodoroState.isWorkTime ? "Tiempo de trabajo" : "Descanso";
        if (btnPomodoroAccept) btnPomodoroAccept.style.display = "none";
        if (state.pomodoroState.isRunning) {
            if (btnPomodoroStart) btnPomodoroStart.style.display = "none";
            if (btnPomodoroPause) btnPomodoroPause.style.display = "flex";
        } else {
            if (btnPomodoroStart) btnPomodoroStart.style.display = "flex";
            if (btnPomodoroPause) btnPomodoroPause.style.display = "none";
        }
    }

    const formatTime = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        return h > 0 ? `${h}h ${m}m` : `${m}m`;
    };

    if (pomodoroWorkTimeStat) {
        pomodoroWorkTimeStat.textContent = formatTime(state.pomodoroState.totalWorkSeconds);
    }
    if (pomodoroBreakTimeStat) {
        pomodoroBreakTimeStat.textContent = formatTime(state.pomodoroState.totalBreakSeconds);
    }
    if (pomodoroTotalTimeStat) {
        const totalSecs = state.pomodoroState.totalWorkSeconds + state.pomodoroState.totalBreakSeconds;
        pomodoroTotalTimeStat.textContent = formatTime(totalSecs);
    }
}

function tickPomodoro() {
    if (state.pomodoroState.isWaitingAcceptance) return;

    const remaining = Math.max(0, Math.ceil((state.pomodoroState.endTimestamp - Date.now()) / 1000));
    state.pomodoroState.timeLeft = remaining;
    updatePomodoroDisplay();

    if (remaining <= 0) {
        clearInterval(state.pomodoroState.interval);
        state.pomodoroState.interval = null;
        state.pomodoroState.isWaitingAcceptance = true;
        state.pomodoroState.waitingSince = Date.now();
        state.pomodoroState.isRunning = false;
        
        updatePomodoroDisplay();
        savePomodoroState();
        
        const acceptFn = () => {
            if (state.pomodoroState.isWaitingAcceptance) {
                acceptPomodoroTransition();
            }
        };

        if (state.pomodoroState.isWorkTime) {
            notify("Pomodoro Completado", "Haz clic aquí para iniciar tu descanso.", acceptFn);
            customAlert("Sesión completada. Presiona Aceptar para comenzar el descanso.");
        } else {
            notify("Descanso Terminado", "Haz clic aquí para volver al trabajo.", acceptFn);
            customAlert("Descanso terminado. Presiona Aceptar para volver al trabajo.");
        }
    } else {
        savePomodoroState();
    }
}

export function acceptPomodoroTransition() {
    if (!state.pomodoroState.isWaitingAcceptance) return;
    
    // Calculate extra time waited before accepting
    const extraTime = Math.max(0, Math.floor((Date.now() - state.pomodoroState.waitingSince) / 1000));

    state.pomodoroState.isWaitingAcceptance = false;
    state.pomodoroState.waitingSince = 0;

    if (state.pomodoroState.isWorkTime) {
        const completedMins = state.pomodoroState.workMinutes;
        state.pomodoroState.totalWorkSeconds += (state.pomodoroState.workMinutes * 60) + extraTime;
        state.pomodoroState.isWorkTime = false;
        state.pomodoroState.timeLeft = state.pomodoroState.breakMinutes * 60;
        state.pomodoroState.totalTime = state.pomodoroState.timeLeft;
        grantCompanionReward({
            xp: 25,
            treats: 0,
            reason: "done",
            targetEl: btnPomodoroAccept,
            celebrate: true,
            title: "Pomodoro completado",
            subtitle: `Completaste ${completedMins} min de enfoque.`
        });
    } else {
        state.pomodoroState.totalBreakSeconds += (state.pomodoroState.breakMinutes * 60) + extraTime;
        state.pomodoroState.isWorkTime = true;
        state.pomodoroState.timeLeft = state.pomodoroState.workMinutes * 60;
        state.pomodoroState.totalTime = state.pomodoroState.timeLeft;
    }

    state.pomodoroState.isRunning = true;
    state.pomodoroState.endTimestamp = Date.now() + state.pomodoroState.timeLeft * 1000;
    savePomodoroState();
    startPomodoroInterval();
    updatePomodoroDisplay();
}

function startPomodoroInterval() {
    if (state.pomodoroState.interval) {
        clearInterval(state.pomodoroState.interval);
    }
    state.pomodoroState.interval = setInterval(tickPomodoro, 1000);
}

function syncPomodoroFromStorage() {
    if (state.pomodoroState.isWaitingAcceptance) {
        return;
    }
    
    if (!state.pomodoroState.isRunning || state.pomodoroState.endTimestamp <= 0) {
        return;
    }

    const now = Date.now();
    let endTimestamp = state.pomodoroState.endTimestamp;
    let remaining = Math.ceil((endTimestamp - now) / 1000);
    
    if (remaining > 0) {
        state.pomodoroState.timeLeft = remaining;
        state.pomodoroState.totalTime = state.pomodoroState.isWorkTime
            ? state.pomodoroState.workMinutes * 60
            : state.pomodoroState.breakMinutes * 60;
        return;
    }

    // If it was running and finished while away, we stop it at the exact moment it finished, 
    // and wait for acceptance now.
    state.pomodoroState.isWaitingAcceptance = true;
    state.pomodoroState.waitingSince = endTimestamp; 
    state.pomodoroState.timeLeft = 0;
    state.pomodoroState.isRunning = false;
    state.pomodoroState.endTimestamp = 0;
}

function startPomodoro() {
    if (state.pomodoroState.isWaitingAcceptance) {
        acceptPomodoroTransition();
        return;
    }

    if (state.pomodoroState.isRunning) return;

    if (state.pomodoroState.timeLeft <= 0) {
        state.pomodoroState.timeLeft = getCurrentModeSeconds();
        state.pomodoroState.totalTime = state.pomodoroState.timeLeft;
    }

    state.pomodoroState.isRunning = true;
    pomodoroWorkTime.disabled = true;
    pomodoroBreakTime.disabled = true;
    state.pomodoroState.workMinutes = getPomodoroMinutes(pomodoroWorkTime, state.pomodoroState.workMinutes);
    state.pomodoroState.breakMinutes = getPomodoroMinutes(pomodoroBreakTime, state.pomodoroState.breakMinutes);
    state.pomodoroState.endTimestamp = Date.now() + state.pomodoroState.timeLeft * 1000;
    
    updatePomodoroDisplay();
    savePomodoroState();
    startPomodoroInterval();
    if (state.pomodoroState.isWorkTime) {
        notifyCompanionEvent("start");
    }
}

function pausePomodoro() {
    if (state.pomodoroState.isWaitingAcceptance) return;
    if (!state.pomodoroState.isRunning) return;

    state.pomodoroState.timeLeft = Math.max(0, Math.ceil((state.pomodoroState.endTimestamp - Date.now()) / 1000));
    state.pomodoroState.isRunning = false;
    clearInterval(state.pomodoroState.interval);
    state.pomodoroState.interval = null;
    state.pomodoroState.endTimestamp = 0;
    
    updatePomodoroDisplay();
    savePomodoroState();
}

function resetPomodoro() {
    pausePomodoro();
    state.pomodoroState.isWaitingAcceptance = false;
    state.pomodoroState.waitingSince = 0;
    state.pomodoroState.isWorkTime = true;
    state.pomodoroState.timeLeft = getPomodoroMinutes(pomodoroWorkTime, state.pomodoroState.workMinutes) * 60;
    state.pomodoroState.totalTime = state.pomodoroState.timeLeft;
    pomodoroWorkTime.disabled = false;
    pomodoroBreakTime.disabled = false;
    
    updatePomodoroDisplay();
    savePomodoroState();
}

function resetPomodoroStats() {
    customConfirm("¿Reiniciar los contadores de tiempo?", () => {
        state.pomodoroState.totalWorkSeconds = 0;
        state.pomodoroState.totalBreakSeconds = 0;
        savePomodoroState();
        updatePomodoroDisplay();
    });
}

export function initPomodoro() {
    btnPomodoroStart?.addEventListener("click", startPomodoro);
    btnPomodoroPause?.addEventListener("click", pausePomodoro);
    btnPomodoroReset?.addEventListener("click", resetPomodoro);
    btnPomodoroAccept?.addEventListener("click", acceptPomodoroTransition);
    btnPomodoroResetStats?.addEventListener("click", resetPomodoroStats);

    pomodoroWorkTime.value = String(state.pomodoroState.workMinutes);
    pomodoroBreakTime.value = String(state.pomodoroState.breakMinutes);

    syncPomodoroFromStorage();

    pomodoroWorkTime?.addEventListener("change", () => {
        state.pomodoroState.workMinutes = getPomodoroMinutes(pomodoroWorkTime, state.pomodoroState.workMinutes);
        if (!state.pomodoroState.isRunning && !state.pomodoroState.isWaitingAcceptance) {
            state.pomodoroState.timeLeft = state.pomodoroState.workMinutes * 60;
            state.pomodoroState.totalTime = state.pomodoroState.timeLeft;
            updatePomodoroDisplay();
        }
        savePomodoroState();
    });

    pomodoroBreakTime?.addEventListener("change", () => {
        state.pomodoroState.breakMinutes = getPomodoroMinutes(pomodoroBreakTime, state.pomodoroState.breakMinutes);
        if (!state.pomodoroState.isWorkTime && !state.pomodoroState.isRunning && !state.pomodoroState.isWaitingAcceptance) {
            state.pomodoroState.timeLeft = state.pomodoroState.breakMinutes * 60;
            state.pomodoroState.totalTime = state.pomodoroState.timeLeft;
            updatePomodoroDisplay();
        }
        savePomodoroState();
    });

    if (state.pomodoroState.isRunning) {
        pomodoroWorkTime.disabled = true;
        pomodoroBreakTime.disabled = true;
        startPomodoroInterval();
    }

    updatePomodoroDisplay();
    savePomodoroState();
}
