const THEME_KEY = "devScheduleTheme";
const FONT_KEY = "devScheduleFont";
const WALLPAPER_KEY = "devScheduleWallpaper";
const WALLPAPER_DIM_KEY = "devScheduleWallpaperDim";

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
