export function initUediControls({ browserAPI }) {
    const autoLoginUEDICheckbox = document.getElementById("autoLoginUEDI");
    const uediUsernameInput = document.getElementById("uediUsername");
    const uediPasswordInput = document.getElementById("uediPassword");
    const saveUEDICredentialsBtn = document.getElementById("saveUEDICredentials");
    const clearUEDICredentialsBtn = document.getElementById("clearUEDICredentials");
    const uediStatus = document.getElementById("uediStatus");

    browserAPI.storage.sync.get(["autoLoginUEDI", "uediUsername", "uediPassword"], (data) => {
        autoLoginUEDICheckbox.checked = data.autoLoginUEDI !== false;

        if (data.uediUsername) {
            uediUsernameInput.value = data.uediUsername;
            uediStatus.textContent = "Credenciales cargadas";
            uediStatus.style.color = "var(--accent-green)";
        }

        if (data.uediPassword) {
            uediPasswordInput.value = data.uediPassword;
            uediPasswordInput.dataset.hasPassword = "true";
        }
    });

    autoLoginUEDICheckbox.addEventListener("change", () => {
        browserAPI.storage.sync.set({ autoLoginUEDI: autoLoginUEDICheckbox.checked });
        uediStatus.textContent = autoLoginUEDICheckbox.checked ? "Autologin activado" : "Autologin desactivado";
        uediStatus.style.color = autoLoginUEDICheckbox.checked ? "var(--accent-green)" : "var(--accent-red)";
    });

    saveUEDICredentialsBtn.addEventListener("click", (event) => {
        event.preventDefault();

        const username = uediUsernameInput.value.trim();
        const password = uediPasswordInput.value;

        if (!username || !password) {
            uediStatus.textContent = "Completa usuario y contraseña";
            uediStatus.style.color = "var(--accent-red)";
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
                    uediStatus.textContent = "Error al guardar";
                    uediStatus.style.color = "var(--accent-red)";
                    return;
                }

                uediStatus.textContent = "Credenciales guardadas";
                uediStatus.style.color = "var(--accent-green)";
                uediPasswordInput.dataset.hasPassword = "true";
                autoLoginUEDICheckbox.checked = true;

                setTimeout(() => {
                    uediStatus.textContent = "";
                }, 3000);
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
            uediStatus.textContent = "Credenciales eliminadas";
            uediStatus.style.color = "var(--accent-red)";
            autoLoginUEDICheckbox.checked = false;

            setTimeout(() => {
                uediStatus.textContent = "";
            }, 3000);
        });
    });
}
