(function bootstrapContent(ctx) {
    function applySettings(data) {
        if (!data) return;
        if (typeof data.extensionEnabled !== "undefined") {
            ctx.extensionEnabled = data.extensionEnabled !== false;
        }
        if (typeof data.autoDisableAudio !== "undefined") {
            ctx.autoDisableAudio = data.autoDisableAudio !== false;
        }
        if (typeof data.autoDisableVideo !== "undefined") {
            ctx.autoDisableVideo = data.autoDisableVideo !== false;
        }
        if (typeof data.autoEnableCaptions !== "undefined") {
            ctx.autoEnableCaptions = data.autoEnableCaptions !== false;
        }
    }

    function start() {
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", ctx.waitForMeetLoaded, { once: true });
        } else {
            ctx.waitForMeetLoaded();
        }
    }

    if (typeof chrome !== "undefined" && chrome.storage?.onChanged) {
        chrome.storage.onChanged.addListener((changes, areaName) => {
            if (areaName !== "sync") return;
            const next = {};
            if (changes.extensionEnabled) next.extensionEnabled = changes.extensionEnabled.newValue;
            if (changes.autoDisableAudio) next.autoDisableAudio = changes.autoDisableAudio.newValue;
            if (changes.autoDisableVideo) next.autoDisableVideo = changes.autoDisableVideo.newValue;
            if (changes.autoEnableCaptions) next.autoEnableCaptions = changes.autoEnableCaptions.newValue;
            applySettings(next);
        });
    }

    if (typeof chrome !== "undefined" && chrome.storage?.sync?.get) {
        chrome.storage.sync.get(
            ["extensionEnabled", "autoDisableAudio", "autoDisableVideo", "autoEnableCaptions"],
            (data) => {
                applySettings(data);
                start();
            }
        );
    } else {
        start();
    }
})(window.DevScheduleContent);
