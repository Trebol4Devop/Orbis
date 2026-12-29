export function initMeetControls({ browserAPI, sendToContentScript }) {
    const enableExtensionCheckbox = document.getElementById("enableExtension");
    const autoDisableAudioCheckbox = document.getElementById("autoDisableAudio");
    const autoDisableVideoCheckbox = document.getElementById("autoDisableVideo");
    const autoEnableCaptionsCheckbox = document.getElementById("autoEnableCaptions");

    function syncSettings() {
        const settings = {
            extensionEnabled: enableExtensionCheckbox.checked,
            autoDisableAudio: autoDisableAudioCheckbox.checked,
            autoDisableVideo: autoDisableVideoCheckbox.checked,
            autoEnableCaptions: autoEnableCaptionsCheckbox.checked
        };
        browserAPI.storage.sync.set(settings);
        sendToContentScript({
            action: "setSettings",
            ...settings
        });
    }

    browserAPI.storage.sync.get(
        ["extensionEnabled", "autoDisableAudio", "autoDisableVideo", "autoEnableCaptions"],
        (data) => {
            enableExtensionCheckbox.checked = data.extensionEnabled !== false;
            autoDisableAudioCheckbox.checked = data.autoDisableAudio !== false;
            autoDisableVideoCheckbox.checked = data.autoDisableVideo !== false;
            autoEnableCaptionsCheckbox.checked = data.autoEnableCaptions !== false;
        }
    );

    enableExtensionCheckbox.addEventListener("change", syncSettings);
    autoDisableAudioCheckbox.addEventListener("change", syncSettings);
    autoDisableVideoCheckbox.addEventListener("change", syncSettings);
    autoEnableCaptionsCheckbox.addEventListener("change", syncSettings);
}
