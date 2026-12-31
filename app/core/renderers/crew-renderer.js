// Renderizador de Among Us (crew) con sprites PNG por frame (assets/worlds/crew/*.png),
// dona glaseada (donut.png) y bandeja metálica de cafetería (tray.png).

function loadSprite(src) {
    if (typeof Image === "undefined") return null;
    const img = new Image();
    img.src = src;
    return img;
}

function isReady(img) {
    return Boolean(img && img.complete && img.naturalWidth > 0);
}

const SPRITES = {
    tray: loadSprite("assets/worlds/crew/tray.png"),
    donut: loadSprite("assets/worlds/crew/donut.png"),
    idle: loadSprite("assets/worlds/crew/idle.png"),
    walk: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => loadSprite(`assets/worlds/crew/walk-${n}.png`)),
    happy: [1, 2, 3, 4].map((n) => loadSprite(`assets/worlds/crew/happy-${n}.png`)),
    eat: [1, 2, 3, 4].map((n) => loadSprite(`assets/worlds/crew/eat-${n}.png`)),
    sleep: loadSprite("assets/worlds/crew/sleep.png")
};

function pickCrewSprite({ isEating, eatProgress, face, stateElapsed, isWalking, walkPhase, pose }) {
    if (isEating) {
        const readyEat = SPRITES.eat.filter(isReady);
        if (readyEat.length > 0) {
            const idx = Math.floor(Math.max(0, eatProgress) * readyEat.length * 2.2) % readyEat.length;
            return readyEat[idx];
        }
    }
    if (face === "happy") {
        const readyHappy = SPRITES.happy.filter(isReady);
        if (readyHappy.length > 0) {
            const idx = Math.floor((stateElapsed / 90)) % readyHappy.length;
            return readyHappy[idx];
        }
    }
    if (pose === "lie" && isReady(SPRITES.sleep)) return SPRITES.sleep;
    if (isWalking) {
        const readyWalk = SPRITES.walk.filter(isReady);
        if (readyWalk.length > 0) {
            const idx = Math.floor((walkPhase / (Math.PI * 3.0)) * readyWalk.length) % readyWalk.length;
            return readyWalk[((idx % readyWalk.length) + readyWalk.length) % readyWalk.length];
        }
    }
    return isReady(SPRITES.idle) ? SPRITES.idle : null;
}

export function drawCrewTreat(ctx, width, height, { biteLevel = 0 } = {}) {
    ctx.clearRect(0, 0, width, height);
    if (biteLevel >= 3 || !isReady(SPRITES.donut)) return;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    const scale = biteLevel === 0 ? 0.94 : biteLevel === 1 ? 0.74 : 0.52;
    const img = SPRITES.donut;
    const aspect = img.naturalWidth / img.naturalHeight;
    let dw = Math.min(width, height) * scale;
    let dh = dw / aspect;
    if (dh > height * scale) {
        dh = height * scale;
        dw = dh * aspect;
    }
    ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
    ctx.restore();
}

export function drawCrewContainer(ctx, width, height, { openAmount = 0.45 } = {}) {
    ctx.clearRect(0, 0, width, height);
    if (!isReady(SPRITES.tray)) return;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    const img = SPRITES.tray;
    const aspect = img.naturalWidth / img.naturalHeight;
    let dw = width;
    let dh = dw / aspect;
    if (dh > height) {
        dh = height;
        dw = dh * aspect;
    }
    const lift = openAmount > 0.52 ? -3 : 0;
    ctx.drawImage(img, (width - dw) / 2, height - dh + lift, dw, dh);
    ctx.restore();
}

