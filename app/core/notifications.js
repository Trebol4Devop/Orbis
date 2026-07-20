let audioCtxInstance = null;

function getAudioContext() {
    if (!audioCtxInstance) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
            audioCtxInstance = new AudioCtx();
        }
    }
    return audioCtxInstance;
}

function unlockAudio() {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
        ctx.resume().then(() => {
            document.removeEventListener('click', unlockAudio, { capture: true });
            document.removeEventListener('keydown', unlockAudio, { capture: true });
            document.removeEventListener('touchstart', unlockAudio, { capture: true });
        }).catch(() => {});
    } else if (ctx && ctx.state === 'running') {
        document.removeEventListener('click', unlockAudio, { capture: true });
        document.removeEventListener('keydown', unlockAudio, { capture: true });
        document.removeEventListener('touchstart', unlockAudio, { capture: true });
    }
}

if (typeof document !== 'undefined') {
    // Use capture phase to ensure we catch the event before any stopPropagation()
    document.addEventListener('click', unlockAudio, { capture: true });
    document.addEventListener('keydown', unlockAudio, { capture: true });
    document.addEventListener('touchstart', unlockAudio, { capture: true });
}

export function playNotificationSound() {
    const audioContext = getAudioContext();
    if (!audioContext) return;

    const play = () => {
        try {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.frequency.value = 800;
            oscillator.type = "sine";

            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (e) {}
    };

    if (audioContext.state === 'suspended') {
        audioContext.resume().then(play).catch(() => {});
    } else {
        play();
    }
}

export function notify(title, message, onClick) {
    if ("Notification" in window && Notification.permission === "granted") {
        const notif = new Notification(title, { body: message });
        if (onClick) {
            notif.onclick = () => {
                window.focus();
                onClick();
                notif.close();
            };
        }
    }
    playNotificationSound();
}

export function requestNotificationPermission() {
    if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission();
    }
} 