import { getBrowserAPI } from "../shared/browser-api.js";
import { initMeetControls } from "./meet-controls.js";
import { initUediControls } from "./portal-controls.js";

const browserAPI = getBrowserAPI();

initThemeToggle();
initTabs();

if (browserAPI) {
    initializePopup();
}

const PALETTE_OPTIONS = new Set([
    "neutral", "ocean", "forest", "amber", "lavender", "rose",
    "nord", "sunset", "matcha", "cyber", "espresso", "sakura",
    "indigo", "copper", "mint", "crimson", "solar", "graphite"
]);

function getAccentOnColor(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || "")) return "";
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    const lum = 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    return lum > 0.36 ? "#141414" : "#f7f7f7";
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

    const applyPalette = (palette) => {
        const normalized = PALETTE_OPTIONS.has(palette) ? palette : "neutral";
        root.setAttribute("data-palette", normalized);
    };

    const applyCustomAccent = (hex) => {
        if (/^#[0-9a-f]{6}$/i.test(hex || "")) {
            const normalized = hex.toLowerCase();
            root.style.setProperty("--accent-blue", normalized);
            root.style.setProperty("--accent-hover", normalized);
            root.style.setProperty("--accent-on", getAccentOnColor(normalized));
        } else {
            root.style.removeProperty("--accent-blue");
            root.style.removeProperty("--accent-hover");
            root.style.removeProperty("--accent-on");
        }
    };

    const applyAppearanceData = (data) => {
        if (!data) return;
        const theme = data.popupTheme === "light" || data.popupTheme === "dark"
            ? data.popupTheme
            : null;
        applyTheme(theme);
        applyPalette(data.popupPalette);
        applyCustomAccent(data.popupCustomAccent);
    };

    if (storageArea) {
        storageArea.get(["popupTheme", "popupPalette", "popupCustomAccent"], (data) => {
            applyAppearanceData(data || {});
        });
    } else {
        applyTheme(null);
        applyPalette("neutral");
    }

    browserAPI?.storage?.onChanged?.addListener((changes, areaName) => {
        if (areaName !== "local") return;
        if (!changes.popupTheme && !changes.popupPalette && !changes.popupCustomAccent) return;
        storageArea?.get(["popupTheme", "popupPalette", "popupCustomAccent"], (data) => {
            applyAppearanceData(data || {});
        });
    });

    window.matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
        if (!root.getAttribute("data-theme")) {
            applyTheme(null);
        }
    });

    toggleBtn?.addEventListener("click", () => {
        const next = getEffectiveTheme() === "dark" ? "light" : "dark";
        applyTheme(next);
        storageArea?.set({ popupTheme: next, popupThemeMode: next });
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
