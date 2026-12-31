import { COMPANION_PALETTE_IDS, isCompanionPalette } from "./themes-registry.js";

const THEME_KEY = "devScheduleTheme";
const PALETTE_KEY = "devSchedulePalette";
const CUSTOM_ACCENT_KEY = "devScheduleCustomAccent";
const FONT_KEY = "devScheduleFont";
const WALLPAPER_KEY = "devScheduleWallpaper";
const WALLPAPER_DIM_KEY = "devScheduleWallpaperDim";

const PALETTE_OPTIONS = new Set([
    "neutral", "ocean", "forest", "amber", "lavender", "rose",
    "nord", "sunset", "matcha", "cyber", "espresso", "sakura",
    "indigo", "copper", "mint", "crimson", "solar", "graphite",
    ...COMPANION_PALETTE_IDS
]);

function hexToRgb(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || "")) return null;
    const n = parseInt(hex.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function getRelativeLuminance({ r, g, b }) {
    const ch = [r, g, b].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function applyCustomAccent(hex) {
    const rootStyle = document.documentElement.style;
    const input = document.getElementById("appearance-custom-accent");
    const hexLabel = document.getElementById("appearance-accent-hex");
    const resetBtn = document.getElementById("btn-accent-reset");

    const rgb = hexToRgb(hex);
    if (!rgb) {
        rootStyle.removeProperty("--accent-blue");
        rootStyle.removeProperty("--accent-blue-soft");
        rootStyle.removeProperty("--accent-on");
        rootStyle.removeProperty("--card-upcoming-border");
        if (hexLabel) {
            hexLabel.textContent = "";
            hexLabel.hidden = true;
        }
        if (resetBtn) resetBtn.hidden = true;
        try {
            localStorage.removeItem(CUSTOM_ACCENT_KEY);
        } catch {}
        broadcastAppearanceToExtension();
        return;
    }

    const lum = getRelativeLuminance(rgb);
    const onColor = lum > 0.36 ? "#141414" : "#f7f7f7";
    const normalizedHex = hex.toLowerCase();

    rootStyle.setProperty("--accent-blue", normalizedHex);
    rootStyle.setProperty("--accent-blue-soft", `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.16)`);
    rootStyle.setProperty("--accent-on", onColor);
    rootStyle.setProperty("--card-upcoming-border", normalizedHex);

    if (input) input.value = normalizedHex;
    if (hexLabel) {
        hexLabel.textContent = normalizedHex.toUpperCase();
        hexLabel.hidden = false;
    }
    if (resetBtn) resetBtn.hidden = false;

    try {
        localStorage.setItem(CUSTOM_ACCENT_KEY, normalizedHex);
    } catch {}
    broadcastAppearanceToExtension();
}

const FONT_OPTIONS = {
    sans: {
        family: '"Google Sans Flex", "Google Sans", "Adwaita Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        google: null
    },
    jakarta: {
        family: '"Plus Jakarta Sans", "Adwaita Sans", system-ui, sans-serif',
        google: "Plus+Jakarta+Sans:wght@400;500;600;700"
    },
    dmsans: {
        family: '"DM Sans", "Adwaita Sans", system-ui, sans-serif',
        google: "DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700"
    },
    manrope: {
        family: '"Manrope", "Adwaita Sans", system-ui, sans-serif',
        google: "Manrope:wght@400;500;600;700"
    },
    outfit: {
        family: '"Outfit", "Adwaita Sans", system-ui, sans-serif',
        google: "Outfit:wght@400;500;600;700"
    },
    space: {
        family: '"Space Grotesk", "Adwaita Sans", system-ui, sans-serif',
        google: "Space+Grotesk:wght@400;500;600;700"
    },
    poppins: {
        family: '"Poppins", "Adwaita Sans", system-ui, sans-serif',
        google: "Poppins:wght@400;500;600;700"
    },
    rubik: {
        family: '"Rubik", "Adwaita Sans", system-ui, sans-serif',
        google: "Rubik:wght@400;500;600;700"
    },
    bricolage: {
        family: '"Bricolage Grotesque", "Adwaita Sans", system-ui, sans-serif',
        google: "Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700"
    }
};

function ensureGoogleFont(spec) {
    const id = "orbis-dynamic-font";
    const existing = document.getElementById(id);
    if (!spec) {
        existing?.remove();
        return;
    }
    const href = `https://fonts.googleapis.com/css2?family=${spec}&display=swap`;
    if (existing) {
        if (existing.getAttribute("href") !== href) {
            existing.setAttribute("href", href);
        }
        return;
    }
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = href;
    document.head.appendChild(link);
}

function resolveTheme(mode) {
    if (mode === "light" || mode === "dark") return mode;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
}

function syncThemeColorMeta() {
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (!themeMeta) return;
    const shellBg = getComputedStyle(document.documentElement).getPropertyValue("--shell-bg").trim();
    if (shellBg) {
        themeMeta.setAttribute("content", shellBg);
    }
}

function broadcastAppearanceToExtension() {
    try {
        const themeMode = localStorage.getItem(THEME_KEY) || "system";
        const resolvedTheme = resolveTheme(themeMode);
        const palette = localStorage.getItem(PALETTE_KEY) || "neutral";
        const customAccent = localStorage.getItem(CUSTOM_ACCENT_KEY) || "";
        window.postMessage({
            from: "devschedule-dashboard",
            data: {
                type: "SYNC_APPEARANCE",
                themeMode,
                resolvedTheme,
                palette,
                customAccent
            }
        }, "*");
    } catch {}
}

function ensurePixelFont(enabled) {
    const id = "orbis-voxel-pixel-font";
    const existing = document.getElementById(id);
    if (!enabled) {
        existing?.remove();
        return;
    }
    if (existing) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;600;700&display=swap";
    document.head.appendChild(link);
}

function applyPalette(paletteId) {
    const normalized = PALETTE_OPTIONS.has(paletteId) ? paletteId : "neutral";
    document.documentElement.setAttribute("data-palette", normalized);
    document.documentElement.classList.toggle("has-companion-theme", isCompanionPalette(normalized));
    ensurePixelFont(normalized === "voxel" || normalized === "cherry" || normalized === "valley" || normalized === "pokemon");
    syncThemeColorMeta();

    document.querySelectorAll("[data-palette-option]").forEach((btn) => {
        const active = btn.getAttribute("data-palette-option") === normalized;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", String(active));
    });

    try {
        localStorage.setItem(PALETTE_KEY, normalized);
    } catch {}

    broadcastAppearanceToExtension();
    return normalized;
}

function applyThemeMode(mode) {
    const normalized = mode === "light" || mode === "dark" || mode === "system" ? mode : "system";
    const resolved = resolveTheme(normalized);
    document.documentElement.setAttribute("data-theme", resolved);
    syncThemeColorMeta();

    document.querySelectorAll("[data-theme-option]").forEach((btn) => {
        const active = btn.getAttribute("data-theme-option") === normalized;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", String(active));
    });

    try {
        localStorage.setItem(THEME_KEY, normalized);
    } catch {}

    broadcastAppearanceToExtension();
    return resolved;
}

function applyFont(fontId) {
    const key = Object.prototype.hasOwnProperty.call(FONT_OPTIONS, fontId) ? fontId : "sans";
    const entry = FONT_OPTIONS[key];
    ensureGoogleFont(entry.google);
    document.documentElement.style.setProperty("--font-sans", entry.family);
    document.documentElement.setAttribute("data-font", key);

    const select = document.getElementById("appearance-font-select");
    if (select && select.value !== key) {
        select.value = key;
    }

    try {
        localStorage.setItem(FONT_KEY, key);
    } catch {}
}

function applyWallpaper(dataUrl, dimPercent) {
    const dim = Number.isFinite(Number(dimPercent)) ? Math.min(90, Math.max(0, Number(dimPercent))) : 45;
    const hasImage = Boolean(dataUrl && typeof dataUrl === "string" && dataUrl.startsWith("data:image/"));

    document.body.classList.toggle("has-wallpaper", hasImage);
    document.documentElement.style.setProperty("--wallpaper-dim", String(dim / 100));

    if (hasImage) {
        document.documentElement.style.setProperty("--wallpaper-image", `url("${dataUrl}")`);
    } else {
        document.documentElement.style.removeProperty("--wallpaper-image");
    }

    const preview = document.getElementById("appearance-wallpaper-preview");
    const clearBtn = document.getElementById("btn-wallpaper-clear");
    const dimRow = document.getElementById("appearance-dim-row");
    const dimSlider = document.getElementById("appearance-wallpaper-dim");
    const dimValue = document.getElementById("appearance-dim-value");

    if (preview) {
        preview.classList.toggle("has-image", hasImage);
        preview.style.backgroundImage = hasImage ? `url("${dataUrl}")` : "";
    }
    if (clearBtn) {
        clearBtn.hidden = !hasImage;
    }
    if (dimRow) {
        dimRow.hidden = !hasImage;
    }
    if (dimSlider) {
        dimSlider.value = String(dim);
    }
    if (dimValue) {
        dimValue.textContent = `${dim}%`;
    }
}

function compressImageFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error("El archivo no es una imagen válida."));
            img.onload = () => {
                const maxWidth = 1600;
                const scale = img.width > maxWidth ? maxWidth / img.width : 1;
                const width = Math.max(1, Math.round(img.width * scale));
                const height = Math.max(1, Math.round(img.height * scale));
                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext("2d");
                if (!ctx) {
                    reject(new Error("No se pudo procesar la imagen."));
                    return;
                }
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL("image/jpeg", 0.82));
            };
            img.src = String(reader.result || "");
        };
        reader.readAsDataURL(file);
    });
}