export function drawCrewCompanion(ctx, width, height, {
    fsmState = "idle",
    stateElapsed = 9999,
    isSprinting = false,
    pose = "stand",
    face = "idle",
    facing = 1,
    walkPhase = 0,
    isWalking = false,
    isScratching = false,
    isEating = false,
    eatProgress = 0,
    breathPhase = 0
} = {}) {
    ctx.clearRect(0, 0, width, height);
    const img = pickCrewSprite({ isEating, eatProgress, face, stateElapsed, isWalking, walkPhase, pose });
    if (!img) return;

    ctx.save();
    ctx.imageSmoothingEnabled = true;

    const aspect = img.naturalWidth / img.naturalHeight;
    const maxW = width * 0.94;
    const maxH = height * 0.92;
    // Normalizamos cada frame a la misma altura visual (walk-*.png mide ~572px vs idle.png 738px)
    const targetH = pose === "lie" ? maxH * 0.68 : maxH;
    let dh = targetH;
    let dw = dh * aspect;
    if (dw > maxW) {
        dw = maxW;
        dh = dw / aspect;
    }

    let bobY = 0;
    let tilt = 0;
    let scaleX = 1;
    let scaleY = 1;

    if (isEating) {
        const cycle = (eatProgress * 3) % 1;
        bobY = eatProgress > 0.88 ? -6 : (cycle < 0.45 ? 2 : -2);
        scaleX = cycle < 0.45 ? 1.03 : 0.98;
        scaleY = cycle < 0.45 ? 0.97 : 1.03;
    } else if (face === "happy") {
        const hop = Math.sin((stateElapsed / 240) * Math.PI);
        bobY = stateElapsed < 900 ? -Math.abs(hop) * 10 : 0;
    } else if (isWalking) {
        const s = Math.sin(walkPhase * 2);
        bobY = -Math.abs(s) * (isSprinting ? 5 : 2.5);
    } else if (isScratching || fsmState === "shake") {
        tilt = Math.sin(stateElapsed * 0.05) * 0.035;
    } else if (pose === "lie") {
        const b = Math.sin(breathPhase * 0.65);
        scaleY = 0.96 + b * 0.02;
        scaleX = 1.02 - b * 0.015;
        bobY = 2;
    } else {
        const b = Math.sin(breathPhase);
        scaleY = 1 + b * 0.02;
        scaleX = 1 - b * 0.01;
    }

    const cx = width / 2;
    const bottomY = height - 2 + bobY;
    ctx.translate(cx, bottomY);
    if (facing < 0) ctx.scale(-1, 1);
    ctx.rotate(tilt);
    ctx.scale(scaleX, scaleY);

    if (isSprinting && isWalking) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.drawImage(img, -dw / 2 - 14, -dh, dw, dh);
        ctx.restore();
    }

    ctx.drawImage(img, -dw / 2, -dh, dw, dh);
    ctx.restore();

    if (pose === "lie" && face === "sleep") {
        const Z_GRID = ["OOOO", "..O.", ".O..", "OOOO"];
        const baseX = Math.round(cx + (facing < 0 ? -dw * 0.32 : dw * 0.2));
        const baseY = Math.round(bottomY - dh * 0.8);
        ctx.save();
        // 3 "z" escalonadas que suben y se acumulan al dormir
        for (let i = 0; i < 3; i++) {
            const zp = (breathPhase * 0.28 + i / 3) % 1;
            const zPx = i === 2 ? 4 : i === 1 ? 3 : 2;
            ctx.globalAlpha = Math.max(0, Math.min(1, zp < 0.15 ? zp / 0.15 : (1 - zp) / 0.35));
            ctx.fillStyle = "#ffffff";
            const zx = Math.round(baseX + zp * 14 + i * 3);
            const zy = Math.max(4, Math.round(baseY - zp * 28));
            for (let r = 0; r < Z_GRID.length; r++) {
                for (let c = 0; c < Z_GRID[r].length; c++) {
                    if (Z_GRID[r][c] === "O") {
                        ctx.fillRect(zx + c * zPx, zy + r * zPx, zPx, zPx);
                    }
                }
            }
        }
        ctx.restore();
    }
}
