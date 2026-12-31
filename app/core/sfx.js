// Motor híbrido de audio para Orbis:
// - Grabaciones reales normalizadas (MP3 en assets/audio/) para el lobo/perro y zorro
// - Perfiles musicales limpios en Web Audio API para los 9 mundos interactivos + efectos de UI

import { getCompanionTheme } from "./themes-registry.js";

const SFX_STORAGE_KEY = "sfxEnabled";
const ENABLE_SAMPLE_AUDIO = true;
const SAMPLE_URLS = {
    voice: "assets/audio/voice.mp3?v=2",
    affection: "assets/audio/affection.mp3?v=2",
    pant: "assets/audio/pant.mp3?v=2"
};

let audioCtx = null;
let warmAttempted = false;
const decodedBuffers = { voice: null, affection: null, pant: null };
const htmlAudioFallback = { voice: null, affection: null, pant: null };

function activeSoundProfile(explicitProfile = null) {
    if (explicitProfile) return explicitProfile;
    const palette = document.documentElement?.getAttribute("data-palette") || "voxel";
    return getCompanionTheme(palette).soundProfile || "wolf";
}

export function isSfxEnabled() {
    try {
        const raw = localStorage.getItem(SFX_STORAGE_KEY);
        if (raw === "false" || raw === "0") return false;
        return true;
    } catch {
        return true;
    }
}

export function setSfxEnabled(enabled) {
    try {
        localStorage.setItem(SFX_STORAGE_KEY, enabled ? "true" : "false");
    } catch {}
    document.dispatchEvent(new CustomEvent("orbis:sfx-change", { detail: { enabled: Boolean(enabled) } }));
    return Boolean(enabled);
}

export function toggleSfx() {
    return setSfxEnabled(!isSfxEnabled());
}

function getAudioContext() {
    if (audioCtx) return audioCtx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
        audioCtx = new Ctx();
    } catch {
        return null;
    }
    return audioCtx;
}

function ensureRunning(ctx) {
    if (!ctx) return false;
    if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
    }
    return true;
}

export function warmCompanionAudio() {
    const ctx = getAudioContext();
    if (ctx) ensureRunning(ctx);
    if (!ENABLE_SAMPLE_AUDIO || warmAttempted) return;
    warmAttempted = true;

    Object.entries(SAMPLE_URLS).forEach(async ([key, url]) => {
        try {
            const audio = new Audio(url);
            audio.preload = "auto";
            htmlAudioFallback[key] = audio;
        } catch {}

        try {
            const res = await fetch(url);
            if (!res.ok) return;
            const buf = await res.arrayBuffer();
            const decodeCtx = getAudioContext();
            if (decodeCtx) {
                decodedBuffers[key] = await decodeCtx.decodeAudioData(buf);
            }
        } catch {}
    });
}

function playSample(key, baseRate = 1, gainLevel = 0.65, delaySec = 0) {
    if (!ENABLE_SAMPLE_AUDIO || !isSfxEnabled()) return false;
    if (!warmAttempted) warmCompanionAudio();
    const ctx = getAudioContext();
    const jitter = 1 + (Math.random() * 0.08 - 0.04);
    const rate = baseRate * jitter;

    if (ctx && decodedBuffers[key]) {
        try {
            ensureRunning(ctx);
            const src = ctx.createBufferSource();
            src.buffer = decodedBuffers[key];
            src.playbackRate.value = rate;
            const gain = ctx.createGain();
            gain.gain.value = gainLevel;
            src.connect(gain);
            gain.connect(ctx.destination);
            src.start(ctx.currentTime + delaySec);
            return true;
        } catch {}
    }

    const fallback = htmlAudioFallback[key];
    if (fallback) {
        const trigger = () => {
            try {
                const clone = fallback.cloneNode();
                clone.playbackRate = rate;
                clone.volume = Math.min(1, gainLevel);
                clone.play().catch(() => {});
            } catch {}
        };
        if (delaySec > 0) setTimeout(trigger, Math.round(delaySec * 1000));
        else trigger();
        return true;
    }
    return false;
}

