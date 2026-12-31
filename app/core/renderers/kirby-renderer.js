// Renderizador fiel estilo Kirby (HAL Laboratory / Dream Land) para el mundo "Nube":
// Coreografía completa cuadro a cuadro para TODAS las animaciones:
// - Idle vivo con squash-and-stretch suave y Sit con suelas de zapatos al frente
// - Walk saltarín con pisadas elásticas y nubecitas de polvo
// - Fetch (Sprint) surfeando la Estrella Remolque (Warp Star) con estela de estrellas y viento
// - Eat (4 fases): Anticipación -> Vórtice de aspirado con remolino -> Cachetes gigantes rebotando -> Trago y explosión de estrellas
// - Happy (5 tiempos): Baile de Victoria auténtico (salto con giro, pataditas rítmicas, pirueta doble, salto final y pose "Poyo!" con notas musicales)
// - Scratch: Flotado inflado aleteando bracitos + disparo de burbuja de aire (Air Puff)
// - Shake: Giro estelar 360° con anillo de chispas
// - Pant: Saludo alegre saltando con notas musicales
// - Sleep: Gorrito azul estrellado de Sueño + burbuja de sueño que se infla y encoge + Zzz

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t) {
    const u = clamp(t, 0, 1);
    return 1 - Math.pow(1 - u, 3);
}

function drawGoldenStar(ctx, x, y, outerR, rot = 0, fill = "#ffe45e", stroke = "#b86b14") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const starPath = new Path2D();
    const innerR = outerR * 0.48;
    for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? outerR : innerR;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) starPath.moveTo(px, py);
        else starPath.lineTo(px, py);
    }
    starPath.closePath();
    watercolorFill(ctx, starPath, "#f8d978", "rgba(214, 150, 60, 0.5)", "rgba(255, 250, 225, 0.7)", [-outerR, -outerR, outerR * 2, outerR * 2]);
    sketchOutline(ctx, starPath, "#a0703e", Math.max(1.0, outerR * 0.09));
    ctx.restore();
}

function drawMusicNote(ctx, x, y, scale = 1, color = "#e88aa6") {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.strokeStyle = "rgba(255, 248, 236, 0.85)";
    ctx.lineWidth = 1.6;
    // Cabeza ovalada
    ctx.beginPath();
    ctx.ellipse(-3, 5, 4.4, 3.2, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
    // Plica y corchete
    ctx.strokeStyle = "rgba(255, 248, 236, 0.85)";
    ctx.lineWidth = 3.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0.8, 4); ctx.lineTo(0.8, -8); ctx.quadraticCurveTo(7, -6, 6, -1);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
}

function drawHeart(ctx, x, y, size, color = "#e88aa6") {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.45);
    ctx.bezierCurveTo(-size, -size * 0.2, -size * 0.55, -size, 0, -size * 0.35);
    ctx.bezierCurveTo(size * 0.55, -size, size, -size * 0.2, 0, size * 0.45);
    ctx.closePath();
    const heartPath = new Path2D();
    heartPath.moveTo(0, size * 0.45);
    heartPath.bezierCurveTo(-size, -size * 0.2, -size * 0.55, -size, 0, -size * 0.35);
    heartPath.bezierCurveTo(size * 0.55, -size, size, -size * 0.2, 0, size * 0.45);
    watercolorFill(ctx, heartPath, color, "rgba(190, 70, 100, 0.45)", "rgba(255, 240, 240, 0.6)", [-size, -size, size * 2, size * 1.5]);
    sketchOutline(ctx, heartPath, "#8a4a5a", 1.1);
    ctx.restore();
}

