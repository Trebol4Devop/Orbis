(function attachDomUtilities(ctx) {
    function normalizeText(value) {
        return (value || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/\s+/g, " ")
            .trim();
    }

    function isVisibleElement(el) {
        if (!el) return false;
        const style = window.getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
    }

    function getMicrophoneButton() {
        let btn = document.querySelector('[data-tooltip*="icrophone"], [data-tooltip*="icrófono"]');
        if (btn && btn.parentElement && btn.parentElement.tagName === "BUTTON") btn = btn.parentElement;
        if (btn && btn.tagName === "BUTTON") return btn;

        const allButtons = Array.from(document.querySelectorAll("button"));
        const micBtn = allButtons.find((b) => {
            const label = (b.getAttribute("aria-label") || "").toLowerCase();
            return label.includes("microphone") || label.includes("micrófono");
        });
        if (micBtn) return micBtn;

        const meetToolbar = document.querySelector('[role="toolbar"]');
        if (meetToolbar) {
            return Array.from(meetToolbar.querySelectorAll("button")).find((b) => {
                const label = (b.getAttribute("aria-label") || "").toLowerCase();
                return label.includes("turn") && (label.includes("mic") || label.includes("audio"));
            }) || null;
        }

        return null;
    }

    function getCameraButton() {
        let btn = document.querySelector('[data-tooltip*="amera"], [data-tooltip*="ámara"]');
        if (btn && btn.parentElement && btn.parentElement.tagName === "BUTTON") btn = btn.parentElement;
        if (btn && btn.tagName === "BUTTON") return btn;

        const allButtons = Array.from(document.querySelectorAll("button"));
        const camBtn = allButtons.find((b) => {
            const label = (b.getAttribute("aria-label") || "").toLowerCase();
            return label.includes("camera") || label.includes("cámara");
        });
        if (camBtn) return camBtn;

        const meetToolbar = document.querySelector('[role="toolbar"]');
        if (meetToolbar) {
            return Array.from(meetToolbar.querySelectorAll("button")).find((b) => {
                const label = (b.getAttribute("aria-label") || "").toLowerCase();
                return label.includes("turn") && (label.includes("camera") || label.includes("video"));
            }) || null;
        }

        return null;
    }

    function getJoinButton() {
        const candidates = Array.from(document.querySelectorAll('button, [role="button"]'));
        let best = null;
        let bestScore = -1;

        for (const el of candidates) {
            const disabled = el.disabled || el.getAttribute("aria-disabled") === "true";
            if (disabled || !isVisibleElement(el)) continue;

            const text = normalizeText(el.textContent || "");
            const label = normalizeText(el.getAttribute("aria-label") || "");
            const dataTooltip = normalizeText(el.getAttribute("data-tooltip") || "");
            const packed = `${text} | ${label} | ${dataTooltip}`;

            const negativeHints = [
                "companion mode",
                "modo complementario",
                "modo acompanante",
                "present",
                "presentar",
                "captions",
                "subtitulos",
                "switch here",
                "cambiar aqui",
                "only view",
                "solo ver"
            ];

            if (negativeHints.some((term) => packed.includes(term))) continue;

            let score = 0;
            const strongest = [
                "join now", "unirme ahora", "unirse ahora", "join meeting", "entrar ahora", 
                "participar ahora", "solicitar unirse", "ask to join", "solicitar acceso", "pedir unirse"
            ];
            if (strongest.some((term) => text === term || label === term)) score += 100;
            if (strongest.some((term) => text.includes(term) || label.includes(term))) score += 70;
            if (text === "join" || text === "unirme" || text === "unirse") score += 40;
            if (label === "join" || label === "unirme" || label === "unirse") score += 30;
            if (text.includes("join") || text.includes("unir")) score += 20;
            if (label.includes("join") || label.includes("unir")) score += 20;
            if (label.includes("microphone") || label.includes("camera")) score = -1;

            if (score > bestScore) {
                best = el;
                bestScore = score;
            }
        }

        return bestScore > 0 ? best : null;
    }

    ctx.normalizeText = normalizeText;
    ctx.isVisibleElement = isVisibleElement;
    ctx.getMicrophoneButton = getMicrophoneButton;
    ctx.getCameraButton = getCameraButton;
    ctx.getJoinButton = getJoinButton;
})(window.DevScheduleContent);