function tone({ freq = 440, endFreq = null, type = "triangle", duration = 0.12, gain = 0.14, delay = 0, filterFreq = null } = {}) {
    if (!isSfxEnabled()) return;
    const ctx = getAudioContext();
    if (!ensureRunning(ctx)) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + Math.min(0.014, duration * 0.22));
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    if (filterFreq) {
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(filterFreq, now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(180, filterFreq * 0.45), now + duration);
        osc.connect(filter);
        filter.connect(amp);
    } else {
        osc.connect(amp);
    }
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
}

function noiseBurst({ freq = 1280, endFreq = null, q = 2.6, duration = 0.075, gain = 0.12, delay = 0 } = {}) {
    if (!isSfxEnabled()) return;
    const ctx = getAudioContext();
    if (!ensureRunning(ctx)) return;

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(180, endFreq), now + duration);
    }
    filter.Q.setValueAtTime(q, now);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + Math.min(0.012, duration * 0.25));
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    src.start(now);
}

// === Vocalizaciones por perfil temático ===
export function playVoice(mood = "normal", explicitProfile = null) {
    if (!isSfxEnabled()) return;
    const profile = activeSoundProfile(explicitProfile);
    const rateMap = { normal: 1.0, soft: 1.06, happy: 1.12, curious: 1.18 };
    const rate = rateMap[mood] || 1.0;

    if (profile === "wolf") {
        // Grabación real normalizada de perro/lobo (assets/audio/voice.mp3)
        if (mood === "happy") {
            const played = playSample("voice", 1.10, 0.72, 0);
            playSample("voice", 1.20, 0.62, 0.26);
            if (played) return;
        } else if (playSample("voice", rate, mood === "soft" ? 0.48 : 0.70, 0)) {
            return;
        }
        // Fallback suave si aún no decodifica
        tone({ freq: 260 * rate, endFreq: 195 * rate, type: "triangle", duration: 0.14, gain: 0.11, filterFreq: 950 });
        return;
    }

    if (profile === "fox") {
        // Yip ágil de zorro usando muestra real más aguda + toque cálido
        if (playSample("voice", rate * 1.54, 0.56, 0)) {
            if (mood === "happy") playSample("voice", rate * 1.66, 0.46, 0.19);
            return;
        }
        tone({ freq: 580, endFreq: 860, type: "triangle", duration: 0.09, gain: 0.1 });
        tone({ freq: 860, endFreq: 620, type: "sine", duration: 0.1, gain: 0.08, delay: 0.07 });
        return;
    }

    if (profile === "hollow") {
        // Corte doble ágil del Aguijón estilo Hollow Knight (sincronizado con los 2 tajos) + eco cristalino
        const root = mood === "happy" ? 587.33 : mood === "curious" ? 523.25 : 440;
        if (mood === "happy") {
            // Tajo 1 (110ms): silbido cortante + timbre metálico fino
            noiseBurst({ freq: 2600, endFreq: 720, q: 1.3, duration: 0.11, gain: 0.085, delay: 0.10 });
            tone({ freq: 1480, endFreq: 740, type: "triangle", duration: 0.09, gain: 0.045, delay: 0.10 });
            // Tajo 2 ascendente (370ms): contra-corte más agudo
            noiseBurst({ freq: 3100, endFreq: 960, q: 1.3, duration: 0.11, gain: 0.08, delay: 0.36 });
            tone({ freq: 1760, endFreq: 920, type: "triangle", duration: 0.09, gain: 0.045, delay: 0.36 });
            // Eco de Hallownest
            tone({ freq: root, type: "sine", duration: 0.36, gain: 0.075, delay: 0.45 });
            tone({ freq: root * 1.498, type: "sine", duration: 0.46, gain: 0.055, delay: 0.52 });
            return;
        }
        tone({ freq: root, type: "sine", duration: 0.36, gain: 0.085, delay: 0.01 });
        tone({ freq: root * 1.498, type: "sine", duration: 0.44, gain: 0.05, delay: 0.07 });
        return;
    }

    if (profile === "hyrule") {
        // Marimba de madera estilo espíritu del bosque
        const notes = mood === "happy" ? [659.25, 783.99, 1046.5] : [587.33, 880];
        notes.forEach((f, i) => {
            tone({ freq: f, type: "triangle", duration: 0.11, gain: 0.11, delay: i * 0.07 });
        });
        return;
    }

    if (profile === "dreamland") {
        // "Poyo!" + alegre arpegio estilo Baile de Victoria de Kirby
        if (mood === "happy") {
            tone({ freq: 587.33, endFreq: 880, type: "sine", duration: 0.11, gain: 0.12, delay: 0 });
            tone({ freq: 783.99, endFreq: 1174.66, type: "sine", duration: 0.12, gain: 0.11, delay: 0.11 });
            [659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
                tone({ freq: f, type: "triangle", duration: 0.12, gain: 0.085, delay: 0.25 + i * 0.085 });
            });
            return;
        }
        tone({ freq: 540 * rate, endFreq: 860 * rate, type: "sine", duration: 0.11, gain: 0.12 });
        tone({ freq: 720 * rate, endFreq: 1080 * rate, type: "sine", duration: 0.13, gain: 0.10, delay: 0.09 });
        return;
    }

    if (profile === "valley") {
        // Cloqueo simpático de gallina de Stardew Valley ("cloc-cloc!") + campanilla cálida de corazón al acariciar
        tone({ freq: 520, endFreq: 760, type: "triangle", duration: 0.055, gain: 0.10, delay: 0 });
        tone({ freq: 740, endFreq: 480, type: "triangle", duration: 0.075, gain: 0.095, delay: 0.05 });
        if (mood === "happy") {
            tone({ freq: 580, endFreq: 860, type: "triangle", duration: 0.055, gain: 0.095, delay: 0.15 });
            tone({ freq: 880, type: "sine", duration: 0.14, gain: 0.085, delay: 0.22 });
            tone({ freq: 1174.66, type: "sine", duration: 0.18, gain: 0.08, delay: 0.30 });
        }
        return;
    }

    if (profile === "pokemon") {
        // "Pika-pi!" melódico brillante + chispa eléctrica alegre al acariciar/celebrar
        tone({ freq: 880 * rate, endFreq: 1180 * rate, type: "sine", duration: 0.085, gain: 0.11, delay: 0 });
        tone({ freq: 1046.5 * rate, endFreq: 1380 * rate, type: "triangle", duration: 0.11, gain: 0.10, delay: 0.095 });
        if (mood === "happy") {
            // Chispa eléctrica + pequeño acorde de centro Pokémon / subir nivel
            noiseBurst({ freq: 3400, endFreq: 1800, q: 1.8, duration: 0.075, gain: 0.065, delay: 0.22 });
            tone({ freq: 1318.5, type: "sine", duration: 0.11, gain: 0.09, delay: 0.24 });
            tone({ freq: 1567.98, type: "sine", duration: 0.18, gain: 0.085, delay: 0.34 });
        }
        return;
    }

    if (profile === "astro") {
        // "Bip-bop!" robótico dulce
        const seq = mood === "happy" ? [780, 1040, 1320] : [680, 960];
        seq.forEach((f, i) => {
            tone({ freq: f, endFreq: f * 1.12, type: "sine", duration: 0.08, gain: 0.09, delay: i * 0.075 });
        });
        return;
    }

    // crew (Nave): beep simpático de consola
    tone({ freq: 520, type: "square", duration: 0.06, gain: 0.055, filterFreq: 1600 });
    tone({ freq: mood === "happy" ? 780 : 660, type: "triangle", duration: 0.1, gain: 0.09, delay: 0.065 });
}

