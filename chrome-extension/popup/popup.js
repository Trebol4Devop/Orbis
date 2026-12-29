import { getBrowserAPI } from "../shared/browser-api.js";
import { initMeetControls } from "./meet-controls.js";
import { initUediControls } from "./portal-controls.js";

const browserAPI = getBrowserAPI();

initThemeToggle();
initTabs();

if (browserAPI) {
    initializePopup();
}

function initThemeToggle() {
    const toggleBtn = document.getElementById("themeToggle");
    const root = document.documentElement;
    const storageArea = browserAPI?.storage?.local;

    const getEffectiveTheme = () => {
        const explicit = root.getAttribute("data-theme");
        if (explicit === "light" || explicit === "dark") return explicit;
        return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";
    };

    const applyTheme = (theme) => {
        if (theme === "light" || theme === "dark") {
            root.setAttribute("data-theme", theme);
        } else {
            root.removeAttribute("data-theme");
        }
        if (toggleBtn) {
            const label = getEffectiveTheme() === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
            toggleBtn.setAttribute("aria-label", label);
            toggleBtn.setAttribute("title", label);
        }
    };

    if (storageArea) {
        storageArea.get(["popupTheme"], (data) => {
            if (data?.popupTheme === "light" || data?.popupTheme === "dark") {
                applyTheme(data.popupTheme);
            } else {
                applyTheme(null);
            }
        });
    } else {
        applyTheme(null);
    }

    window.matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
        if (!root.getAttribute("data-theme")) {
            applyTheme(null);
        }
    });

    toggleBtn?.addEventListener("click", () => {
        const next = getEffectiveTheme() === "dark" ? "light" : "dark";
        applyTheme(next);
        storageArea?.set({ popupTheme: next });
    });
}

function initTabs() {
    const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
    const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));
    const storageArea = browserAPI?.storage?.local;

    if (!tabs.length || !panels.length) return;

    const activateTab = (tabId, { focus = false, persist = true } = {}) => {
        const targetTab = tabs.find((tab) => tab.dataset.tab === tabId) || tabs[0];
        const resolvedId = targetTab.dataset.tab;

        tabs.forEach((tab) => {
            const active = tab === targetTab;
            tab.classList.toggle("active", active);
            tab.setAttribute("aria-selected", String(active));
            tab.setAttribute("tabindex", active ? "0" : "-1");
        });

        panels.forEach((panel) => {
            panel.hidden = panel.id !== `tab-${resolvedId}`;
        });

        if (focus) {
            targetTab.focus();
        }
        if (persist) {
            storageArea?.set({ popupTab: resolvedId });
        }
    };

    tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => activateTab(tab.dataset.tab));
        tab.addEventListener("keydown", (event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                event.preventDefault();
                const dir = event.key === "ArrowRight" ? 1 : -1;
                const nextTab = tabs[(index + dir + tabs.length) % tabs.length];
                activateTab(nextTab.dataset.tab, { focus: true });
            }
        });
    });

    if (storageArea) {
        storageArea.get(["popupTab"], (data) => {
            if (data?.popupTab) {
                activateTab(data.popupTab, { persist: false });
            }
        });
    }
}

function sendToContentScript(message, callback) {
    browserAPI.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (!tabs[0]) {
            if (typeof callback === "function") {
                callback(null);
            }
            return;
        }

        browserAPI.tabs.sendMessage(tabs[0].id, message, (response) => {
            if (browserAPI.runtime.lastError) {
                if (typeof callback === "function") {
                    callback(null);
                }
                return;
            }

            if (typeof callback === "function") {
                callback(response);
            }
        });
    });
}

function initializePopup() {
    initMeetControls({ browserAPI, sendToContentScript });
    initUediControls({ browserAPI });
}
