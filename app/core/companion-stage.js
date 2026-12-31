// Escenario interactivo y máquina de estados para los 9 compañeros de Orbis en un solo requestAnimationFrame
// Premios infinitos disponibles en todo momento desde el contenedor temático flotante.

import {
    COMPANION_ASPECT,
    drawCompanion,
    drawContainer,
    drawTreat,
    createTreatCanvas,
    getCompanionMessage
} from "./companion.js";
import { isCompanionPalette, getCompanionTheme } from "./themes-registry.js";
import {
    warmCompanionAudio,
    playVoice,
    playBark,
    playPant,
    playScratch,
    playShake,
    playAffection,
    playMunch
} from "./sfx.js";
import { spawnXpFloat, showCelebrationScreen } from "./fx.js";

const STORAGE_KEY = "orbisVoxelCompanion";
const STORAGE_VERSION = 2;
const DAILY_GOAL_XP = 100;
const EDGE_PAD = 14;
const OBSTACLE_PAD = 10;
const DESKTOP_W = 192;
const MOBILE_W = 96;
const GRAVITY = 1550;
const EAT_DURATION_MS = 2700;
const FETCH_TIMEOUT_MS = 10000;
const EAT_REACH_PX = 42;
const SLEEP_IDLE_MS = 24000;

function getActivePaletteId() {
    return document.documentElement.getAttribute("data-palette") || "";
}

function getActiveThemeId() {
    const id = getActivePaletteId();
    return isCompanionPalette(id) ? id : "voxel";
}

const POSE_SHADOW_SCALE = {
    sit: 0.72,
    stand: 0.96,
    lie: 1.08
};

function todayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function loadProgress() {
    const today = todayKey();
    const fallback = {
        version: STORAGE_VERSION,
        treats: 0,
        xp: 0,
        dailyXp: 0,
        dailyDate: today,
        streakDays: 0,
        lastActiveDate: "",
        totalSessions: 0
    };
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return fallback;
        const sameDay = parsed.dailyDate === today;
        const xp = Number.isFinite(Number(parsed.xp)) ? Math.max(0, Math.floor(Number(parsed.xp))) : 0;
        const totalSessions = Number.isFinite(Number(parsed.totalSessions)) ? Math.max(0, Math.floor(Number(parsed.totalSessions))) : 0;

        // Migración limpia: si provenía de la versión anterior con 3 huesos gratis sin XP ni sesiones, reiniciar a 0
        let treats = Number.isFinite(Number(parsed.treats)) ? Math.max(0, Math.floor(Number(parsed.treats))) : 0;
        if (parsed.version !== STORAGE_VERSION && xp === 0 && totalSessions === 0) {
            treats = 0;
        }

        const normalized = {
            version: STORAGE_VERSION,
            treats,
            xp,
            dailyXp: sameDay && Number.isFinite(Number(parsed.dailyXp)) ? Math.max(0, Math.floor(Number(parsed.dailyXp))) : 0,
            dailyDate: today,
            streakDays: Number.isFinite(Number(parsed.streakDays)) ? Math.max(0, Math.floor(Number(parsed.streakDays))) : 0,
            lastActiveDate: typeof parsed.lastActiveDate === "string" ? parsed.lastActiveDate : "",
            totalSessions
        };
        if (parsed.version !== STORAGE_VERSION) {
            saveProgress(normalized);
        }
        return normalized;
    } catch {
        return fallback;
    }
}

function saveProgress(data) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, version: STORAGE_VERSION }));
    } catch {}
}

function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isPaletteActive() {
    return isCompanionPalette(getActivePaletteId());
}

function hasBlockingModal() {
    return Boolean(document.querySelector(".modal.active, .drawer.active, .tour-overlay.active"));
}

function isMobileLane() {
    return window.innerWidth < 768;
}

function getBucketSize() {
    if (window.innerWidth < 640) return 58;
    if (window.innerWidth < 768) return 68;
    return 88;
}

function getActorWidth() {
    return isMobileLane() ? MOBILE_W : DESKTOP_W;
}

function getActorHeight() {
    return Math.round(getActorWidth() * COMPANION_ASPECT);
}

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function rectsOverlap(a, b, pad = 0) {
    return !(
        a.right + pad <= b.left ||
        a.left - pad >= b.right ||
        a.bottom + pad <= b.top ||
        a.top - pad >= b.bottom
    );
}

let stageController = null;

export function getCompanionProgress() {
    return loadProgress();
}

export function grantCompanionReward({
    xp = 15,
    treats = 1,
    reason = "done",
    targetEl = null,
    celebrate = false,
    title = "Sesión completada",
    subtitle = "",
    stats = []
} = {}) {
    const progress = loadProgress();
    const today = todayKey();

    if (progress.lastActiveDate !== today) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;
        progress.streakDays = progress.lastActiveDate === yKey ? progress.streakDays + 1 : 1;
        progress.lastActiveDate = today;
    }

    const safeXp = Math.max(0, Math.round(Number(xp) || 0));

    progress.xp += safeXp;
    progress.dailyXp += safeXp;
    if (celebrate) progress.totalSessions += 1;
    saveProgress(progress);

    if (!isPaletteActive()) return progress;

    if (safeXp > 0) {
        spawnXpFloat(targetEl, `+${safeXp} XP`);
    }

    if (celebrate) {
        showCelebrationScreen({
            title,
            subtitle,
            xpEarned: safeXp,
            totalXp: progress.xp,
            dailyGoalXp: DAILY_GOAL_XP,
            dailyXp: progress.dailyXp,
            treatEarned: 0,
            stats: stats.length > 0 ? stats : [
                { value: `${progress.streakDays}d`, label: "Racha" },
                { value: `${progress.xp}`, label: "XP total" },
                { value: String(progress.totalSessions), label: "Sesiones" }
            ]
        });
    } else if (stageController) {
        stageController.react(reason, getCompanionMessage(reason, progress.xp));
    }

    return progress;
}

