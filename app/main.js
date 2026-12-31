import { initAlertModals } from "./core/alerts.js";
import { initAppearance } from "./core/appearance.js?v=4";
import { initClasses, updateClock, openEditModal, deleteClass, copyLink, autoJoinCall, openExtraTimeModal } from "./features/classes.js?v=2";
import { initTimers } from "./features/timers.js?v=2";
import { initTasks } from "./features/tasks.js?v=3";
import { initPomodoro } from "./features/pomodoro.js";
import { initNavigation } from "./features/navigation.js?v=2";
import { initNotes } from "./features/notes.js?v=6";
import { initSummary } from "./features/summary.js";
import { initCustomSelects } from "./core/custom-select.js";
import { initTour } from "./features/tour.js";
import { initCompanionStage } from "./core/companion-stage.js";
import { isSfxEnabled, toggleSfx } from "./core/sfx.js";

function initSfxToggle() {
    const btn = document.getElementById("btn-sfx-toggle");
    if (!btn) return;
    const sync = () => {
        const enabled = isSfxEnabled();
        btn.setAttribute("aria-pressed", String(enabled));
        btn.title = enabled ? "Silenciar sonido" : "Activar sonido";
        btn.setAttribute("aria-label", btn.title);
        const icon = btn.querySelector("i");
        if (icon) {
            icon.className = enabled ? "ph-bold ph-speaker-high" : "ph-bold ph-speaker-slash";
        }
    };
    sync();
    btn.addEventListener("click", () => {
        toggleSfx();
        sync();
    });
    document.addEventListener("orbis:sfx-change", sync);
}

function initGlobalBridge() {
    window.DevScheduleApp = {
        openEditModal,
        deleteClass,
        copyLink,
        autoJoinCall,
        openExtraTimeModal
    };
}

function initGlobalShortcuts() {
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            document.querySelectorAll(".modal.active").forEach((modal) => {
                modal.classList.remove("active");
            });
        }
    });

    document.addEventListener("click", (e) => {
        if (e.target.classList?.contains("modal") && e.target.classList.contains("active")) {
            e.target.classList.remove("active");
        }
    });
}

function bootstrap() {
    const initializers = [
        initGlobalBridge,
        initAlertModals,
        initAppearance,
        initClasses,
        initTimers,
        initTasks,
        initPomodoro,
        initNavigation,
        initNotes,
        initSummary,
        initCustomSelects,
        initTour,
        initSfxToggle,
        initCompanionStage,
        initGlobalShortcuts
    ];

    initializers.forEach(initFn => {
        try {
            initFn();
        } catch (error) {
            console.error(`Error en ${initFn.name}:`, error);
        }
    });

    try {
        updateClock();
        setInterval(updateClock, 1000);
    } catch (error) {
        console.error("Error en updateClock:", error);
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
} else {
    bootstrap();
}