export const playBark = playVoice;

// Jadeo real del perro (o suspiro suave según tema)
export function playPant(cycles = 3, explicitProfile = null) {
    if (!isSfxEnabled()) return;
    const profile = activeSoundProfile(explicitProfile);
    if (profile === "wolf" || profile === "fox") {
        if (playSample("pant", profile === "fox" ? 1.25 : 1.0, 0.52)) return;
    }
    if (profile === "dreamland") {
        // Saludo musical "Poyo-poyo!" en vez de jadeo
        tone({ freq: 659.25, endFreq: 880, type: "sine", duration: 0.1, gain: 0.09, delay: 0 });
        tone({ freq: 783.99, endFreq: 1046.5, type: "sine", duration: 0.12, gain: 0.09, delay: 0.18 });
        return;
    }

    const count = Math.max(1, Math.min(4, Math.floor(cycles)));
    for (let i = 0; i < count; i++) {
        const t = i * 0.24;
        noiseBurst({ freq: 860, endFreq: 1080, q: 2.0, duration: 0.07, gain: 0.045, delay: t });
        noiseBurst({ freq: 940, endFreq: 680, q: 2.2, duration: 0.08, gain: 0.052, delay: t + 0.095 });
    }
}

export function playScratch(explicitProfile = null) {
    if (!isSfxEnabled()) return;
    const profile = activeSoundProfile(explicitProfile);
    if (profile === "hollow") {
        // Un tajo limpio de práctica con el Aguijón
        noiseBurst({ freq: 2700, endFreq: 760, q: 1.3, duration: 0.11, gain: 0.075, delay: 0.10 });
        tone({ freq: 1520, endFreq: 780, type: "triangle", duration: 0.085, gain: 0.04, delay: 0.10 });
        return;
    }
    if (profile === "dreamland") {
        // Inflado suave + soplido de aire estilo Kirby
        tone({ freq: 340, endFreq: 540, type: "sine", duration: 0.18, gain: 0.07, delay: 0 });
        noiseBurst({ freq: 1100, endFreq: 580, q: 1.4, duration: 0.14, gain: 0.07, delay: 0.98 });
        return;
    }
    if (profile === "valley") {
        // Picoteo rápido en el pasto
        noiseBurst({ freq: 1550, q: 2.5, duration: 0.04, gain: 0.075, delay: 0 });
        noiseBurst({ freq: 1750, q: 2.5, duration: 0.04, gain: 0.07, delay: 0.18 });
        return;
    }
    if (profile === "pokemon") {
        // Chisporroteo eléctrico suave de mejillas
        noiseBurst({ freq: 3800, endFreq: 2100, q: 2.0, duration: 0.06, gain: 0.06, delay: 0 });
        noiseBurst({ freq: 4200, endFreq: 2400, q: 2.2, duration: 0.055, gain: 0.055, delay: 0.11 });
        return;
    }
    for (let i = 0; i < 6; i++) {
        const t = i * 0.105;
        noiseBurst({
            freq: 1650 + (i % 2) * 380,
            endFreq: 960,
            q: 2.0,
            duration: 0.05,
            gain: 0.055,
            delay: t
        });
    }
}