export function notifyCompanionEvent(context = "correct", customText = "") {
    if (!stageController || !isPaletteActive()) return;
    stageController.react(context, customText || getCompanionMessage(context, Date.now()));
}

export function syncCompanionVisibility() {
    stageController?.syncVisibility();
}

export function initCompanionStage() {
    if (stageController) return stageController;

    const initialProgress = loadProgress();
    let treatCount = initialProgress.treats;

    // Capa raíz del escenario
    const stageEl = document.createElement("div");
    stageEl.id = "companion-stage";
    stageEl.className = "companion-stage";
    stageEl.setAttribute("aria-live", "polite");

    const actorWrap = document.createElement("div");
    actorWrap.className = "companion-actor";
    actorWrap.setAttribute("role", "button");
    actorWrap.setAttribute("tabindex", "0");
    actorWrap.setAttribute("aria-label", "Lobo compañero, haz clic para acariciar");

    const shadowEl = document.createElement("div");
    shadowEl.className = "companion-ground-shadow";
    shadowEl.setAttribute("aria-hidden", "true");

    const spriteWrap = document.createElement("div");
    spriteWrap.className = "companion-sprite";
    const wolfCanvas = document.createElement("canvas");
    wolfCanvas.className = "companion-canvas";
    spriteWrap.appendChild(wolfCanvas);
    const wolfCtx = wolfCanvas.getContext("2d");

    const bubbleEl = document.createElement("div");
    bubbleEl.className = "companion-bubble";
    bubbleEl.hidden = true;

    actorWrap.appendChild(shadowEl);
    actorWrap.appendChild(spriteWrap);
    stageEl.appendChild(actorWrap);
    stageEl.appendChild(bubbleEl);

    // Cofre 3D de roble flotante (bottom-right)
    const bucketEl = document.createElement("button");
    bucketEl.type = "button";
    bucketEl.id = "companion-treat-bucket";
    bucketEl.className = "companion-treat-bucket";
    bucketEl.setAttribute("aria-label", "Cofre de huesos, arrastra un hueso para alimentar al lobo");
    bucketEl.setAttribute("draggable", "false");

    const bucketArt = document.createElement("span");
    bucketArt.className = "treat-bucket-art";
    const chestCanvas = document.createElement("canvas");
    chestCanvas.className = "treat-bucket-canvas";
    bucketArt.appendChild(chestCanvas);
    const chestCtx = chestCanvas.getContext("2d");

    bucketEl.appendChild(bucketArt);

    document.body.appendChild(stageEl);
    document.body.appendChild(bucketEl);

    // Estado interno del lobo y cofre 3D
    let fsmState = "idle";
    let pose = "stand";
    let face = "idle";
    let facing = 1;
    let x = 24;
    let y = 0;
    let targetX = x;
    let targetY = y;
    let pathQueue = [];
    let walkSpeed = 128;
    let walkPhase = 0;
    let lastInteractionAt = performance.now();
    let stateStartedAt = performance.now();
    let bubbleUntil = 0;
    let lastFrameAt = performance.now();
    let scrollTimer = null;
    let rafId = null;
    let blinkTimer = 2600;
    let blinkEndAt = 0;
    let nextWanderAt = performance.now() + 9000;
    let nextQuirkAt = performance.now() + 14000;
    let quirkBurstDone = false;
    let droppedTreat = null;
    let fetchDeadlineAt = 0;
    let eatStartedAt = 0;
    let eatBiteStep = -1;
    let hiddenByOverlap = false;
    let lastTreatDragEndedAt = 0;
    let dragState = null;
    let cursorClientX = window.innerWidth / 2;
    let cursorClientY = window.innerHeight / 2;
    let reactionSeed = 0;
    let chestHovered = false;
    let chestOpenSmooth = 0.45;

    // Ángulos 3D suavizados
    let headYawSmooth = 0;
    let headPitchSmooth = 0;
    let headRollSmooth = 0;
    let tailLiftSmooth = 0.3;

    function syncCanvasSizes() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = getActorWidth();
        const h = getActorHeight();
        const cw = Math.round(w * dpr);
        const ch = Math.round(h * dpr);
        if (wolfCanvas.width !== cw || wolfCanvas.height !== ch) {
            wolfCanvas.width = cw;
            wolfCanvas.height = ch;
        }
        const bs = getBucketSize();
        const bPx = Math.round(bs * dpr);
        if (chestCanvas.width !== bPx || chestCanvas.height !== bPx) {
            chestCanvas.width = bPx;
            chestCanvas.height = bPx;
        }
    }

    function updateBucketVisual() {
        syncCanvasSizes();
        const themeId = getActiveThemeId();
        const theme = getCompanionTheme(themeId);
        actorWrap.setAttribute("aria-label", `${theme.companionName}, haz clic para acariciar`);
        bucketEl.setAttribute("aria-label", `${theme.containerLabel}, arrastra ${theme.treatName} para alimentar a ${theme.companionName}`);

        if (chestCtx) {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const size = getBucketSize();
            chestCtx.save();
            chestCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            drawContainer(themeId, chestCtx, size, size, {
                count: 3,
                openAmount: chestOpenSmooth
            });
            chestCtx.restore();
        }
    }

    function setTreats() {
        updateBucketVisual();
    }

    function consumeTreat() {
        // Huesos infinitos desde el cofre
        return true;
    }

    function getStageBounds() {
        const bar = document.querySelector(".app-bar");
        const barRect = bar?.getBoundingClientRect();
        if (isMobileLane()) {
            const bottom = barRect && barRect.top > 120 ? barRect.top : window.innerHeight - 64;
            return { left: 0, right: window.innerWidth, top: 0, bottom };
        }
        const left = barRect && barRect.width > 0 && barRect.right < 200 ? barRect.right : 0;
        return { left, right: window.innerWidth, top: 0, bottom: window.innerHeight };
    }

    function getMobileLane(bounds = getStageBounds()) {
        const actorW = getActorWidth();
        const actorH = getActorHeight();
        const bucketRect = bucketEl.getBoundingClientRect();
        const laneY = Math.max(bounds.top + 8, bounds.bottom - actorH - 4);
        const minX = bounds.left + 8;
        const rightLimit = bucketRect.width > 0 ? bucketRect.left - actorW - 10 : bounds.right - actorW - getBucketSize() - 22;
        const maxX = Math.max(minX, rightLimit);
        return { laneY, minX, maxX };
    }

    function isFeedingSequence() {
        return fsmState === "fetch" || fsmState === "eat" || Boolean(droppedTreat);
    }

    function setPose(nextPose) {
        if (pose === nextPose) return;
        pose = nextPose;
        const scale = POSE_SHADOW_SCALE[pose] ?? 0.96;
        shadowEl.style.transform = `translateX(-50%) scaleX(${scale})`;
    }

    function setFace(nextFace) {
        face = nextFace;
    }

    function setState(nextState, nextPose = null, nextFace = null) {
        fsmState = nextState;
        stateStartedAt = performance.now();
        quirkBurstDone = false;
        if (nextPose) setPose(nextPose);
        if (nextFace) setFace(nextFace);
        actorWrap.dataset.state = fsmState;
        actorWrap.dataset.pose = pose;
        actorWrap.dataset.face = face;
        actorWrap.classList.toggle("is-eating", fsmState === "eat");
        actorWrap.classList.toggle("is-happy", fsmState === "happy");
        stageEl.classList.toggle("is-feeding", isFeedingSequence());
    }

    function showBubble(text, ms = 2500) {
        if (!text || !isPaletteActive() || hasBlockingModal()) return;
        bubbleEl.textContent = text;
        bubbleEl.hidden = false;
        bubbleUntil = performance.now() + ms;
        positionBubble();
    }

    function positionBubble() {
        if (bubbleEl.hidden) return;
        const actorW = getActorWidth();
        const bubbleW = bubbleEl.offsetWidth || 156;
        const bubbleH = bubbleEl.offsetHeight || 38;
        const left = clamp(x + actorW / 2 - bubbleW / 2, 8, window.innerWidth - bubbleW - 8);
        const top = Math.max(8, y - bubbleH - 6);
        bubbleEl.style.left = `${Math.round(left)}px`;
        bubbleEl.style.top = `${Math.round(top)}px`;
    }

    function applyTransform(bobY = 0) {
        const w = getActorWidth();
        const h = getActorHeight();
        actorWrap.style.width = `${w}px`;
        actorWrap.style.height = `${h}px`;
        actorWrap.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y + bobY)}px, 0)`;
        if (!bubbleEl.hidden) positionBubble();
    }

    function spawnBurstParticles(kind = "heart", count = 4, customPos = null) {
        if (prefersReducedMotion()) return;
        const w = getActorWidth();
        const cx = customPos ? customPos.x : x + w * 0.5;
        const cy = customPos ? customPos.y : y + getActorHeight() * 0.25;

        for (let i = 0; i < count; i++) {
            const p = document.createElement("span");
            p.className = `companion-fx-dot is-${kind}`;
            const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
            const dist = 24 + Math.random() * 34;
            p.style.left = `${Math.round(cx + (Math.random() - 0.5) * 26)}px`;
            p.style.top = `${Math.round(cy)}px`;
            p.style.setProperty("--dx", `${Math.round(Math.cos(angle) * dist)}px`);
            p.style.setProperty("--dy", `${Math.round(Math.sin(angle) * dist)}px`);
            stageEl.appendChild(p);
            setTimeout(() => p.remove(), 900);
        }
    }

    function collectObstacles() {
        const obstacles = [];
        const activeView = document.querySelector(".view.active");
        const bucketRect = bucketEl.getBoundingClientRect();
        if (bucketRect.width > 0) obstacles.push(bucketRect);

        if (!activeView) return obstacles;

        const selector = "button, a, input, select, textarea, iframe, audio, .orbis-switch, .summary-progress, .timer-goal-bar, canvas";
        activeView.querySelectorAll(selector).forEach((el) => {
            const r = el.getBoundingClientRect();
            if (r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < window.innerHeight) {
                obstacles.push(r);
            }
        });

        const walker = document.createTreeWalker(activeView, NodeFilter.SHOW_TEXT);
        let node = walker.nextNode();
        let visited = 0;
        while (node && visited < 220) {
            visited++;
            if (node.nodeValue && node.nodeValue.trim().length > 0) {
                const range = document.createRange();
                range.selectNodeContents(node);
                const rects = range.getClientRects();
                for (let i = 0; i < rects.length; i++) {
                    const r = rects[i];
                    if (r.width > 6 && r.height > 6 && r.bottom > 0 && r.top < window.innerHeight) {
                        obstacles.push(r);
                    }
                }
            }
            node = walker.nextNode();
        }
        return obstacles;
    }

    function isSpotClear(px, py, obstacles) {
        const rect = {
            left: px,
            top: py,
            right: px + getActorWidth(),
            bottom: py + getActorHeight()
        };
        return obstacles.every((obs) => !rectsOverlap(rect, obs, OBSTACLE_PAD));
    }

    function findSafeSpot(preferredX = null, preferredY = null) {
        const bounds = getStageBounds();
        if (isMobileLane()) {
            const lane = getMobileLane(bounds);
            const target = preferredX === null ? lane.minX + 12 : preferredX;
            return { x: clamp(target, lane.minX, lane.maxX), y: lane.laneY, found: true };
        }

        const w = getActorWidth();
        const h = getActorHeight();
        const obstacles = collectObstacles();
        const minX = bounds.left + EDGE_PAD;
        const maxX = Math.max(minX, bounds.right - w - getBucketSize() - 28);
        const minY = bounds.top + EDGE_PAD + 32;
        const groundY = Math.max(minY, bounds.bottom - h - 8);

        const desiredX = preferredX !== null ? clamp(preferredX, minX, maxX) : minX + 24;
        if (isSpotClear(desiredX, groundY, obstacles)) {
            return { x: desiredX, y: groundY, found: true };
        }
        for (let cx = minX; cx <= maxX; cx += 48) {
            if (isSpotClear(cx, groundY, obstacles)) {
                return { x: cx, y: groundY, found: true };
            }
        }
        if (preferredX !== null && preferredY !== null) {
            const cx = clamp(preferredX, minX, maxX);
            const cy = clamp(preferredY, minY, groundY);
            if (isSpotClear(cx, cy, obstacles)) return { x: cx, y: cy, found: true };
        }
        return { x: minX + 16, y: groundY, found: true };
    }

    function buildSafePath(destX, destY) {
        if (isMobileLane()) {
            const lane = getMobileLane();
            return [{ x: clamp(destX, lane.minX, lane.maxX), y: lane.laneY }];
        }
        const bounds = getStageBounds();
        const obstacles = collectObstacles();
        const w = getActorWidth();
        const h = getActorHeight();
        const dest = { x: destX, y: destY };

        const segmentClear = (ax, ay, bx, by) => {
            const steps = 6;
            for (let i = 1; i <= steps; i++) {
                const t = i / steps;
                const px = ax + (bx - ax) * t;
                const py = ay + (by - ay) * t;
                if (!isSpotClear(px, py, obstacles)) return false;
            }
            return true;
        };

        if (segmentClear(x, y, destX, destY)) return [dest];
        if (segmentClear(x, y, destX, y) && segmentClear(destX, y, destX, destY)) {
            return [{ x: destX, y }, dest];
        }
        if (segmentClear(x, y, x, destY) && segmentClear(x, destY, destX, destY)) {
            return [{ x, y: destY }, dest];
        }
        const bottomTrack = Math.max(bounds.top + EDGE_PAD, bounds.bottom - h - 8);
        return [
            { x, y: bottomTrack },
            { x: clamp(destX, bounds.left + EDGE_PAD, bounds.right - w - EDGE_PAD), y: bottomTrack },
            dest
        ];
    }

    function walkToPoint(destX, destY, { speed = 128, endState = "idle", endPose = "sit", endFace = "idle" } = {}) {
        const bounds = getStageBounds();
        const w = getActorWidth();
        const h = getActorHeight();

        if (isMobileLane()) {
            const lane = getMobileLane(bounds);
            targetX = clamp(destX, lane.minX, lane.maxX);
            targetY = lane.laneY;
            pathQueue = [{ x: targetX, y: targetY }];
        } else {
            const clampedX = clamp(destX, bounds.left + EDGE_PAD, bounds.right - w - EDGE_PAD);
            const clampedY = clamp(destY, bounds.top + EDGE_PAD, bounds.bottom - h - 8);
            targetX = clampedX;
            targetY = clampedY;
            pathQueue = isFeedingSequence() ? [{ x: clampedX, y: clampedY }] : buildSafePath(clampedX, clampedY);
        }

        walkSpeed = speed;
        actorWrap.dataset.endState = endState;
        actorWrap.dataset.endPose = endPose;
        actorWrap.dataset.endFace = endFace;
        if (!isFeedingSequence()) {
            setState("walk", "stand", "idle");
        }
    }

    function ensureNotOverlapping(forceGround = false) {
        if (!isPaletteActive() || hasBlockingModal()) return;
        const bounds = getStageBounds();
        if (isMobileLane()) {
            const lane = getMobileLane(bounds);
            x = clamp(x, lane.minX, lane.maxX);
            y = lane.laneY;
            hiddenByOverlap = false;
            actorWrap.classList.remove("is-hidden-overlap");
            applyTransform(0);
            return;
        }
        if (isFeedingSequence()) return;

        const obstacles = collectObstacles();
        const groundY = Math.max(bounds.top + EDGE_PAD + 32, bounds.bottom - getActorHeight() - 8);
        const floatingHigh = y < groundY - 36;
        if (forceGround || floatingHigh || !isSpotClear(x, y, obstacles)) {
            const spot = findSafeSpot(x, groundY);
            x = spot.x;
            y = spot.y;
            hiddenByOverlap = !spot.found;
            actorWrap.classList.toggle("is-hidden-overlap", hiddenByOverlap);
            applyTransform(0);
        } else if (hiddenByOverlap) {
            hiddenByOverlap = false;
            actorWrap.classList.remove("is-hidden-overlap");
        }
    }

    function startEating() {
        if (droppedTreat?.el) {
            droppedTreat.el.remove();
            droppedTreat = null;
        }
        const ok = consumeTreat();
        if (!ok) {
            setState("idle", "sit", "idle");
            return;
        }
        hiddenByOverlap = false;
        actorWrap.classList.remove("is-hidden-overlap");
        setState("eat", "sit", "eat");
        eatStartedAt = performance.now();
        eatBiteStep = -1;
        lastInteractionAt = eatStartedAt;
        showBubble(getCompanionMessage("eat", reactionSeed++), 2600);
    }

    function beginFetchTreat() {
        if (!droppedTreat) return;
        hiddenByOverlap = false;
        actorWrap.classList.remove("is-hidden-overlap");
        fetchDeadlineAt = performance.now() + FETCH_TIMEOUT_MS;
        walkSpeed = isMobileLane() ? 210 : 300;
        pathQueue = [];
        setState("fetch", "stand", "curious");
        showBubble(getCompanionMessage("fetch", reactionSeed++), 1800);
        playVoice("curious");
    }

    function spawnDroppedTreat(startX, startY, vx) {
        if (droppedTreat?.el) {
            droppedTreat.el.remove();
        }
        const size = isMobileLane() ? 42 : 54;
        const themeId = getActiveThemeId();
        const el = document.createElement("div");
        el.className = "companion-dropped-treat";
        const canvas = createTreatCanvas(size, { rotX: 0.48, rotY: -0.5, rotZ: -0.35 }, themeId);
        el.appendChild(canvas);
        document.body.appendChild(el);

        const bounds = getStageBounds();
        const floorY = isMobileLane()
            ? getMobileLane(bounds).laneY + getActorHeight() - 18
            : Math.min(window.innerHeight - 28, bounds.bottom - 24);

        droppedTreat = {
            el,
            canvas,
            size,
            themeId,
            x: clamp(startX, 24, window.innerWidth - 24),
            y: clamp(startY, 24, floorY),
            vx: clamp(vx, -520, 520),
            vy: -120,
            rotY: -0.5,
            rotZ: -0.35,
            bounces: 0,
            floorY,
            settled: false
        };
        beginFetchTreat();
    }

    function handlePet() {
        warmCompanionAudio();
        lastInteractionAt = performance.now();
        reactionSeed++;
        spawnBurstParticles("heart", 4);
        if (fsmState === "eat") {
            playAffection();
            return;
        }
        setState("happy", "sit", "happy");
        showBubble(getCompanionMessage("pet", reactionSeed), 2200);
        playBark("happy");
    }

    function react(context = "correct", text = "") {
        lastInteractionAt = performance.now();
        reactionSeed++;
        if (fsmState === "eat" || fsmState === "fetch") return;
        const isEncourage = context === "errorEncourage";
        setState(isEncourage ? "encourage" : "happy", "sit", isEncourage ? "encourage" : "happy");
        if (text) showBubble(text, 2800);
        if (!isEncourage) {
            spawnBurstParticles("spark", 4);
            playBark("happy");
        }
    }

    let lastActiveViewId = document.querySelector(".view.active")?.id || "";
    let isSyncing = false;
    function syncVisibility() {
        if (isSyncing) return;
        isSyncing = true;
        try {
            const visible = isPaletteActive() && !hasBlockingModal();
            if (stageEl.classList.contains("is-active") !== visible) {
                stageEl.classList.toggle("is-active", visible);
            }
            if (bucketEl.classList.contains("is-active") !== visible) {
                bucketEl.classList.toggle("is-active", visible);
            }
            if (!visible) {
                bubbleEl.hidden = true;
                return;
            }
            const activeViewId = document.querySelector(".view.active")?.id || "";
            const viewChanged = activeViewId !== lastActiveViewId;
            lastActiveViewId = activeViewId;
            updateBucketVisual();
            ensureNotOverlapping(viewChanged);
            applyTransform(0);
        } finally {
            isSyncing = false;
        }
    }

    // Hover en cofre para abrir la tapa 3D suavemente
    bucketEl.addEventListener("pointerenter", () => { chestHovered = true; });
    bucketEl.addEventListener("pointerleave", () => { chestHovered = false; });

    // Arrastre estricto de huesos desde el cofre
    bucketEl.addEventListener("dragstart", (e) => e.preventDefault());

    bucketEl.addEventListener("pointerdown", (e) => {
        if (!isPaletteActive() || hasBlockingModal()) return;
        warmCompanionAudio();
        if (isFeedingSequence()) return;
        e.preventDefault();
        try {
            bucketEl.setPointerCapture(e.pointerId);
        } catch {}

        const dragSize = isMobileLane() ? 46 : 58;
        const dragThemeId = getActiveThemeId();
        const ghost = document.createElement("div");
        ghost.className = "companion-drag-treat";
        const dragCanvas = createTreatCanvas(dragSize, { rotX: 0.42, rotY: -0.45, rotZ: -0.4 }, dragThemeId);
        ghost.appendChild(dragCanvas);
        document.body.appendChild(ghost);

        dragState = {
            pointerId: e.pointerId,
            ghost,
            canvas: dragCanvas,
            size: dragSize,
            themeId: dragThemeId,
            x: e.clientX,
            y: e.clientY,
            lastX: e.clientX,
            lastTime: performance.now(),
            vx: 0
        };
        ghost.style.transform = `translate3d(${e.clientX - dragSize / 2}px, ${e.clientY - dragSize / 2}px, 0)`;
        setState("curious", pose === "lie" ? "stand" : pose, "curious");
        lastInteractionAt = performance.now();
    });

    bucketEl.addEventListener("pointermove", (e) => {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        const now = performance.now();
        const dt = Math.max(0.008, (now - dragState.lastTime) / 1000);
        const instantVx = (e.clientX - dragState.lastX) / dt;
        dragState.vx = dragState.vx * 0.65 + instantVx * 0.35;
        dragState.lastX = e.clientX;
        dragState.lastTime = now;
        dragState.x = e.clientX;
        dragState.y = e.clientY;
        const tiltRad = clamp(dragState.vx * 0.0012, -0.5, 0.5);
        const ctx = dragState.canvas.getContext("2d");
        if (ctx) {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            drawTreat(dragState.themeId, ctx, dragState.size, dragState.size, {
                rotX: 0.42,
                rotY: -0.45 + tiltRad * 1.1,
                rotZ: -0.4 + tiltRad
            });
            ctx.restore();
        }
        dragState.ghost.style.transform = `translate3d(${e.clientX - dragState.size / 2}px, ${e.clientY - dragState.size / 2}px, 0)`;
    });

    const endDrag = (e) => {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        const finished = dragState;
        dragState = null;
        finished.ghost.remove();
        lastTreatDragEndedAt = performance.now();

        try {
            bucketEl.releasePointerCapture(e.pointerId);
        } catch {}

        const bucketRect = bucketEl.getBoundingClientRect();
        const onBucket = rectsOverlap(
            { left: finished.x, right: finished.x, top: finished.y, bottom: finished.y },
            bucketRect,
            2
        );
        if (onBucket) {
            if (fsmState === "curious") setState("idle", pose, "idle");
            return;
        }

        const actorRect = {
            left: x,
            top: y,
            right: x + getActorWidth(),
            bottom: y + getActorHeight()
        };
        const onActor = rectsOverlap(
            { left: finished.x, right: finished.x, top: finished.y, bottom: finished.y },
            actorRect,
            10
        );
        if (onActor && !hiddenByOverlap) {
            startEating();
            return;
        }

        spawnDroppedTreat(finished.x, finished.y, finished.vx);
    };

    bucketEl.addEventListener("pointerup", endDrag);
    bucketEl.addEventListener("pointercancel", endDrag);

    // Acariciar al lobo
    actorWrap.addEventListener("click", (e) => {
        e.stopPropagation();
        if (performance.now() - lastTreatDragEndedAt < 450) return;
        handlePet();
    });

    actorWrap.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handlePet();
        }
    });

    document.addEventListener("pointermove", (e) => {
        cursorClientX = e.clientX;
        cursorClientY = e.clientY;
    }, { passive: true });

    // Clic en espacio libre para caminar y alternar postura sit / lie
    document.addEventListener("click", (e) => {
        if (!isPaletteActive() || hasBlockingModal()) return;
        if (performance.now() - lastTreatDragEndedAt < 450) return;
        if (isFeedingSequence()) return;
        const sel = window.getSelection?.();
        if (sel && sel.toString().trim().length > 0) return;
        if (e.target.closest?.("button, a, input, select, textarea, label, .modal, .companion-actor, .companion-treat-bucket, .card, .summary-card, .timer-card, .orbis-select, .pomodoro-display, .pomodoro-settings, .pomodoro-stats-sidebar")) {
            return;
        }

        lastInteractionAt = performance.now();
        const nextEndPose = pose === "sit" ? "lie" : "sit";
        walkToPoint(e.clientX - getActorWidth() * 0.5, e.clientY - getActorHeight() * 0.65, {
            speed: isMobileLane() ? 140 : 160,
            endState: "idle",
            endPose: nextEndPose,
            endFace: "idle"
        });
    });

    window.addEventListener("scroll", () => {
        if (isMobileLane()) return;
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => ensureNotOverlapping(false), 180);
    }, { passive: true, capture: true });

    window.addEventListener("resize", () => {
        syncCanvasSizes();
        updateBucketVisual();
        syncVisibility();
    });

    const attrObserver = new MutationObserver((records) => {
        const relevant = records.some((r) => {
            const t = r.target;
            if (t === document.documentElement) return true;
            if (!(t instanceof Element)) return false;
            if (t === stageEl || t === bucketEl || stageEl.contains(t) || bucketEl.contains(t)) return false;
            return t.matches(".modal, .drawer, .tour-overlay, .view, body");
        });
        if (relevant) syncVisibility();
    });
    attrObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-palette", "data-theme"] });
    attrObserver.observe(document.body, { attributes: true, subtree: true, attributeFilter: ["class"] });

    // Bucle único requestAnimationFrame (física + FSM + render 3D lobo & cofre)
    function animate(now) {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameAt) / 1000));
        lastFrameAt = now;

        if (!isPaletteActive() || hasBlockingModal()) {
            rafId = requestAnimationFrame(animate);
            return;
        }

        // Física 3D de hueso lanzado
        if (droppedTreat) {
            if (!droppedTreat.settled) {
                droppedTreat.vy += GRAVITY * dt;
                droppedTreat.x += droppedTreat.vx * dt;
                droppedTreat.y += droppedTreat.vy * dt;
                droppedTreat.rotY += (droppedTreat.vx * 0.008 + 2.4) * dt;
                droppedTreat.rotZ += droppedTreat.vx * 0.012 * dt;

                if (droppedTreat.x < 24) {
                    droppedTreat.x = 24;
                    droppedTreat.vx = Math.abs(droppedTreat.vx) * 0.6;
                } else if (droppedTreat.x > window.innerWidth - 24) {
                    droppedTreat.x = window.innerWidth - 24;
                    droppedTreat.vx = -Math.abs(droppedTreat.vx) * 0.6;
                }

                if (droppedTreat.y >= droppedTreat.floorY) {
                    droppedTreat.y = droppedTreat.floorY;
                    if (droppedTreat.bounces < 2 && Math.abs(droppedTreat.vy) > 95) {
                        droppedTreat.vy *= -0.42;
                        droppedTreat.vx *= 0.65;
                        droppedTreat.bounces += 1;
                    } else {
                        droppedTreat.vy = 0;
                        droppedTreat.vx = 0;
                        droppedTreat.rotZ = 0.04;
                        droppedTreat.settled = true;
                    }
                }
                const dCtx = droppedTreat.canvas.getContext("2d");
                if (dCtx) {
                    const dpr = Math.min(window.devicePixelRatio || 1, 2);
                    dCtx.save();
                    dCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
                    drawTreat(droppedTreat.themeId, dCtx, droppedTreat.size, droppedTreat.size, {
                        rotX: droppedTreat.settled ? 0.85 : 0.45,
                        rotY: droppedTreat.rotY,
                        rotZ: droppedTreat.rotZ,
                        pulse: now * 0.008
                    });
                    dCtx.restore();
                }
            }
            const half = droppedTreat.size * 0.5;
            droppedTreat.el.style.transform = `translate3d(${Math.round(droppedTreat.x - half)}px, ${Math.round(droppedTreat.y - half)}px, 0)`;
        }

        if (!bubbleEl.hidden && now >= bubbleUntil) {
            bubbleEl.hidden = true;
        }

        // Máquina de estados
        if (fsmState === "fetch" && (!droppedTreat || now >= fetchDeadlineAt)) {
            if (droppedTreat?.el) {
                droppedTreat.el.remove();
                droppedTreat = null;
            }
            setState("idle", "sit", "idle");
        } else if (fsmState === "eat") {
            const elapsed = now - eatStartedAt;
            const bites = [180, 1080, 1980];
            for (let i = bites.length - 1; i >= 0; i--) {
                if (elapsed >= bites[i] && eatBiteStep < i) {
                    eatBiteStep = i;
                    playMunch();
                    const w = getActorWidth();
                    const h = getActorHeight();
                    const bonePos = {
                        x: x + w * (facing >= 0 ? 0.68 : 0.32),
                        y: y + h * 0.78
                    };
                    spawnBurstParticles("crumb", 6, bonePos);
                    if (i === 2) spawnBurstParticles("heart", 3);
                    break;
                }
            }
            if (elapsed >= EAT_DURATION_MS) {
                setState("happy", "sit", "happy");
                playAffection();
                spawnBurstParticles("heart", 5);
            }
        } else if (fsmState === "happy" || fsmState === "encourage") {
            if (now - stateStartedAt > 2600) {
                setState("idle", "sit", "idle");
            }
        } else if (fsmState === "pant") {
            if (!quirkBurstDone) {
                quirkBurstDone = true;
                playPant(3);
            }
            if (now - stateStartedAt > 1900) {
                setState("idle", "sit", "idle");
            }
        } else if (fsmState === "scratch") {
            if (!quirkBurstDone) {
                quirkBurstDone = true;
                playScratch();
                spawnBurstParticles("dust", 5);
            }
            if (now - stateStartedAt > 1500) {
                setState("idle", "sit", "idle");
            }
        } else if (fsmState === "shake") {
            if (!quirkBurstDone) {
                quirkBurstDone = true;
                playShake();
                spawnBurstParticles("droplet", 7);
            }
            if (now - stateStartedAt > 1250) {
                setState("idle", "stand", "idle");
            }
        } else if (fsmState === "idle" && now - lastInteractionAt > SLEEP_IDLE_MS) {
            setState("sleep", "lie", "sleep");
        } else if (fsmState === "idle" && now >= nextQuirkAt && !dragState) {
            nextQuirkAt = now + 18000 + Math.random() * 14000;
            const roll = Math.random();
            if (roll < 0.36) {
                setState("scratch", "sit", "idle");
            } else if (roll < 0.7) {
                setState("shake", "stand", "idle");
            } else {
                setState("pant", "sit", "pant");
            }
        } else if (fsmState === "idle" && now >= nextWanderAt && !dragState) {
            nextWanderAt = now + 11000 + Math.random() * 8000;
            if (isMobileLane()) {
                const lane = getMobileLane();
                const wanderX = lane.minX + Math.random() * Math.max(10, lane.maxX - lane.minX);
                walkToPoint(wanderX, lane.laneY, { speed: 85, endState: "idle", endPose: "sit", endFace: "idle" });
            } else {
                const spot = findSafeSpot(
                    Math.random() * window.innerWidth,
                    window.innerHeight - getActorHeight() - 8
                );
                if (spot.found) {
                    walkToPoint(spot.x, spot.y, { speed: 95, endState: "idle", endPose: "sit", endFace: "idle" });
                }
            }
        }

        // Movimiento sobre la ruta (en fetch persigue la posición real actual del hueso hasta llegar a él)
        let bobY = 0;
        const walking = fsmState === "walk" || fsmState === "fetch";
        if (fsmState === "fetch" && droppedTreat) {
            const bounds = getStageBounds();
            const actorW = getActorWidth();
            const actorH = getActorHeight();
            const mouthOffsetX = facing >= 0 ? actorW * 0.68 : actorW * 0.32;
            const mouthX = x + mouthOffsetX;
            const mouthY = y + actorH * 0.72;
            const distToBone = Math.hypot(droppedTreat.x - mouthX, droppedTreat.y - mouthY);

            if (droppedTreat.settled && distToBone <= EAT_REACH_PX) {
                facing = droppedTreat.x >= x + actorW * 0.5 ? 1 : -1;
                startEating();
            } else {
                const goalX = clamp(
                    droppedTreat.x - actorW * 0.5,
                    isMobileLane() ? getMobileLane(bounds).minX : bounds.left + EDGE_PAD,
                    isMobileLane() ? getMobileLane(bounds).maxX : Math.max(bounds.left + EDGE_PAD, bounds.right - actorW - EDGE_PAD)
                );
                const goalY = isMobileLane()
                    ? getMobileLane(bounds).laneY
                    : clamp(droppedTreat.y - actorH * 0.72, bounds.top + EDGE_PAD, bounds.bottom - actorH - 8);
                const dx = goalX - x;
                const dy = goalY - y;
                const dist = Math.hypot(dx, dy);
                if (dist > 3) {
                    facing = dx >= 0 ? 1 : -1;
                    const stepDist = Math.min(dist, walkSpeed * dt);
                    x += (dx / dist) * stepDist;
                    y += (dy / dist) * stepDist;
                    walkPhase += dt * 16;
                    if (!prefersReducedMotion()) {
                        bobY = -Math.abs(Math.sin(walkPhase)) * 5;
                    }
                } else {
                    x = goalX;
                    y = goalY;
                    facing = droppedTreat.x >= x + actorW * 0.5 ? 1 : -1;
                    if (droppedTreat.settled) {
                        startEating();
                    }
                }
            }
        } else if (fsmState === "walk") {
            const waypoint = pathQueue[0];
            if (waypoint) {
                const dx = waypoint.x - x;
                const dy = waypoint.y - y;
                const dist = Math.hypot(dx, dy);
                if (dist > 4) {
                    facing = dx >= -1 ? 1 : -1;
                    const stepDist = Math.min(dist, walkSpeed * dt);
                    x += (dx / dist) * stepDist;
                    y += (dy / dist) * stepDist;
                    walkPhase += dt * 11;
                    if (!prefersReducedMotion()) {
                        bobY = -Math.abs(Math.sin(walkPhase)) * 3;
                    }
                } else {
                    x = waypoint.x;
                    y = waypoint.y;
                    pathQueue.shift();
                }
            }
            if (pathQueue.length === 0) {
                const wasFast = walkSpeed >= 150;
                const endState = actorWrap.dataset.endState || "idle";
                const endPose = actorWrap.dataset.endPose || "sit";
                const endFace = actorWrap.dataset.endFace || "idle";
                if (wasFast && endState === "idle" && endPose === "sit") {
                    setState("pant", "sit", "pant");
                } else {
                    setState(endState, endPose, endFace);
                }
            }
        }

        // Parpadeo periódico
        blinkTimer -= dt * 1000;
        if (blinkTimer <= 0 && face === "idle") {
            blinkEndAt = now + 130;
            blinkTimer = 3200 + Math.random() * 2800;
        }
        const isBlinking = now < blinkEndAt;

        // Cinemática 3D suave (elevación de cola, ladeo curioso, mirada, sacudida axial)
        const reduced = prefersReducedMotion();
        const lookTargetX = dragState ? dragState.x : (droppedTreat ? droppedTreat.x : cursorClientX);
        const lookTargetY = dragState ? dragState.y : (droppedTreat ? droppedTreat.y : cursorClientY);
        const actorCx = x + getActorWidth() * 0.5;
        const actorCy = y + getActorHeight() * 0.4;

        const targetHeadYaw = fsmState === "sleep" ? 0 : clamp(((lookTargetX - actorCx) / 360) * 0.45, -0.42, 0.42);
        const targetHeadPitch = fsmState === "sleep" ? 0.15 : clamp(((lookTargetY - actorCy) / 360) * 0.28, -0.25, 0.25);
        // Ladeo icónico de cabeza al sostener un hueso o estar curioso
        const targetHeadRoll = (dragState || fsmState === "curious") ? 0.42
            : fsmState === "scratch" ? -0.32
            : fsmState === "happy" ? Math.sin(now * 0.008) * 0.14
            : 0;
        // Elevación real de la cola según ánimo (alta al estar feliz/comiendo/buscando, baja al descansar)
        const targetTailLift = (fsmState === "happy" || fsmState === "eat" || fsmState === "fetch" || Boolean(dragState)) ? 0.92
            : fsmState === "sleep" ? -0.25
            : fsmState === "walk" ? 0.5
            : 0.35;

        headYawSmooth = lerp(headYawSmooth, targetHeadYaw, 0.12);
        headPitchSmooth = lerp(headPitchSmooth, targetHeadPitch, 0.12);
        headRollSmooth = lerp(headRollSmooth, targetHeadRoll, 0.16);
        tailLiftSmooth = lerp(tailLiftSmooth, targetTailLift, 0.1);

        const tailWagFreq = (fsmState === "happy" || fsmState === "fetch" || fsmState === "eat" || Boolean(dragState)) ? 0.017
            : fsmState === "sleep" ? 0.0025
            : 0.007;
        const tailWagAmp = (fsmState === "happy" || fsmState === "fetch" || fsmState === "eat" || Boolean(dragState)) ? 0.65
            : fsmState === "sleep" ? 0.06
            : 0.24;
        const tailWag = reduced ? 0 : Math.sin(now * tailWagFreq) * tailWagAmp;

        const shakeRoll = (!reduced && fsmState === "shake") ? Math.sin(now * 0.055) * 0.62 : 0;

        // Renderizar compañero activo en canvas
        if (wolfCtx) {
            syncCanvasSizes();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = getActorWidth();
            const h = getActorHeight();
            const activeThemeId = getActiveThemeId();
            wolfCtx.save();
            wolfCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            drawCompanion(activeThemeId, wolfCtx, w, h, {
                fsmState,
                stateElapsed: Math.max(0, now - stateStartedAt),
                isSprinting: fsmState === "fetch",
                pose,
                face,
                facing,
                walkPhase,
                isWalking: walking && !reduced,
                tailWag,
                tailLift: tailLiftSmooth,
                headYaw: reduced ? 0 : headYawSmooth,
                headPitch: reduced ? 0 : headPitchSmooth,
                headRoll: reduced ? 0 : headRollSmooth,
                shakeRoll,
                scratchPhase: now * 0.036,
                isScratching: fsmState === "scratch" && !reduced,
                chewPhase: now * 0.022,
                isEating: fsmState === "eat",
                eatProgress: fsmState === "eat" ? clamp((now - eatStartedAt) / EAT_DURATION_MS, 0, 1) : 0,
                biteLevel: Math.max(0, eatBiteStep),
                pantPhase: now * 0.025,
                isPanting: fsmState === "pant",
                isBlinking,
                breathPhase: reduced ? 0 : now * 0.0035
            });
            wolfCtx.restore();
        }

        // Animar bisagra de tapa del cofre 3D (siempre listo con huesos infinitos)
        const targetOpen = (dragState || chestHovered) ? 1.0 : 0.45;
        if (Math.abs(chestOpenSmooth - targetOpen) > 0.01) {
            chestOpenSmooth = lerp(chestOpenSmooth, targetOpen, 0.18);
            updateBucketVisual();
        }

        applyTransform(bobY);
        rafId = requestAnimationFrame(animate);
    }

    const initialSpot = findSafeSpot(24, window.innerHeight - getActorHeight() - 8);
    x = initialSpot.x;
    y = initialSpot.y;
    syncCanvasSizes();
    updateBucketVisual();
    syncVisibility();
    applyTransform(0);
    rafId = requestAnimationFrame(animate);

    stageController = {
        setTreats,
        react,
        syncVisibility,
        getState() {
            return { fsmState, pose, face, treatCount, x: Math.round(x), y: Math.round(y) };
        },
        setPreviewPose(nextPose, nextFace = "idle", extra = {}) {
            setPose(nextPose);
            setFace(nextFace);
            if (extra.state) setState(extra.state, nextPose, nextFace);
        },
        destroy() {
            if (rafId) cancelAnimationFrame(rafId);
            attrObserver.disconnect();
            stageEl.remove();
            bucketEl.remove();
            stageController = null;
        }
    };

    return stageController;
}
