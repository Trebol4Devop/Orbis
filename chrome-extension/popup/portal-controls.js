export function initUediControls({ browserAPI }) {
    const autoLoginUEDICheckbox = document.getElementById("autoLoginUEDI");
    const uediUsernameInput = document.getElementById("uediUsername");
    const uediPasswordInput = document.getElementById("uediPassword");
    const saveUEDICredentialsBtn = document.getElementById("saveUEDICredentials");
    const clearUEDICredentialsBtn = document.getElementById("clearUEDICredentials");
    const uediStatus = document.getElementById("uediStatus");

    let statusTimer = null;

    function setStatus(message, type = "") {
        clearTimeout(statusTimer);
        uediStatus.textContent = message;
        uediStatus.className = type ? `status-message is-${type}` : "status-message";
    }

    function setTransientStatus(message, type) {
        setStatus(message, type);
        statusTimer = setTimeout(() => {
            setStatus("");
        }, 3000);
    }

    browserAPI.storage.sync.get(["autoLoginUEDI", "uediUsername", "uediPassword"], (data) => {
        autoLoginUEDICheckbox.checked = data.autoLoginUEDI !== false;

        if (data.uediUsername) {
            uediUsernameInput.value = data.uediUsername;
            setStatus("Credenciales cargadas", "success");
        }

        if (data.uediPassword) {
            uediPasswordInput.value = data.uediPassword;
            uediPasswordInput.dataset.hasPassword = "true";
        }
    });

    autoLoginUEDICheckbox.addEventListener("change", () => {
        const enabled = autoLoginUEDICheckbox.checked;
        browserAPI.storage.sync.set({ autoLoginUEDI: enabled });
        setTransientStatus(enabled ? "Autologin activado" : "Autologin desactivado", enabled ? "success" : "error");
    });

    saveUEDICredentialsBtn.addEventListener("click", (event) => {
        event.preventDefault();

        const username = uediUsernameInput.value.trim();
        const password = uediPasswordInput.value;

        if (!username || !password) {
            setStatus("Completa usuario y contraseña", "error");
            return;
        }

        browserAPI.storage.sync.set(
            {
                uediUsername: username,
                uediPassword: password,
                autoLoginUEDI: true
            },
            () => {
                if (browserAPI.runtime.lastError) {
                    setStatus("Error al guardar", "error");
                    return;
                }

                uediPasswordInput.dataset.hasPassword = "true";
                autoLoginUEDICheckbox.checked = true;
                setTransientStatus("Credenciales guardadas", "success");
            }
        );
    });

    let confirmClearTimer = null;

    clearUEDICredentialsBtn.addEventListener("click", (event) => {
        event.preventDefault();

        if (clearUEDICredentialsBtn.dataset.confirming !== "true") {
            clearUEDICredentialsBtn.dataset.confirming = "true";
            clearUEDICredentialsBtn.textContent = "Confirmar eliminación";
            clearTimeout(confirmClearTimer);
            confirmClearTimer = setTimeout(() => {
                clearUEDICredentialsBtn.dataset.confirming = "false";
                clearUEDICredentialsBtn.textContent = "Limpiar";
            }, 4000);
            return;
        }

        clearTimeout(confirmClearTimer);
        clearUEDICredentialsBtn.dataset.confirming = "false";
        clearUEDICredentialsBtn.textContent = "Limpiar";

        browserAPI.storage.sync.remove(["uediUsername", "uediPassword", "autoLoginUEDI"], () => {
            if (browserAPI.runtime.lastError) {
                return;
            }

            uediUsernameInput.value = "";
            uediPasswordInput.value = "";
            uediPasswordInput.dataset.hasPassword = "false";
            autoLoginUEDICheckbox.checked = false;
            setTransientStatus("Credenciales eliminadas", "error");
        });
    });
}
