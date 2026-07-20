let confirmCallback = null;

export function initAlertModals() {
    document.getElementById("btn-alert-ok")?.addEventListener("click", () => {
        document.getElementById("custom-alert-modal")?.classList.remove("active");
    });

    document.getElementById("btn-confirm-cancel")?.addEventListener("click", () => {
        document.getElementById("custom-confirm-modal")?.classList.remove("active");
        confirmCallback = null;
    });

    document.getElementById("btn-confirm-ok")?.addEventListener("click", () => {
        document.getElementById("custom-confirm-modal")?.classList.remove("active");
        if (confirmCallback) {
            confirmCallback();
        }
        confirmCallback = null;
    });
}

export function customAlert(message) {
    const text = document.getElementById("custom-alert-text");
    const modal = document.getElementById("custom-alert-modal");
    if (!text || !modal) {
        alert(message);
        return;
    }

    text.textContent = message;
    modal.classList.add("active");
}

export function customConfirm(message, callback) {
    const text = document.getElementById("custom-confirm-text");
    const modal = document.getElementById("custom-confirm-modal");
    if (!text || !modal) {
        if (window.confirm(message)) {
            callback();
        }
        return;
    }

    text.textContent = message;
    confirmCallback = callback;
    modal.classList.add("active");
}