export function playShake(explicitProfile = null) {
    if (!isSfxEnabled()) return;
    const profile = activeSoundProfile(explicitProfile);
    if (profile === "dreamland") {
        // Giro estelar brillante de Kirby
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
            tone({ freq: f, type: "sine", duration: 0.09, gain: 0.08, delay: i * 0.055 });
        });
        return;
    }
    for (let i = 0; i < 7; i++) {
        const t = i * 0.065;
        noiseBurst({
            freq: 1120 + Math.sin(i * 1.4) * 440,
            endFreq: 620,
            q: 1.5,
            duration: 0.05,
            gain: 0.05,
            delay: t
        });
    }
}

export function playAffection(explicitProfile = null) {
    if (!isSfxEnabled()) return;
    const profile = activeSoundProfile(explicitProfile);

    if (profile === "wolf" || profile === "fox") {
        if (playSample("affection", profile === "fox" ? 1.24 : 1.0, 0.58)) return;
    }

    if (profile === "hollow") {
        [440, 554.37, 659.25, 880].forEach((f, i) => {
            tone({ freq: f, type: "sine", duration: 0.36, gain: 0.07, delay: i * 0.08 });
        });
        return;
    }

    if (profile === "astro") {
        [660, 880, 1100, 1320].forEach((f, i) => {
            tone({ freq: f, type: "sine", duration: 0.09, gain: 0.08, delay: i * 0.06 });
        });
        return;
    }

    if (profile === "pokemon") {
        // Melodía cálida de curación Pokémon al terminar la Baya Aranja
        [587.33, 587.33, 587.33, 493.88, 783.99].forEach((f, i) => {
            tone({ freq: f, type: "triangle", duration: i === 4 ? 0.24 : 0.11, gain: 0.085, delay: i * 0.11 });
        });
        return;
    }

    // Melodía afectiva cálida para hyrule, dreamland, valley, crew
    tone({ freq: 523.25, type: "sine", duration: 0.16, gain: 0.085, delay: 0 });
    tone({ freq: 659.25, type: "sine", duration: 0.18, gain: 0.085, delay: 0.11 });
    tone({ freq: 783.99, type: "triangle", duration: 0.24, gain: 0.08, delay: 0.22 });
}

