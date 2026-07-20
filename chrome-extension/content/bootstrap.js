(function bootstrapContent(ctx) {
    document.addEventListener("keydown", (e) => {
        if (!ctx.extensionEnabled) return;

        if (e.ctrlKey && e.key === "d") {
            e.preventDefault();
            ctx.toggleMicrophone();
        }

        if (e.ctrlKey && e.key === "e") {
            e.preventDefault();
            ctx.toggleCamera();
        }

        if (e.ctrlKey && e.shiftKey && e.key === "D") {
            e.preventDefault();
            ctx.disableBoth();
        }
    });

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", ctx.waitForMeetLoaded);
    } else {
        ctx.waitForMeetLoaded();
    }
})(window.DevScheduleContent);