export function initAppearance() {
    const triggerBtn = document.getElementById("btn-theme-toggle");
    const modal = document.getElementById("appearance-modal");
    const closeBtn = document.getElementById("btn-appearance-close");
    const fontSelect = document.getElementById("appearance-font-select");
    const pickBtn = document.getElementById("btn-wallpaper-pick");
    const clearBtn = document.getElementById("btn-wallpaper-clear");
    const fileInput = document.getElementById("appearance-wallpaper-input");
    const dimSlider = document.getElementById("appearance-wallpaper-dim");
    const feedback = document.getElementById("appearance-feedback");

    const setFeedback = (msg) => {
        if (!feedback) return;
        feedback.textContent = msg || "";
        feedback.hidden = !msg;
    };

    let savedTheme = "system";
    let savedPalette = "neutral";
    let savedCustomAccent = "";
    let savedFont = "sans";
    let savedWallpaper = "";
    let savedDim = 45;

    try {
        const storedTheme = localStorage.getItem(THEME_KEY);
        if (storedTheme === "light" || storedTheme === "dark" || storedTheme === "system") {
            savedTheme = storedTheme;
        }
        const storedPalette = localStorage.getItem(PALETTE_KEY);
        if (storedPalette === "slime") {
            savedPalette = "pokemon";
        } else if (storedPalette && PALETTE_OPTIONS.has(storedPalette)) {
            savedPalette = storedPalette;
        }
        const storedAccent = localStorage.getItem(CUSTOM_ACCENT_KEY);
        if (storedAccent && /^#[0-9a-f]{6}$/i.test(storedAccent)) {
            savedCustomAccent = storedAccent;
        }
        const storedFont = localStorage.getItem(FONT_KEY);
        if (storedFont && FONT_OPTIONS[storedFont]) {
            savedFont = storedFont;
        }
        savedWallpaper = localStorage.getItem(WALLPAPER_KEY) || "";
        const storedDim = localStorage.getItem(WALLPAPER_DIM_KEY);
        if (storedDim !== null && !Number.isNaN(Number(storedDim))) {
            savedDim = Number(storedDim);
        }
    } catch {}

    applyPalette(savedPalette);
    if (savedCustomAccent) {
        applyCustomAccent(savedCustomAccent);
    }
    applyThemeMode(savedTheme);
    applyFont(savedFont);
    applyWallpaper(savedWallpaper, savedDim);
    setTimeout(broadcastAppearanceToExtension, 600);

    if (window.matchMedia) {
        const mq = window.matchMedia("(prefers-color-scheme: dark)");
        mq.addEventListener?.("change", () => {
            if ((localStorage.getItem(THEME_KEY) || "system") === "system") {
                applyThemeMode("system");
            }
        });
    }

    triggerBtn?.addEventListener("click", () => {
        setFeedback("");
        modal?.classList.add("active");
    });

    closeBtn?.addEventListener("click", () => {
        modal?.classList.remove("active");
    });

    document.querySelectorAll("[data-theme-option]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const mode = btn.getAttribute("data-theme-option") || "system";
            applyThemeMode(mode);
        });
    });

    const moreToggle = document.getElementById("btn-palettes-toggle");
    const primaryPalettes = document.getElementById("appearance-palettes-primary");
    const morePanel = document.getElementById("appearance-palettes-more");
    const customAccentInput = document.getElementById("appearance-custom-accent");
    const resetAccentBtn = document.getElementById("btn-accent-reset");

    const setMoreOpen = (open) => {
        if (!morePanel || !moreToggle) return;
        if (primaryPalettes) primaryPalettes.hidden = open;
        morePanel.hidden = !open;
        if (open) morePanel.scrollTop = 0;
        moreToggle.setAttribute("aria-expanded", String(open));
        moreToggle.classList.toggle("is-open", open);
        const label = moreToggle.querySelector("span");
        if (label) {
            label.textContent = open ? "Principales" : "Ver más (12)";
        }
    };

    moreToggle?.addEventListener("click", () => {
        setMoreOpen(morePanel?.hidden ?? false);
    });

    document.querySelectorAll("[data-palette-option]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const palette = btn.getAttribute("data-palette-option") || "neutral";
            applyCustomAccent("");
            applyPalette(palette);
        });
    });

    customAccentInput?.addEventListener("input", () => {
        applyCustomAccent(customAccentInput.value);
    });

    resetAccentBtn?.addEventListener("click", () => {
        applyCustomAccent("");
    });

    fontSelect?.addEventListener("change", () => {
        applyFont(fontSelect.value);
    });

    pickBtn?.addEventListener("click", () => {
        setFeedback("");
        fileInput?.click();
    });

    fileInput?.addEventListener("change", async () => {
        const file = fileInput.files?.[0];
        fileInput.value = "";
        if (!file) return;
        try {
            const compressed = await compressImageFile(file);
            try {
                localStorage.setItem(WALLPAPER_KEY, compressed);
            } catch {
                setFeedback("La imagen es demasiado grande para guardarse localmente.");
                return;
            }
            savedWallpaper = compressed;
            applyWallpaper(savedWallpaper, savedDim);
            setFeedback("");
        } catch (err) {
            setFeedback(err.message || "No se pudo cargar la imagen.");
        }
    });

    clearBtn?.addEventListener("click", () => {
        savedWallpaper = "";
        try {
            localStorage.removeItem(WALLPAPER_KEY);
        } catch {}
        applyWallpaper("", savedDim);
        setFeedback("");
    });

    dimSlider?.addEventListener("input", () => {
        savedDim = Number(dimSlider.value) || 0;
        try {
            localStorage.setItem(WALLPAPER_DIM_KEY, String(savedDim));
        } catch {}
        applyWallpaper(savedWallpaper, savedDim);
    });
}
