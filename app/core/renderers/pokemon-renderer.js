// Renderizador de Pikachu con sprites PNG por frame (assets/worlds/pokemon/*.png),
// canasta de bayas (basket.png) y Baya Aranja (berry-blue.png).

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
    basket: loadSprite("assets/worlds/pokemon/basket.png"),
    berry: loadSprite("assets/worlds/pokemon/berry-blue.png"),
    idle: loadSprite("assets/worlds/pokemon/idle.png"),
    idleBlink: loadSprite("assets/worlds/pokemon/idle-blink.png"),
    walk: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => loadSprite(`assets/worlds/pokemon/walk-${n}.png`)),
    happy: loadSprite("assets/worlds/pokemon/happy.png"),
    eat: loadSprite("assets/worlds/pokemon/eat.png"),
    sleep: loadSprite("assets/worlds/pokemon/sleep.png")
};

function pickCompanionSprite({
    isEating,
    face,
    isWalking,
    walkPhase,
    pose,
    isBlinking
}) {
    if (isEating && isReady(SPRITES.eat)) return SPRITES.eat;
    if (face === "happy" && isReady(SPRITES.happy)) return SPRITES.happy;
    if (pose === "lie" && isReady(SPRITES.sleep)) return SPRITES.sleep;
    if (isWalking) {
        const readyWalk = SPRITES.walk.filter(isReady);
        if (readyWalk.length > 0) {
            const idx = Math.floor((walkPhase / (Math.PI * 3.2)) * readyWalk.length) % readyWalk.length;
            return readyWalk[((idx % readyWalk.length) + readyWalk.length) % readyWalk.length];
        }
    }
    if (isBlinking && isReady(SPRITES.idleBlink)) return SPRITES.idleBlink;
    return isReady(SPRITES.idle) ? SPRITES.idle : null;
}

export function drawPokemonTreat(ctx, width, height, {
    biteLevel = 0
} = {}) {
    ctx.clearRect(0, 0, width, height);
    if (biteLevel >= 3 || !isReady(SPRITES.berry)) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const scale = biteLevel === 0 ? 0.95 : biteLevel === 1 ? 0.74 : 0.52;
    const img = SPRITES.berry;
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

export function drawPokemonContainer(ctx, width, height, { openAmount = 0.45 } = {}) {
    ctx.clearRect(0, 0, width, height);
    if (!isReady(SPRITES.basket)) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const img = SPRITES.basket;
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

export function drawPokemonCompanion(ctx, width, height, {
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
    isBlinking = false,
    breathPhase = 0
} = {}) {
    ctx.clearRect(0, 0, width, height);
    const img = pickCompanionSprite({ isEating, face, isWalking, walkPhase, pose, isBlinking });
    if (!img) return;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const aspect = img.naturalWidth / img.naturalHeight;
    const maxW = width * 0.96;
    const maxH = height * 0.94;
    // Escala consistente respecto a idle.png para que sleep.png no se vea gigante
    const refImg = isReady(SPRITES.idle) ? SPRITES.idle : img;
    let baseScale = maxH / refImg.naturalHeight;
    if (refImg.naturalWidth * baseScale > maxW) {
        baseScale = maxW / refImg.naturalWidth;
    }
    const poseScale = pose === "lie" ? 0.86 : 1;
    let dw = img.naturalWidth * baseScale * poseScale;
    let dh = img.naturalHeight * baseScale * poseScale;
    if (dw > maxW) {
        dw = maxW;
        dh = dw / aspect;
    }
    if (dh > maxH) {
        dh = maxH;
        dw = dh * aspect;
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
        scaleY = stateElapsed < 900 ? 1 + Math.abs(hop) * 0.05 : 1 + Math.sin(breathPhase) * 0.025;
        scaleX = 2 - scaleY;
    } else if (isWalking) {
        // El ciclo de 8 frames ya anima patas, brazos y cola: solo un leve rebote vertical
        const s = Math.sin(walkPhase * 2);
        bobY = -Math.abs(s) * (isSprinting ? 5 : 2.5);
    } else if (isScratching || fsmState === "shake") {
        tilt = Math.sin(stateElapsed * 0.05) * 0.035;
        scaleX = 1 + Math.sin(stateElapsed * 0.08) * 0.025;
        scaleY = 1 - Math.sin(stateElapsed * 0.08) * 0.02;
    } else if (pose === "lie") {
        const b = Math.sin(breathPhase * 0.65);
        scaleY = 0.96 + b * 0.025;
        scaleX = 1.02 - b * 0.015;
        bobY = 2;
    } else {
        const b = Math.sin(breathPhase);
        scaleY = 1 + b * 0.025;
        scaleX = 1 - b * 0.012;
    }

    const cx = width / 2;
    const bottomY = height - 2 + bobY;
    ctx.translate(cx, bottomY);
    if (facing < 0) ctx.scale(-1, 1);
    ctx.rotate(tilt);
    ctx.scale(scaleX, scaleY);

    if (isSprinting && isWalking) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.drawImage(img, -dw / 2 - 14, -dh, dw, dh);
        ctx.restore();
    }

    ctx.drawImage(img, -dw / 2, -dh, dw, dh);
    ctx.restore();

    // "z" pixel art flotando al dormir
    if (pose === "lie" && face === "sleep") {
        const Z_GRID = ["OOOO", "..O.", ".O..", "OOOO"];
        const zp = (breathPhase * 0.35) % 1;
        const zPx = 3;
        const baseX = Math.round(cx + (facing < 0 ? -dw * 0.3 : dw * 0.22));
        const baseY = Math.round(bottomY - dh * 0.78);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = "#ffffff";
        for (let r = 0; r < Z_GRID.length; r++) {
            for (let c = 0; c < Z_GRID[r].length; c++) {
                if (Z_GRID[r][c] === "O") {
                    ctx.fillRect(
                        Math.round(baseX + c * zPx + zp * 6),
                        Math.max(4, Math.round(baseY + r * zPx - zp * 14)),
                        zPx,
                        zPx
                    );
                }
            }
        }
        ctx.restore();
    }
}
