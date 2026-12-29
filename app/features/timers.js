import { state, saveTimersState } from "../core/state.js";

function formatTime(totalMs) {
    const totalSeconds = Math.floor(totalMs / 1000);
    const h = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
    const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
    const s = String(totalSeconds % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
}

function updateDisplay(type) {
    const card = document.querySelector(`.timer-card[data-type="${type}"]`);
    if (!card) return;

    let totalMs = state.timers[type].accumulated;
    if (state.timers[type].isRunning) {
        totalMs += Date.now() - state.timers[type].startTime;
    }
    card.querySelector(".time-display").textContent = formatTime(totalMs);
}

export function initTimers() {
    document.querySelectorAll(".timer-card").forEach((card) => {
        const type = card.dataset.type;
        const btnStart = card.querySelector(".btn-start");
        const btnPause = card.querySelector(".btn-pause");
        const btnReset = card.querySelector(".btn-reset");
        const btnClose = card.querySelector(".btn-close-timer");

        if (state.timers[type].isRunning) {
            state.timers[type].interval = setInterval(() => {
                updateDisplay(type);
            }, 1000);
        }
        updateDisplay(type);

        card.addEventListener("click", (e) => {
            if (e.target.closest(".controls")) return;
            card.classList.toggle("expanded");
        });

        btnClose?.addEventListener("click", (e) => {
            e.stopPropagation();
            card.classList.remove("expanded");
        });

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && card.classList.contains("expanded")) {
                card.classList.remove("expanded");
            }
        });

        btnStart?.addEventListener("click", (e) => {
            e.stopPropagation();
            if (!state.timers[type].isRunning) {
                state.timers[type].isRunning = true;
                state.timers[type].startTime = Date.now();
                state.timers[type].interval = setInterval(() => {
                    updateDisplay(type);
                }, 1000);
                updateDisplay(type);
                saveTimersState();
            }
        });

        btnPause?.addEventListener("click", (e) => {
            e.stopPropagation();
            if (state.timers[type].isRunning) {
                state.timers[type].isRunning = false;
                state.timers[type].accumulated += Date.now() - state.timers[type].startTime;
                clearInterval(state.timers[type].interval);
                state.timers[type].interval = null;
                updateDisplay(type);
                saveTimersState();
            }
        });

        btnReset?.addEventListener("click", (e) => {
            e.stopPropagation();
            state.timers[type].isRunning = false;
            state.timers[type].accumulated = 0;
            state.timers[type].startTime = 0;
            if (state.timers[type].interval) {
                clearInterval(state.timers[type].interval);
                state.timers[type].interval = null;
            }
            updateDisplay(type);
            saveTimersState();
        });
    });
}