// =========================================================================
// 1. PASTEL DE FRESA (sin clearRect interno para reutilizarlo en cesta y aspirado)
// =========================================================================
function paintShortcake(ctx, biteLevel = 0) {
    if (biteLevel >= 3) return;
    const shrink = biteLevel === 0 ? 1 : biteLevel === 1 ? 0.78 : 0.54;

    ctx.save();
    ctx.scale(shrink, shrink);

    ctx.fillStyle = "#fff7fa";
    ctx.strokeStyle = "#8a6458";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 12, 18.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const sponge = "#f6dca6";
    ctx.fillStyle = sponge;
    ctx.strokeStyle = "#8a6458";
    ctx.lineWidth = 1.7;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-15, 10.5);
    ctx.lineTo(15.5, 10.5);
    ctx.lineTo(15.5, -4.5);
    ctx.lineTo(-15, -1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-14, 0.5, 28.5, 3.6);
    ctx.fillStyle = "#e8798e";
    ctx.fillRect(-14, 4.0, 28.5, 2.8);

    ctx.fillStyle = "#fffafd";
    ctx.beginPath();
    ctx.moveTo(-16, -2);
    ctx.quadraticCurveTo(0, -10.5, 16.5, -5.5);
    ctx.lineTo(16.5, -1.2);
    ctx.quadraticCurveTo(10, 2.2, 5, -1.8);
    ctx.quadraticCurveTo(-1, 2.5, -7, -1.2);
    ctx.quadraticCurveTo(-12, 2, -16, -1.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(2, -7.5, 8.5, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const berryGrad = "#e2606f";
    ctx.fillStyle = berryGrad;
    ctx.beginPath();
    ctx.moveTo(2, -17.5);
    ctx.bezierCurveTo(9, -16.5, 9, -8, 2, -6.5);
    ctx.bezierCurveTo(-5, -8, -5, -16.5, 2, -17.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#8cc47a";
    ctx.strokeStyle = "#8a6458";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-1.5, -17, 4.2, 1.9, -0.35, 0, Math.PI * 2);
    ctx.ellipse(5.5, -17, 4.2, 1.9, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 232, 238, 0.9)";
    ctx.beginPath();
    ctx.ellipse(-0.5, -13.5, 1.6, 2.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe89e";
    ctx.fillRect(3.2, -12, 1.2, 1.2);
    ctx.fillRect(1.5, -9.8, 1.2, 1.2);
    ctx.fillRect(4.8, -10, 1.2, 1.2);

    ctx.restore();
}

export function drawKirbyTreat(ctx, width, height, {
    rotZ = 0,
    biteLevel = 0
} = {}) {
    ctx.clearRect(0, 0, width, height);
    if (biteLevel >= 3) return;
    const scale = Math.min(width, height) / 48;
    ctx.save();
    ctx.translate(width * 0.5, height * 0.54);
    ctx.rotate(rotZ * 0.5);
    ctx.scale(scale, scale);
    paintShortcake(ctx, biteLevel);
    ctx.restore();
}

// =========================================================================
// 2. CESTA DE PICNIC DE DREAM LAND
// =========================================================================
export function drawKirbyContainer(ctx, width, height, { openAmount = 0.45 } = {}) {
    ctx.clearRect(0, 0, width, height);
    const s = Math.min(width, height) / 92;
    const lift = clamp(openAmount, 0, 1);

    ctx.save();
    ctx.translate(width * 0.5, height * 0.58);
    ctx.scale(s, s);

    ctx.strokeStyle = "#8a6458";
    ctx.lineWidth = 7.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, -8, 24, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
    ctx.strokeStyle = "#e8c48a";
    ctx.lineWidth = 4.2;
    ctx.stroke();

    ctx.fillStyle = "#8a6458";
    ctx.beginPath();
    ctx.ellipse(0, -6, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tomate Maxim a la derecha
    ctx.save();
    ctx.translate(10, -10 - lift * 6);
    ctx.fillStyle = "#de6a6a";
    ctx.strokeStyle = "#8a6458";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 9.5, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#8cc47a";
    ctx.beginPath();
    ctx.ellipse(0, -9.5, 5.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f6dc8a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, 4); ctx.lineTo(-3, -2); ctx.lineTo(0, 2); ctx.lineTo(3, -2); ctx.lineTo(4, 4);
    ctx.stroke();
    ctx.restore();

    // Pastel de fresa a la izquierda
    ctx.save();
    ctx.translate(-9, -11 - lift * 7.5);
    ctx.rotate(-0.08);
    ctx.scale(0.84, 0.84);
    paintShortcake(ctx, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(-26, -7);
    ctx.rotate(-0.22 - lift * 0.42);
    ctx.fillStyle = "#e6b86e";
    ctx.strokeStyle = "#8a6458";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(0, -6, 26, 6, 3);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    const bodyPath = new Path2D();
    bodyPath.moveTo(-29, -5);
    bodyPath.lineTo(29, -5);
    bodyPath.lineTo(23, 24);
    bodyPath.quadraticCurveTo(0, 30, -23, 24);
    bodyPath.closePath();

    const wicker = "#e2bb7c";
    ctx.fillStyle = wicker;
    ctx.fill(bodyPath);

    ctx.save();
    ctx.clip(bodyPath);
    ctx.strokeStyle = "rgba(116, 66, 20, 0.45)";
    ctx.lineWidth = 1.6;
    for (let y = 3; y <= 25; y += 7) {
        ctx.beginPath(); ctx.moveTo(-30, y); ctx.lineTo(30, y); ctx.stroke();
    }
    for (let x = -22; x <= 22; x += 9) {
        ctx.beginPath(); ctx.moveTo(x, -6); ctx.lineTo(x * 0.85, 30); ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = "#8a6458";
    ctx.lineWidth = 2.1;
    ctx.stroke(bodyPath);

    const clothPath = new Path2D();
    clothPath.moveTo(-31, -8);
    clothPath.lineTo(31, -8);
    clothPath.lineTo(30, 3);
    clothPath.quadraticCurveTo(20, 8, 10, 3);
    clothPath.quadraticCurveTo(0, 8, -10, 3);
    clothPath.quadraticCurveTo(-20, 8, -30, 3);
    clothPath.closePath();

    ctx.fillStyle = "#fff7fa";
    ctx.fill(clothPath);
    ctx.save();
    ctx.clip(clothPath);
    ctx.fillStyle = "#ee98ae";
    for (let gx = -32; gx < 32; gx += 12) {
        ctx.fillRect(gx, -9, 6, 18);
    }
    ctx.fillStyle = "rgba(255, 92, 138, 0.48)";
    ctx.fillRect(-32, -3, 64, 5);
    ctx.restore();
    ctx.strokeStyle = "#8a6458";
    ctx.lineWidth = 1.8;
    ctx.stroke(clothPath);

    ctx.restore();
}

// =========================================================================
// 3. KIRBY — COREOGRAFÍA COMPLETA DE TODAS LAS ANIMACIONES
// =========================================================================

// =========================================================================
// ESTILO "LIBRO ILUSTRADO" (acuarela + lápiz de color) para que la figura
// combine con el fondo pintado a mano del mundo Nube. Solo cambia el tipo de
// trazo y relleno; las formas y animaciones quedan intactas.
// =========================================================================
const INK = "#7d5560";

function sketchOutline(ctx, path, color = INK, width = 2.0) {
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    // Halo suave de lápiz (trazo ancho y translúcido)
    ctx.strokeStyle = color;
    ctx.globalAlpha *= 0.22;
    ctx.lineWidth = width * 2.1;
    ctx.stroke(path);
    ctx.restore();
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.globalAlpha *= 0.9;
    ctx.stroke(path);
    // Segundo trazo ligeramente desplazado: textura de mano alzada
    ctx.translate(0.45, 0.35);
    ctx.globalAlpha *= 0.35;
    ctx.lineWidth = width * 0.6;
    ctx.stroke(path);
    ctx.restore();
}

function watercolorFill(ctx, path, base, shade, light, box) {
    const [x, y, w, h] = box;
    ctx.save();
    ctx.fillStyle = base;
    ctx.fill(path);
    ctx.clip(path);
    // Lavado de sombra abajo-derecha
    const sh = ctx.createRadialGradient(x + w * 0.78, y + h * 0.85, 0, x + w * 0.78, y + h * 0.85, Math.max(w, h) * 0.75);
    sh.addColorStop(0, shade);
    sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh;
    ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
    // Lavado de luz cálida arriba-izquierda (sin brillo plástico)
    const lt = ctx.createRadialGradient(x + w * 0.3, y + h * 0.25, 0, x + w * 0.3, y + h * 0.25, Math.max(w, h) * 0.5);
    lt.addColorStop(0, light);
    lt.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = lt;
    ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
    // Grano de papel determinista
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const n = Math.round((w * h) / 26);
    for (let i = 0; i < n; i++) {
        ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.16)" : "rgba(120,60,80,0.07)";
        ctx.fillRect(x + rnd() * w, y + rnd() * h, 0.9, 0.9);
    }
    // Borde de pigmento acumulado (típico de acuarela)
    ctx.strokeStyle = shade;
    ctx.lineWidth = 3.2;
    ctx.globalAlpha = 0.45;
    ctx.stroke(path);
    ctx.restore();
}

function softBlush(ctx, x, y, rx, ry) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * 1.25);
    g.addColorStop(0, "rgba(240, 110, 140, 0.55)");
    g.addColorStop(1, "rgba(240, 110, 140, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawKirbyEye(ctx, ex, ey, mode, lookX, lookY) {
    if (mode === "sleep" || mode === "blink") {
        ctx.strokeStyle = "#4a2f3a";
        ctx.lineWidth = 3.0;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(ex - 5, ey + 1);
        ctx.quadraticCurveTo(ex, ey + 5.2, ex + 5, ey + 1);
        ctx.stroke();
        return;
    }

    if (mode === "happy") {
        ctx.strokeStyle = "#4a2f3a";
        ctx.lineWidth = 3.3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(ex - 5.2, ey + 3);
        ctx.quadraticCurveTo(ex, ey - 6.5, ex + 5.2, ey + 3);
        ctx.stroke();
        return;
    }

    if (mode === "excited") {
        // Ojos determinados/emocionados > < al surfear la Warp Star o tragar!
        ctx.strokeStyle = "#4a2f3a";
        ctx.lineWidth = 3.1;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const dir = ex < 5 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(ex - dir * 4.5, ey - 4);
        ctx.lineTo(ex + dir * 4.0, ey);
        ctx.lineTo(ex - dir * 4.5, ey + 4);
        ctx.stroke();
        return;
    }

    const lx = clamp(lookX, -2.0, 2.0);
    const ly = clamp(lookY, -1.6, 1.6);

    ctx.save();
    ctx.translate(ex + lx, ey + ly);

    const eyePath = new Path2D();
    eyePath.ellipse(0, 0, 4.7, 9.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#3b2a45";
    ctx.fill(eyePath);

    ctx.save();
    ctx.clip(eyePath);
    // Iris pintado: lavado azul suave en la parte baja
    const iris = ctx.createRadialGradient(0, 5.5, 0.5, 0, 5, 6);
    iris.addColorStop(0, "rgba(120, 170, 225, 0.95)");
    iris.addColorStop(1, "rgba(120, 170, 225, 0)");
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.ellipse(0, 4.8, 4.4, 5.0, 0, 0, Math.PI * 2);
    ctx.fill();
    // Brillo mate tipo gouache
    ctx.fillStyle = "rgba(255, 250, 240, 0.95)";
    ctx.beginPath();
    ctx.ellipse(-0.4, -4.0, 2.0, 3.1, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    sketchOutline(ctx, eyePath, "#3b2a45", 0.9);
    ctx.restore();
}

function drawKirbySleepCap(ctx, breath) {
    ctx.save();
    ctx.translate(-3, -22 + breath);
    ctx.rotate(-0.22 + Math.sin(breath * 0.6) * 0.04);

    const capGrad = "#7d9fd8";
    ctx.fillStyle = capGrad;
    ctx.strokeStyle = "#8a6458";
    ctx.lineWidth = 1.9;
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(-21, 5);
    ctx.bezierCurveTo(-18, -16, 4, -25, 24, -14);
    ctx.bezierCurveTo(32, -10, 35, -3, 30, 3);
    ctx.bezierCurveTo(22, -4, 10, -2, 17, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawGoldenStar(ctx, -4, -9, 4.2, 0.2, "#ffe875", "#b57214");
    drawGoldenStar(ctx, 11, -11, 3.4, -0.3, "#ffe875", "#b57214");

    ctx.fillStyle = "#fff9fd";
    ctx.strokeStyle = "#8a6458";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-2, 6, 22, 6.2, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f6dc8a";
    ctx.strokeStyle = "#8a6458";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(32, 3, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

export function drawKirbyCompanion(ctx, width, height, {
    fsmState = "idle",
    stateElapsed = 9999,
    isSprinting = false,
    pose = "stand",
    face = "idle",
    facing = 1,
    walkPhase = 0,
    isWalking = false,
    headYaw = 0,
    headPitch = 0,
    headRoll = 0,
    shakeRoll = 0,
    isScratching = false,
    isPanting = false,
    pantPhase = 0,
    isEating = false,
    eatProgress = 0,
    biteLevel = 0,
    isBlinking = false,
    breathPhase = 0
} = {}) {
    ctx.clearRect(0, 0, width, height);

    const scale = Math.min(width / 184, height / 160);
    const isLie = pose === "lie";
    const isSit = pose === "sit";
    const breath = Math.sin(breathPhase) * 1.5;

    // --- Variables unificadas de transformación orgánica ---
    let offsetX = 0;
    let offsetY = isLie ? 19 : isSit ? 9 : 6;
    let tilt = headRoll * 0.16;
    let spinScaleX = 1;
    let sx = 1 + Math.sin(breathPhase) * 0.025;
    let sy = 1 - Math.sin(breathPhase) * 0.025;
    let armLAngle = -0.18 + Math.sin(breathPhase * 0.9) * 0.08;
    let armRAngle = 0.18 - Math.sin(breathPhase * 0.9) * 0.08;
    let armLY = 2;
    let armRY = 1;
    let shoeLAngle = isSit ? -0.38 : 0;
    let shoeRAngle = isSit ? 0.38 : 0;
    let shoeLX = -14;
    let shoeRX = 14;
    let shoeLY = isLie ? 22 : 25;
    let shoeRY = isLie ? 22 : 25;
    let eyeOverride = null;

    // === 1. ALIMENTACIÓN 4 FASES (Anticipación -> Vórtice Aspirado -> Cachetes Gigantes -> Trago + Estrellas) ===
    const eatAnticipate = isEating && eatProgress < 0.12;
    const isInhaling = isEating && eatProgress >= 0.12 && eatProgress < 0.52;
    const isFullCheeks = isEating && eatProgress >= 0.52 && eatProgress < 0.78;
    const isSwallowGulp = isEating && eatProgress >= 0.78 && eatProgress < 0.87;
    const isSwallowPop = isEating && eatProgress >= 0.87;

    if (eatAnticipate) {
        const t = eatProgress / 0.12;
        sx = 1 + t * 0.12;
        sy = 1 - t * 0.12;
        offsetY += t * 4;
        tilt = -t * 0.12;
        armLAngle = 0.45 * t;
        armRAngle = -0.45 * t;
    } else if (isInhaling) {
        const t = (eatProgress - 0.12) / 0.40;
        const vib = Math.sin(eatProgress * 55) * 1.4;
        offsetX = -4 + vib * 0.6;
        tilt = -0.14 + vib * 0.02;
        sx = 0.95 + Math.sin(t * Math.PI) * 0.06;
        sy = 1.07;
        armLAngle = 0.65 + Math.sin(eatProgress * 40) * 0.25;
        armRAngle = -0.75 - Math.sin(eatProgress * 40) * 0.25;
        armLY = -2;
        armRY = -2;
        shoeLX = -17;
        shoeRX = 16;
        shoeLAngle = 0.18;
        shoeRAngle = -0.22;
    } else if (isFullCheeks) {
        const t = (eatProgress - 0.52) / 0.26;
        const jiggle = Math.sin(t * Math.PI * 5) * Math.exp(-t * 2.2) * 0.14;
        sx = 1.24 + jiggle;
        sy = 1.16 - jiggle * 0.8;
        offsetY -= Math.abs(Math.sin(t * Math.PI * 3)) * 7;
        tilt = Math.sin(t * Math.PI * 4) * 0.09;
        armLAngle = -0.35 + Math.sin(t * 20) * 0.25;
        armRAngle = 0.35 - Math.sin(t * 20) * 0.25;
        shoeLAngle = Math.sin(t * 22) * 0.22;
        shoeRAngle = -Math.sin(t * 22) * 0.22;
    } else if (isSwallowGulp) {
        const t = (eatProgress - 0.78) / 0.09;
        const g = Math.sin(t * Math.PI);
        sx = 1 + g * 0.22;
        sy = 1 - g * 0.20;
        offsetY += g * 6;
        eyeOverride = "excited";
    } else if (isSwallowPop) {
        const t = (eatProgress - 0.87) / 0.13;
        offsetY -= Math.sin(t * Math.PI) * 18;
        sx = 0.94 + Math.sin(t * Math.PI) * 0.08;
        sy = 1.08 - Math.sin(t * Math.PI) * 0.06;
        armLAngle = -1.15;
        armRAngle = 1.15;
        armLY = -7;
        armRY = -7;
        eyeOverride = "happy";
    }

    // === 2. BAILE DE VICTORIA AUTÉNTICO DE KIRBY (happy: 5 tiempos) ===
    let showDanceFX = false;
    if (face === "happy" && !isEating && stateElapsed < 2550) {
        showDanceFX = true;
        if (stateElapsed < 360) {
            // Tiempo 1: Salto alto con giro 360°
            const t = stateElapsed / 360;
            const hop = Math.sin(t * Math.PI);
            offsetY -= hop * 28;
            spinScaleX = Math.cos(t * Math.PI * 2);
            if (Math.abs(spinScaleX) < 0.16) spinScaleX = 0.16 * (spinScaleX >= 0 ? 1 : -1);
            sx = 0.94 + (1 - hop) * 0.14;
            sy = 1.08 - (1 - hop) * 0.12;
            armLAngle = -1.0;
            armRAngle = 1.0;
        } else if (stateElapsed < 1040) {
            // Tiempo 2: Pataditas laterales alternas al ritmo (Kirby Dance shuffle!)
            const beat = (stateElapsed - 360) / 170;
            const side = Math.sin(beat * Math.PI);
            const hop = Math.abs(Math.sin(beat * Math.PI));
            offsetX = side * 9;
            offsetY -= hop * 11;
            tilt = side * 0.22;
            sx = 1.05 - hop * 0.08;
            sy = 0.96 + hop * 0.10;
            armLAngle = -0.75 + side * 0.8;
            armRAngle = 0.75 + side * 0.8;
            armLY = -4 - side * 5;
            armRY = -4 + side * 5;
            shoeLAngle = side * 0.55;
            shoeRAngle = -side * 0.55;
            shoeLY = 24 - Math.max(0, side) * 6;
            shoeRY = 24 - Math.max(0, -side) * 6;
        } else if (stateElapsed < 1520) {
            // Tiempo 3: Pirueta alegre doble (720°!)
            const t = (stateElapsed - 1040) / 480;
            offsetY -= Math.sin(t * Math.PI) * 16;
            spinScaleX = Math.cos(t * Math.PI * 4);
            if (Math.abs(spinScaleX) < 0.16) spinScaleX = 0.16 * (spinScaleX >= 0 ? 1 : -1);
            armLAngle = -0.25;
            armRAngle = 0.25;
            shoeLAngle = -0.3;
            shoeRAngle = 0.3;
        } else if (stateElapsed < 1820) {
            // Tiempo 4: Gran salto celebratorio final
            const t = (stateElapsed - 1520) / 300;
            const hop = Math.sin(t * Math.PI);
            offsetY -= hop * 24;
            sx = 0.92 + (1 - hop) * 0.15;
            sy = 1.12 - (1 - hop) * 0.14;
            armLAngle = -1.25;
            armRAngle = 1.25;
            armLY = -8;
            armRY = -8;
        } else {
            // Tiempo 5: Pose final icónica "Poyo!" apoyado en un zapatito con el otro levantado!
            const t = easeOutCubic((stateElapsed - 1820) / 200);
            tilt = -0.10 * t;
            armLAngle = -1.18 * t;
            armRAngle = 1.18 * t;
            armLY = -7 * t;
            armRY = -7 * t;
            shoeLX = -10;
            shoeRX = 18;
            shoeRY = 19;
            shoeRAngle = -0.58 * t;
            shoeLAngle = 0.08 * t;
        }
    }

    // === 3. FLOTADO INFLADO + DISPARO DE AIRE (scratch quirk) ===
    let showAirBullet = false;
    let isPuffFloating = false;
    if (isScratching && stateElapsed < 1480) {
        if (stateElapsed < 200) {
            const t = stateElapsed / 200;
            sx = 1 + t * 0.22;
            sy = 1 + t * 0.18;
        } else if (stateElapsed < 1040) {
            isPuffFloating = true;
            const t = (stateElapsed - 200) / 840;
            const flap = Math.sin(t * Math.PI * 12);
            offsetY -= 26 + Math.sin(t * Math.PI * 2) * 7;
            sx = 1.22 + flap * 0.04;
            sy = 1.18 - flap * 0.04;
            armLAngle = flap * 0.85;
            armRAngle = -flap * 0.85;
            shoeLAngle = 0.25 + flap * 0.15;
            shoeRAngle = -0.25 - flap * 0.15;
            shoeLY = 27;
            shoeRY = 27;
        } else {
            showAirBullet = true;
            const t = (stateElapsed - 1040) / 440;
            offsetX = -Math.sin(t * Math.PI) * 8;
            offsetY -= (1 - t) * 16;
            sx = 1 + Math.sin(t * Math.PI) * 0.12;
            sy = 1 - Math.sin(t * Math.PI) * 0.10;
        }
    }

    // === 4. GIRO ESTELAR 360° (shake quirk) ===
    let showStarSpin = false;
    if (fsmState === "shake" && stateElapsed < 1200) {
        showStarSpin = true;
        const t = stateElapsed / 1200;
        offsetY -= Math.sin(t * Math.PI) * 16;
        spinScaleX = Math.cos(t * Math.PI * 4);
        if (Math.abs(spinScaleX) < 0.16) spinScaleX = 0.16 * (spinScaleX >= 0 ? 1 : -1);
        armLAngle = -0.6;
        armRAngle = 0.6;
    }

    // === 5. SALUDO ALEGRE CON NOTAS MUSICALES (pant quirk — en Kirby no jadea!) ===
    let showWaveNotes = false;
    if (isPanting && !isEating) {
        showWaveNotes = true;
        const w = Math.sin(pantPhase * 1.4);
        offsetY -= Math.abs(w) * 9;
        tilt = w * 0.12;
        armRAngle = 1.1 + w * 0.45;
        armRY = -8;
        eyeOverride = "happy";
    }

    // === 6. CAMINATA SALTADITA (walk) Y WARP STAR SURFING (fetch / sprint) ===
    const onWarpStar = isWalking && isSprinting && !isLie;
    if (onWarpStar) {
        offsetY -= 15 + Math.sin(walkPhase * 1.5) * 4;
        tilt = 0.18 + Math.sin(walkPhase) * 0.05;
        armLAngle = -0.85;
        armRAngle = 0.85;
        armLY = -4;
        armRY = -4;
        shoeLX = -11;
        shoeRX = 12;
        shoeLAngle = -0.2;
        shoeRAngle = 0.25;
        eyeOverride = "excited";
    } else if (isWalking && !isLie) {
        const step = Math.sin(walkPhase);
        const hop = Math.abs(step);
        const landSquash = Math.max(0, 1 - hop * 2.5);
        offsetY -= hop * 9;
        tilt = 0.10 + step * 0.07;
        sx = 1 + landSquash * 0.10 - hop * 0.05;
        sy = 1 - landSquash * 0.09 + hop * 0.06;
        shoeLX = -12 + step * 11;
        shoeRX = 12 - step * 11;
        shoeLY = 25 - Math.max(0, step) * 6;
        shoeRY = 25 - Math.max(0, -step) * 6;
        shoeLAngle = step * 0.45;
        shoeRAngle = -step * 0.45;
        armLAngle = -0.2 + step * 0.65;
        armRAngle = 0.2 - step * 0.65;
    }

    if (isLie) {
        sx = 1.14 + Math.sin(breathPhase * 0.8) * 0.03;
        sy = 0.84 - Math.sin(breathPhase * 0.8) * 0.025;
    }

    ctx.save();
    ctx.translate(width * 0.5, height * 0.60);
    ctx.scale(scale * (facing >= 0 ? 1 : -1), scale);

    // --- A. Nubecitas de polvo tras las pisadas al caminar ---
    if (isWalking && !onWarpStar && !isLie) {
        ctx.save();
        for (let i = 0; i < 3; i++) {
            const p = ((walkPhase * 0.42 + i * 0.33) % 1);
            const dx = -18 - p * 26;
            const dy = 34 - p * 9 + Math.sin(i * 2) * 2;
            ctx.fillStyle = `rgba(250, 242, 232, ${((1 - p) * 0.65).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(dx, dy, (1 - p) * 5.2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    // --- B. WARP STAR con estela luminosa y líneas de viento al perseguir pastel ---
    if (onWarpStar) {
        ctx.save();
        // Halo dorado ambiental
        const wGlow = ctx.createRadialGradient(0, offsetY + 28, 6, 0, offsetY + 28, 52);
        wGlow.addColorStop(0, "rgba(250, 230, 170, 0.45)");
        wGlow.addColorStop(1, "rgba(255, 210, 80, 0)");
        ctx.fillStyle = wGlow;
        ctx.beginPath();
        ctx.arc(0, offsetY + 28, 52, 0, Math.PI * 2);
        ctx.fill();

        // Líneas de velocidad doradas-blancas
        ctx.strokeStyle = "rgba(255, 246, 226, 0.6)";
        ctx.lineWidth = 1.9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-26, offsetY + 14); ctx.lineTo(-64, offsetY + 14);
        ctx.moveTo(-22, offsetY + 28); ctx.lineTo(-56, offsetY + 28);
        ctx.stroke();

        // Mini estrellas giratorias en la estela
        for (let s = 1; s <= 4; s++) {
            const p = ((walkPhase * 0.35 + s * 0.25) % 1);
            drawGoldenStar(ctx, -20 - p * 48, offsetY + 20 + Math.sin(s * 2.2 + walkPhase) * 9, (1 - p * 0.6) * 7, walkPhase * 0.8 + s);
        }

        // Gran Estrella Remolque 3D inclinada
        ctx.translate(3, offsetY + 29);
        ctx.rotate(0.08);
        ctx.scale(1.42, 0.56);
        drawGoldenStar(ctx, 0, 0, 35, walkPhase * 0.22);
        ctx.restore();
    }

    // --- C. Pastel en el suelo (anticipación) o siendo aspirado por el vórtice ---
    if ((eatAnticipate || isInhaling) && biteLevel < 3) {
        const pullT = isInhaling ? clamp((eatProgress - 0.12) / 0.40, 0, 1) : 0;
        const easeIn = pullT * pullT;
        const cakeX = 56 * (1 - easeIn) + 16 * easeIn;
        const cakeY = 23 * (1 - easeIn) + 6 * easeIn - Math.sin(pullT * Math.PI) * 10;
        const cakeScale = 0.88 * (1 - easeIn * 0.45);

        if (isInhaling) {
            // Cono de succión translúcido + 5 cintas de viento espirales icónicas!
            ctx.save();
            const cone = ctx.createLinearGradient(14, 6, 70, 6);
            cone.addColorStop(0, "rgba(255, 255, 255, 0.42)");
            cone.addColorStop(1, "rgba(255, 224, 240, 0)");
            ctx.fillStyle = cone;
            ctx.beginPath();
            ctx.moveTo(12, 0);
            ctx.lineTo(74, -18);
            ctx.lineTo(74, 34);
            ctx.lineTo(12, 16);
            ctx.closePath();
            ctx.fill();

            for (let i = -2; i <= 2; i++) {
                const phase = (eatProgress * 7 + i * 0.25) % 1;
                const sx0 = 72 - phase * 42;
                const sy0 = 8 + i * 9 * (1 - phase * 0.7) + Math.sin(eatProgress * 36 + i) * 2.5;
                ctx.strokeStyle = `rgba(255, 255, 255, ${(Math.sin(phase * Math.PI) * 0.92).toFixed(2)})`;
                ctx.lineWidth = 1.9;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.moveTo(sx0, sy0);
                ctx.quadraticCurveTo(sx0 - 12, sy0 * 0.85, Math.max(14, sx0 - 22), 8 + i * 2);
                ctx.stroke();
            }
            ctx.restore();
        }

        ctx.save();
        ctx.translate(cakeX, cakeY);
        ctx.rotate(-pullT * 2.8);
        ctx.scale(cakeScale * (1 + easeIn * 0.25), cakeScale * (1 - easeIn * 0.15));
        paintShortcake(ctx, 0);
        ctx.restore();
    }

    // --- D. Proyectil de burbuja de aire (Air Puff) tras flotar ---
    if (showAirBullet) {
        const pt = clamp((stateElapsed - 1040) / 420, 0, 1);
        ctx.save();
        ctx.globalAlpha = 1 - pt * 0.9;
        const bx = 30 + pt * 44;
        const by = 4 - Math.sin(pt * Math.PI) * 6;
        ctx.fillStyle = "rgba(255, 250, 244, 0.92)";
        ctx.strokeStyle = "#c9a3a8";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(bx, by, 9 + pt * 4, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.arc(bx - 7, by - 4, 5 + pt * 2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();
    }

    // --- E. Estrellas, notas musicales y corazones del Baile / Trago / Giro / Saludo ---
    if (showDanceFX) {
        const t = stateElapsed * 0.005;
        drawGoldenStar(ctx, -38, -22 + Math.sin(t * 2.4) * 6, 7.5, t);
        drawGoldenStar(ctx, 40, -26 + Math.cos(t * 2.4) * 6, 8.5, -t);
        if (stateElapsed > 360 && stateElapsed < 1550) {
            drawMusicNote(ctx, -44, -2 + Math.sin(t * 3) * 5, 0.9, "#e88aa6");
            drawMusicNote(ctx, 44, -6 + Math.cos(t * 3) * 5, 0.9, "#8fb3e0");
        }
        if (stateElapsed >= 1750) {
            drawGoldenStar(ctx, 2, -46 + Math.sin(t * 3) * 3, 11.5, t * 1.1);
            drawHeart(ctx, -30, -36, 6.5, "#ec93ad");
            drawHeart(ctx, 34, -36, 6.5, "#ec93ad");
        }
    }
    if (isSwallowPop) {
        const pt = clamp((eatProgress - 0.87) / 0.13, 0, 1);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 232, 130, ${(1 - pt) * 0.85})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, offsetY, 20 + pt * 36, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 5; i++) {
            const a = -Math.PI * 0.92 + (i / 4) * Math.PI * 0.84;
            const d = 24 + pt * 32;
            ctx.globalAlpha = 1 - pt * 0.85;
            drawGoldenStar(ctx, Math.cos(a) * d, offsetY - 8 + Math.sin(a) * d, 8 * (1 - pt * 0.25), pt * 4 + i);
        }
        ctx.restore();
    }
    if (showStarSpin) {
        const t = stateElapsed * 0.008;
        for (let i = 0; i < 4; i++) {
            const a = t + (i * Math.PI) / 2;
            drawGoldenStar(ctx, Math.cos(a) * 38, offsetY + Math.sin(a) * 14, 6.2, a);
        }
    }
    if (showWaveNotes) {
        drawMusicNote(ctx, 36, offsetY - 26 + Math.sin(pantPhase * 1.6) * 5, 0.95, "#e88aa6");
        drawMusicNote(ctx, 48, offsetY - 14 + Math.cos(pantPhase * 1.6) * 5, 0.78, "#f2cf72");
    }

    // --- F. CUERPO PRINCIPAL DE KIRBY ---
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.rotate(tilt + (showStarSpin ? 0 : shakeRoll * 0.22));
    ctx.scale(spinScaleX, 1);

    const drawRedShoe = (fx, fy, rot) => {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(rot);
        const shoePath = new Path2D();
        shoePath.ellipse(0, 0, 15.5, 9.4, 0, 0, Math.PI * 2);
        watercolorFill(ctx, shoePath, "#e8737c", "rgba(176, 52, 74, 0.55)", "rgba(255, 214, 205, 0.55)", [-15.5, -9.4, 31, 18.8]);
        sketchOutline(ctx, shoePath, "#7a3a44", 2.0);
        ctx.restore();
    };

    drawRedShoe(shoeLX, shoeLY, shoeLAngle);
    drawRedShoe(shoeRX, shoeRY, shoeRAngle);

    // Bracito trasero
    ctx.save();
    ctx.translate(22 * sx, armRY + breath);
    ctx.rotate(armRAngle);
    const armBackPath = new Path2D();
    armBackPath.ellipse(6, 0, 10.5, 8.2, 0, 0, Math.PI * 2);
    watercolorFill(ctx, armBackPath, "#f2a0bd", "rgba(196, 90, 130, 0.5)", "rgba(255, 236, 240, 0.4)", [-4.5, -8.2, 21, 16.4]);
    sketchOutline(ctx, armBackPath);
    ctx.restore();

    // Esfera rosada suave con volumen 3D
    ctx.save();
    ctx.scale(sx, sy);
    const bodyPath = new Path2D();
    bodyPath.arc(0, 1 + breath, 27.5, 0, Math.PI * 2);
    watercolorFill(ctx, bodyPath, "#f8b6cd", "rgba(204, 98, 140, 0.5)", "rgba(255, 244, 232, 0.7)", [-27.5, -26.5 + breath, 55, 55]);
    sketchOutline(ctx, bodyPath, INK, 2.1);
    ctx.restore();

    // Bracito delantero
    ctx.save();
    ctx.translate(-21 * sx, armLY + breath);
    ctx.rotate(armLAngle);
    const armFrontPath = new Path2D();
    armFrontPath.ellipse(-5, 0, 10.5, 8.2, 0, 0, Math.PI * 2);
    watercolorFill(ctx, armFrontPath, "#f7b3cb", "rgba(200, 96, 136, 0.45)", "rgba(255, 240, 236, 0.55)", [-15.5, -8.2, 21, 16.4]);
    sketchOutline(ctx, armFrontPath);
    ctx.restore();

    // Gorrito azul estrellado + burbuja de sueño elástica al dormir!
    if (isLie && face === "sleep") {
        drawKirbySleepCap(ctx, breath);
        const bubR = 5.5 + (Math.sin(breathPhase * 0.9) * 0.5 + 0.5) * 4.5;
        ctx.save();
        ctx.fillStyle = "rgba(218, 242, 255, 0.68)";
        ctx.strokeStyle = "rgba(120, 180, 235, 0.85)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(12, 8 + breath, bubR, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(12 - bubR * 0.3, 8 + breath - bubR * 0.3, bubR * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const zp = (breathPhase * 0.35) % 1;
        ctx.save();
        ctx.globalAlpha = Math.sin(zp * Math.PI);
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#7d8fc4";
        ctx.lineWidth = 1.9;
        ctx.font = "italic 600 13px Georgia, serif";
        ctx.strokeText("z", 27 + zp * 9, -15 - zp * 18);
        ctx.fillText("z", 27 + zp * 9, -15 - zp * 18);
        ctx.restore();
    }

    // --- G. ROSTRO EXPRESIVO ---
    if (spinScaleX > 0) {
        const cheekSpread = (isFullCheeks || isPuffFloating) ? 4.5 : 0;
        softBlush(ctx, -10 - cheekSpread, 5 + breath, 5.8, 3.1);
        softBlush(ctx, 20 + cheekSpread, 5 + breath, 5.8, 3.1);

        const eyeMode = eyeOverride
            ? eyeOverride
            : face === "sleep"
                ? "sleep"
                : isBlinking
                    ? "blink"
                    : face === "happy"
                        ? "happy"
                        : "open";
        const eyeY = (isInhaling ? -7 : (isFullCheeks || isPuffFloating) ? -5 : -4) + breath;
        drawKirbyEye(ctx, -1.5, eyeY, eyeMode, headYaw * 3.5, headPitch * 2.5);
        drawKirbyEye(ctx, 12.0, eyeY, eyeMode, headYaw * 3.5, headPitch * 2.5);

        if (isInhaling) {
            // Boca grande redonda de vórtice Kirby
            ctx.fillStyle = "#9a4a5e";
            ctx.strokeStyle = "#6e3a48";
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(6.5, 10 + breath, 11, 12.2, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#f29aae";
            ctx.beginPath();
            ctx.ellipse(6.5, 16.5 + breath, 6.8, 4.2, 0, 0, Math.PI * 2);
            ctx.fill();
        } else if (isFullCheeks || isPuffFloating) {
            // Boquita apretada llena de pastel / aire
            ctx.strokeStyle = "#6e3a48";
            ctx.lineWidth = 1.8;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(2.2, 8 + breath);
            ctx.quadraticCurveTo(5.5, 11.8 + breath, 8.8, 8 + breath);
            ctx.stroke();
        } else if (face === "happy" || isSwallowPop || showWaveNotes) {
            ctx.fillStyle = "#b8566e";
            ctx.strokeStyle = "#6e3a48";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(5.5, 6.5 + breath, 6.4, 0.08, Math.PI - 0.08);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#f29aae";
            ctx.beginPath();
            ctx.ellipse(5.5, 10.5 + breath, 3.8, 2.1, 0, 0, Math.PI * 2);
            ctx.fill();
        } else if (face !== "sleep") {
            ctx.strokeStyle = "#6e3a48";
            ctx.lineWidth = 1.8;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.arc(5.5, 6.5 + breath, 3.5, 0.2, Math.PI - 0.2);
            ctx.stroke();
        }
    }

    ctx.restore();
    ctx.restore();
}
