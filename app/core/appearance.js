const THEME_KEY = "devScheduleTheme";
const FONT_KEY = "devScheduleFont";
const WALLPAPER_KEY = "devScheduleWallpaper";
const WALLPAPER_DIM_KEY = "devScheduleWallpaperDim";

const FONT_OPTIONS = {
    sans: '"Google Sans Flex", "Google Sans", "Adwaita Sans", "Noto Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    humanist: '"Noto Sans", "Liberation Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    geometric: '"Cantarell", "Adwaita Sans", "Noto Sans", system-ui, sans-serif',
    system: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    serif: '"Bitstream Charter", "DejaVu Serif", "Georgia", "Times New Roman", serif',
    mono: '"JetBrains Mono", "Liberation Mono", ui-monospace, SFMono-Regular, Menlo, monospace'
};

function resolveTheme(mode) {
    if (mode === "light" || mode === "dark") return mode;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
}

function applyThemeMode(mode) {
    const normalized = mode === "light" || mode === "dark" || mode === "system" ? mode : "system";
    const resolved = resolveTheme(normalized);
    document.documentElement.setAttribute("data-theme", resolved);

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
        themeMeta.setAttribute("content", resolved === "dark" ? "#0e0e0e" : "#ececec");
    }

    document.querySelectorAll("[data-theme-option]").forEach((btn) => {
        const active = btn.getAttribute("data-theme-option") === normalized;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", String(active));
    });

    try {
        localStorage.setItem(THEME_KEY, normalized);
    } catch {}

    return resolved;
}

function applyFont(fontId) {
    const key = Object.prototype.hasOwnProperty.call(FONT_OPTIONS, fontId) ? fontId : "sans";
    document.documentElement.style.setProperty("--font-sans", FONT_OPTIONS[key]);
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
    let savedFont = "sans";
    let savedWallpaper = "";
    let savedDim = 45;

    try {
        const storedTheme = localStorage.getItem(THEME_KEY);
        if (storedTheme === "light" || storedTheme === "dark" || storedTheme === "system") {
            savedTheme = storedTheme;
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

    applyThemeMode(savedTheme);
    applyFont(savedFont);
    applyWallpaper(savedWallpaper, savedDim);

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
