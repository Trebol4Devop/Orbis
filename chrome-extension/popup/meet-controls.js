export function initMeetControls({ browserAPI, sendToContentScript }) {
    const enableExtensionCheckbox = document.getElementById("enableExtension");
    const autoDisableAudioCheckbox = document.getElementById("autoDisableAudio");
    const autoDisableVideoCheckbox = document.getElementById("autoDisableVideo");
    const toggleAudioBtn = document.getElementById("toggleAudio");
    const toggleVideoBtn = document.getElementById("toggleVideo");
    const disableBothBtn = document.getElementById("disableBoth");
    const audioStatus = document.getElementById("audioStatus");
    const videoStatus = document.getElementById("videoStatus");

    function updateStatusUI(audioEnabled, videoEnabled) {
        if (audioEnabled === null) {
            audioStatus.textContent = "-";
            audioStatus.className = "status-badge unknown";
        } else if (audioEnabled) {
            audioStatus.textContent = "ACTIVO";
            audioStatus.className = "status-badge on";
        } else {
            audioStatus.textContent = "INACTIVO";
            audioStatus.className = "status-badge off";
        }

        if (videoEnabled === null) {
            videoStatus.textContent = "-";
            videoStatus.className = "status-badge unknown";
        } else if (videoEnabled) {
            videoStatus.textContent = "ACTIVO";
            videoStatus.className = "status-badge on";
        } else {
            videoStatus.textContent = "INACTIVO";
            videoStatus.className = "status-badge off";
        }
    }

    function updateStatus() {
        sendToContentScript({ action: "checkStatus" }, (status) => {
            if (status) {
                updateStatusUI(status.audioEnabled, status.videoEnabled);
            }
        });
    }

    browserAPI.storage.sync.get(["extensionEnabled", "autoDisableAudio", "autoDisableVideo"], (data) => {
        enableExtensionCheckbox.checked = data.extensionEnabled !== false;
        autoDisableAudioCheckbox.checked = data.autoDisableAudio !== false;
        autoDisableVideoCheckbox.checked = data.autoDisableVideo !== false;
    });

    enableExtensionCheckbox.addEventListener("change", () => {
        const enabled = enableExtensionCheckbox.checked;
        browserAPI.storage.sync.set({ extensionEnabled: enabled });
        sendToContentScript({
            action: "setSettings",
            extensionEnabled: enabled,
            autoDisableAudio: autoDisableAudioCheckbox.checked,
            autoDisableVideo: autoDisableVideoCheckbox.checked
        });
    });

    autoDisableAudioCheckbox.addEventListener("change", () => {
        browserAPI.storage.sync.set({ autoDisableAudio: autoDisableAudioCheckbox.checked });
        sendToContentScript({
            action: "setSettings",
            extensionEnabled: enableExtensionCheckbox.checked,
            autoDisableAudio: autoDisableAudioCheckbox.checked,
            autoDisableVideo: autoDisableVideoCheckbox.checked
        });
    });

    autoDisableVideoCheckbox.addEventListener("change", () => {
        browserAPI.storage.sync.set({ autoDisableVideo: autoDisableVideoCheckbox.checked });
        sendToContentScript({
            action: "setSettings",
            extensionEnabled: enableExtensionCheckbox.checked,
            autoDisableAudio: autoDisableAudioCheckbox.checked,
            autoDisableVideo: autoDisableVideoCheckbox.checked
        });
    });

    toggleAudioBtn.addEventListener("click", () => {
        sendToContentScript({ action: "toggleAudio" });
        updateStatus();
    });

    toggleVideoBtn.addEventListener("click", () => {
        sendToContentScript({ action: "toggleVideo" });
        updateStatus();
    });

    disableBothBtn.addEventListener("click", () => {
        sendToContentScript({ action: "disableBoth" });
        updateStatus();
    });

    updateStatus();
    setInterval(updateStatus, 2000);
}