export function playFlip() {
    tone({ freq: 520, endFreq: 690, type: "square", duration: 0.045, gain: 0.045 });
}

export function playPractice() {
    tone({ freq: 392, type: "triangle", duration: 0.11, gain: 0.1 });
    tone({ freq: 523.25, type: "triangle", duration: 0.14, gain: 0.11, delay: 0.09 });
}

export function playCorrect() {
    tone({ freq: 587.33, type: "triangle", duration: 0.11, gain: 0.12 });
    tone({ freq: 880, type: "sine", duration: 0.2, gain: 0.11, delay: 0.085 });
}

export function playCombo(n = 1) {
    const semitones = Math.min(12, Math.max(0, Number(n) - 1));
    const root = 440 * Math.pow(2, semitones / 12);
    [1, 1.25, 1.5].forEach((ratio, idx) => {
        tone({ freq: root * ratio, type: "triangle", duration: 0.11, gain: 0.1, delay: idx * 0.06 });
    });
}

export function playWrong() {
    tone({ freq: 290, endFreq: 245, type: "triangle", duration: 0.14, gain: 0.09 });
    tone({ freq: 240, endFreq: 195, type: "sine", duration: 0.18, gain: 0.08, delay: 0.11 });
}

export function playMunch(explicitProfile = null) {
    if (!isSfxEnabled()) return;
    const profile = activeSoundProfile(explicitProfile);

    if (profile === "astro") {
        // Recarga eléctrica cian
        tone({ freq: 420, endFreq: 980, type: "sine", duration: 0.12, gain: 0.09 });
        tone({ freq: 860, endFreq: 1280, type: "triangle", duration: 0.09, gain: 0.06, delay: 0.06 });
        return;
    }
    if (profile === "hollow") {
        // Canalización de Enfoque de Alma (Focus): zumbido armónico ascendente + destello de cristal
        tone({ freq: 293.66, endFreq: 587.33, type: "sine", duration: 0.22, gain: 0.085 });
        tone({ freq: 440, endFreq: 880, type: "triangle", duration: 0.20, gain: 0.05, delay: 0.04, filterFreq: 1400 });
        return;
    }
    if (profile === "slime") {
        // Absorción gelatinosa bloop
        tone({ freq: 280, endFreq: 560, type: "sine", duration: 0.12, gain: 0.11 });
        return;
    }
    if (profile === "dreamland") {
        // Aspirado icónico de Kirby -> pop suave al tragar
        noiseBurst({ freq: 680, endFreq: 1650, q: 1.5, duration: 0.18, gain: 0.085, delay: 0 });
        tone({ freq: 360, endFreq: 720, type: "sine", duration: 0.13, gain: 0.09, delay: 0.14 });
        return;
    }

    // Crujido natural (hueso, bayas, bellota, fruta estrella, donut)
    noiseBurst({ freq: 1180, q: 2.2, duration: 0.07, gain: 0.13, delay: 0 });
    tone({ freq: 145, endFreq: 95, type: "triangle", duration: 0.065, gain: 0.075, delay: 0.005 });
    noiseBurst({ freq: 1420, q: 2.6, duration: 0.065, gain: 0.11, delay: 0.085 });
}

export function playTreatEarn() {
    tone({ freq: 659.25, type: "square", duration: 0.07, gain: 0.055, delay: 0 });
    tone({ freq: 880, type: "square", duration: 0.08, gain: 0.055, delay: 0.07 });
    tone({ freq: 1174.66, type: "triangle", duration: 0.16, gain: 0.09, delay: 0.14 });
}

export function playLessonComplete() {
    const fanfare = [
        { f: 523.25, d: 0.1, t: 0 },
        { f: 659.25, d: 0.1, t: 0.09 },
        { f: 783.99, d: 0.12, t: 0.18 },
        { f: 1046.5, d: 0.34, t: 0.28 }
    ];
    fanfare.forEach(({ f, d, t }) => {
        tone({ freq: f, type: "triangle", duration: d, gain: 0.11, delay: t });
    });
    tone({ freq: 523.25, type: "sine", duration: 0.42, gain: 0.06, delay: 0.28 });
    tone({ freq: 659.25, type: "sine", duration: 0.42, gain: 0.06, delay: 0.28 });
}
