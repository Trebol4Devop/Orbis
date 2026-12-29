import { state, saveTimersState } from "../core/state.js";

function formatTime(totalMs) {
    const totalSeconds = Math.floor(totalMs / 1000);
    const h = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
    const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
    const s = String(totalSeconds % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
}

function formatGoalMinutes(totalMs) {
    const mins = Math.floor(Math.max(0, totalMs) / 60000);
    if (mins >= 60) {
        const h = Math.floor(mins / 60);
        const rem = mins % 60;
        return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
    }
    return `${mins}m`;
}

function updateCardMeta(type) {
    const card = document.querySelector(`.timer-card[data-type="${type}"]`);
    if (!card) return;
    const item = state.timers[type];
    const heading = card.querySelector("h3");
    if (heading && item.label) {
        heading.textContent = item.label;
    }
    card.classList.toggle("is-running", Boolean(item.isRunning));
}

function updateDisplay(type) {
    const card = document.querySelector(`.timer-card[data-type="${type}"]`);
    if (!card) return;

    const item = state.timers[type];
    let totalMs = item.accumulated;
    if (item.isRunning) {
        totalMs += Date.now() - item.startTime;
    }
    card.querySelector(".time-display").textContent = formatTime(totalMs);

    const goalWrap = card.querySelector(".timer-goal");
    const goalFill = card.querySelector(".timer-goal-fill");
    const goalText = card.querySelector(".timer-goal-text");
    const goalMinutes = Number(item.goalMinutes) || 0;

    if (goalWrap && goalFill && goalText) {
        if (goalMinutes > 0) {
            const pct = Math.min(100, Math.round((totalMs / (goalMinutes * 60000)) * 100));
            goalWrap.hidden = false;
            goalFill.style.width = `${pct}%`;
            goalText.textContent = `${formatGoalMinutes(totalMs)} / ${formatGoalMinutes(goalMinutes * 60000)}`;
        } else {
            goalWrap.hidden = true;
            goalFill.style.width = "0%";
            goalText.textContent = "";
        }
    }
}

export function initTimers() {
    const configModal = document.getElementById("timer-config-modal");
    const labelInput = document.getElementById("timer-config-label");
    const goalInput = document.getElementById("timer-config-goal");
    const btnConfigSave = document.getElementById("btn-timer-config-save");
    const btnConfigCancel = document.getElementById("btn-timer-config-cancel");
    let editingType = null;

    const closeConfig = () => {
        editingType = null;
        configModal?.classList.remove("active");
    };

    const openConfig = (type) => {
        if (!configModal || !labelInput || !goalInput) return;
        editingType = type;
        labelInput.value = state.timers[type].label || type;
        goalInput.value = String(Number(state.timers[type].goalMinutes) || 0);
        configModal.classList.add("active");
        labelInput.focus();
        labelInput.select();
    };

    btnConfigCancel?.addEventListener("click", closeConfig);
    btnConfigSave?.addEventListener("click", () => {
        if (!editingType || !state.timers[editingType]) {
            closeConfig();
            return;
        }
        const nextLabel = labelInput.value.trim();
        if (nextLabel) {
            state.timers[editingType].label = nextLabel.slice(0, 32);
        }
        const parsedGoal = parseInt(goalInput.value, 10);
        state.timers[editingType].goalMinutes = Number.isFinite(parsedGoal) && parsedGoal > 0 ? Math.min(1440, parsedGoal) : 0;
        saveTimersState();
        updateCardMeta(editingType);
        updateDisplay(editingType);
        closeConfig();
    });

    document.querySelectorAll(".timer-card").forEach((card) => {
        const type = card.dataset.type;
        const btnStart = card.querySelector(".btn-start");
        const btnPause = card.querySelector(".btn-pause");
        const btnReset = card.querySelector(".btn-reset");
        const btnConfig = card.querySelector(".btn-timer-config");

        if (state.timers[type].isRunning) {
            state.timers[type].interval = setInterval(() => {
                updateDisplay(type);
            }, 1000);
        }
        updateCardMeta(type);
        updateDisplay(type);

        card.addEventListener("click", (e) => {
            if (e.target.closest(".controls") || e.target.closest(".btn-timer-config") || e.target.closest(".timer-goal")) return;
            card.classList.toggle("expanded");
        });

        btnConfig?.addEventListener("click", (e) => {
            e.stopPropagation();
            openConfig(type);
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
                updateCardMeta(type);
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
                updateCardMeta(type);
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
            updateCardMeta(type);
            updateDisplay(type);
            saveTimersState();
        });
    });
}