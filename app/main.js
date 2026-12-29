import { initAlertModals } from "./core/alerts.js";
import { initClasses, updateClock, openEditModal, deleteClass, copyLink, autoJoinCall, openExtraTimeModal } from "./features/classes.js";
import { initTimers } from "./features/timers.js?v=2";
import { initTasks } from "./features/tasks.js?v=2";
import { initPomodoro } from "./features/pomodoro.js";
import { initNavigation } from "./features/navigation.js";
import { initNotes } from "./features/notes.js?v=4";
import { initSummary } from "./features/summary.js";
import { initCustomSelects } from "./core/custom-select.js";

const THEME_KEY = "devScheduleTheme";

function initGlobalBridge() {
    window.DevScheduleApp = {
        openEditModal,
        deleteClass,
        copyLink,
        autoJoinCall,
        openExtraTimeModal
    };
}

function initThemeToggle() {
    const btn = document.getElementById("btn-theme-toggle");
    if (!btn) return;

    const icon = btn.querySelector("i");
    const label = btn.querySelector(".theme-label");

    const getInitialTheme = () => {
        const saved = localStorage.getItem(THEME_KEY);
        if (saved === "light" || saved === "dark") return saved;
        return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";
    };

    const applyTheme = (theme) => {
        document.documentElement.setAttribute("data-theme", theme);
        const themeMeta = document.querySelector('meta[name="theme-color"]');
        if (themeMeta) {
            themeMeta.setAttribute("content", theme === "dark" ? "#0e0e0e" : "#ececec");
        }
        if (icon) {
            if (theme === "dark") {
                icon.classList.remove("ph-moon");
                icon.classList.add("ph-sun");
            } else {
                icon.classList.remove("ph-sun");
                icon.classList.add("ph-moon");
            }
        }
        const nextLabel = theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
        btn.title = nextLabel;
        btn.setAttribute("aria-label", nextLabel);
        if (label) {
            label.textContent = theme === "dark" ? "Modo claro" : "Modo oscuro";
        }
        localStorage.setItem(THEME_KEY, theme);
    };

    applyTheme(getInitialTheme());

    btn.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme") || "light";
        applyTheme(current === "dark" ? "light" : "dark");
    });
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
        initThemeToggle,
        initClasses,
        initTimers,
        initTasks,
        initPomodoro,
        initNavigation,
        initNotes,
        initSummary,
        initCustomSelects,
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