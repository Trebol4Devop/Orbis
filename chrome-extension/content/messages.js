(function attachMessages(ctx) {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === "toggleAudio") {
            ctx.toggleMicrophone();
            sendResponse({ status: "Audio toggled" });
        } else if (request.action === "toggleVideo") {
            ctx.toggleCamera();
            sendResponse({ status: "Video toggled" });
        } else if (request.action === "disableBoth") {
            ctx.disableBoth();
            sendResponse({ status: "Both disabled" });
        } else if (request.action === "getSettings") {
            sendResponse({
                extensionEnabled: ctx.extensionEnabled,
                autoDisableAudio: ctx.autoDisableAudio,
                autoDisableVideo: ctx.autoDisableVideo,
                autoEnableCaptions: ctx.autoEnableCaptions
            });
        } else if (request.action === "setSettings") {
            ctx.extensionEnabled = request.extensionEnabled;
            ctx.autoDisableAudio = request.autoDisableAudio;
            ctx.autoDisableVideo = request.autoDisableVideo;
            if (typeof request.autoEnableCaptions !== "undefined") {
                ctx.autoEnableCaptions = request.autoEnableCaptions !== false;
            }
            sendResponse({ status: "Settings updated" });
        } else if (request.action === "checkStatus") {
            sendResponse({ audioEnabled: ctx.isAudioOn(), videoEnabled: ctx.isVideoOn() });
        }
    });
})(window.DevScheduleContent);
