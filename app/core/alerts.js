let confirmCallback = null;
let promptCallback = null;
let promptMode = "text";

export function initAlertModals() {
    const closeAlert = () => {
        document.getElementById("custom-alert-modal")?.classList.remove("active");
    };
    const closeConfirm = () => {
        document.getElementById("custom-confirm-modal")?.classList.remove("active");
        confirmCallback = null;
    };
    const closePrompt = () => {
        document.getElementById("custom-prompt-modal")?.classList.remove("active");
        promptCallback = null;
    };

    const submitPrompt = () => {
        const input = document.getElementById("custom-prompt-input");
        const select = document.getElementById("custom-prompt-select");
        const value = promptMode === "select" ? (select?.value || "") : (input?.value || "");
        const cb = promptCallback;
        closePrompt();
        if (cb) {
            cb(value);
        }
    };

    document.getElementById("btn-alert-ok")?.addEventListener("click", closeAlert);
    document.getElementById("btn-close-alert")?.addEventListener("click", closeAlert);

    document.getElementById("btn-confirm-cancel")?.addEventListener("click", closeConfirm);
    document.getElementById("btn-close-confirm")?.addEventListener("click", closeConfirm);

    document.getElementById("btn-confirm-ok")?.addEventListener("click", () => {
        document.getElementById("custom-confirm-modal")?.classList.remove("active");
        if (confirmCallback) {
            confirmCallback();
        }
        confirmCallback = null;
    });

    document.getElementById("btn-prompt-cancel")?.addEventListener("click", closePrompt);
    document.getElementById("btn-close-prompt")?.addEventListener("click", closePrompt);
    document.getElementById("btn-prompt-ok")?.addEventListener("click", submitPrompt);
    document.getElementById("custom-prompt-input")?.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            submitPrompt();
        }
    });

    window.addEventListener("message", (event) => {
        if (event.data?.from === "devschedule-ext" && event.data?.data?.type === "EXTENSION_DISCONNECTED") {
            customAlert(event.data.data.message);
        }
    });
}

export function customAlert(message) {
    const text = document.getElementById("custom-alert-text");
    const modal = document.getElementById("custom-alert-modal");
    if (!text || !modal) {
        console.warn("[Alert]", message);
        return;
    }

    text.textContent = message;
    modal.classList.add("active");
}

export function customConfirm(message, callback) {
    const text = document.getElementById("custom-confirm-text");
    const modal = document.getElementById("custom-confirm-modal");
    if (!text || !modal) {
        console.warn("[Confirm]", message);
        return;
    }

    text.textContent = message;
    confirmCallback = callback;
    modal.classList.add("active");
}

export function customPrompt(message, defaultValue = "", options = {}, callback = null) {
    const modal = document.getElementById("custom-prompt-modal");
    const titleEl = document.getElementById("custom-prompt-title");
    const textEl = document.getElementById("custom-prompt-text");
    const inputEl = document.getElementById("custom-prompt-input");
    const selectEl = document.getElementById("custom-prompt-select");

    if (!modal || !textEl || !inputEl || !selectEl) {
        console.warn("[Prompt]", message);
        return;
    }

    promptMode = options.type === "select" ? "select" : "text";
    if (titleEl) {
        titleEl.textContent = options.title || "Ingresar";
    }
    textEl.textContent = message;

    if (promptMode === "select") {
        inputEl.style.display = "none";
        selectEl.style.display = "block";
        selectEl.innerHTML = "";
        (options.choices || []).forEach((choice) => {
            const opt = document.createElement("option");
            opt.value = choice.value;
            opt.textContent = choice.label;
            selectEl.appendChild(opt);
        });
        selectEl.value = defaultValue || (options.choices?.[0]?.value ?? "");
    } else {
        selectEl.style.display = "none";
        inputEl.style.display = "block";
        inputEl.type = options.type === "date" ? "date" : "text";
        inputEl.readOnly = Boolean(options.readOnly);
        inputEl.value = defaultValue || "";
    }

    promptCallback = typeof callback === "function" ? callback : null;
    modal.classList.add("active");

    setTimeout(() => {
        if (promptMode === "select") {
            const customTrigger = selectEl.closest(".orbis-select")?.querySelector(".orbis-select-trigger");
            (customTrigger || selectEl).focus();
        } else {
            inputEl.focus();
            if (options.readOnly) {
                inputEl.select();
            }
        }
    }, 10);
}
