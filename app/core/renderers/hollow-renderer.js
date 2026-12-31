// Renderizador fiel estilo Hollow Knight para el mundo "Abismo"
// Proporciones, cuernos en pinza ancha con doble punta interior, máscara cuadrada-redondeada,
// capa Mothwing de dos paneles cruzados con abertura en V invertida, Aguijón diagonal (empuñadura arriba-izq,
// punta de hoja abajo-der) y patas cónicas de Vacío.

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

// =========================================================================
// 1. ORBE DE ALMA (Soul Orb / Lumafly Essence)
// =========================================================================
function drawHollowTreatRaw(ctx, width, height, {
    rotZ = 0,
    biteLevel = 0,
    pulse = 0
} = {}) {
    ctx.clearRect(0, 0, width, height);
    if (biteLevel >= 3) return;

    const scale = Math.min(width, height) / 48;
    const shrink = biteLevel === 0 ? 1 : biteLevel === 1 ? 0.78 : 0.54;

    ctx.save();
    ctx.translate(width * 0.5, height * 0.52);
    ctx.scale(scale * shrink, scale * shrink);

    const haloR = 22 + Math.sin(pulse) * 2.2;
    const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, haloR);
    halo.addColorStop(0, "rgba(255, 255, 255, 0.98)");
    halo.addColorStop(0.38, "rgba(205, 240, 255, 0.72)");
    halo.addColorStop(0.7, "rgba(116, 194, 238, 0.25)");
    halo.addColorStop(1, "rgba(116, 194, 238, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloR, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(rotZ + pulse * 0.55);
    ctx.strokeStyle = "rgba(232, 248, 255, 0.85)";
    ctx.lineWidth = 1.9;
    ctx.lineCap = "round";
    for (let i = 0; i < 2; i++) {
        ctx.rotate(Math.PI);
        ctx.beginPath();
        ctx.arc(0, 0, 13.5, 0.2, 1.85);
        ctx.stroke();
    }
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(14, -4, 1.9, 0, Math.PI * 2);
    ctx.arc(-13, 6, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const core = ctx.createRadialGradient(-2.5, -2.5, 1.5, 0, 0, 10.5);
    core.addColorStop(0, "#ffffff");
    core.addColorStop(0.72, "#e8f7ff");
    core.addColorStop(1, "#9ad6f5");
    ctx.fillStyle = core;
    ctx.strokeStyle = "#2a3445";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 9.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(-3, -3, 3, 2, -0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// =========================================================================
// 2. FAROL DE HIERRO FORJADO DE HALLOWNEST (con Lumaflies adentro)
// =========================================================================
function drawHollowContainerRaw(ctx, width, height, {
    openAmount = 0.45
} = {}) {
    ctx.clearRect(0, 0, width, height);
    const s = Math.min(width, height) / 92;
    const lift = clamp(openAmount, 0, 1);

    ctx.save();
    ctx.translate(width * 0.5, height * 0.56);
    ctx.scale(s, s);

    const aura = ctx.createRadialGradient(0, -1, 4, 0, -1, 38);
    aura.addColorStop(0, `rgba(235, 249, 255, ${0.52 + lift * 0.32})`);
    aura.addColorStop(0.45, `rgba(148, 218, 250, ${0.24 + lift * 0.18})`);
    aura.addColorStop(1, "rgba(100, 180, 230, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -1, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#2a3445";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 16, -10);
        ctx.bezierCurveTo(dir * 27, -14, dir * 29, 2, dir * 21, 7);
        ctx.bezierCurveTo(dir * 17, 9, dir * 15, 4, dir * 18, 1);
        ctx.stroke();

        ctx.strokeStyle = "#485973";
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.strokeStyle = "#2a3445";
        ctx.lineWidth = 2.6;
    }

    const glassGrad = ctx.createLinearGradient(-16, -16, 16, 18);
    glassGrad.addColorStop(0, "rgba(230, 248, 255, 0.72)");
    glassGrad.addColorStop(0.55, "rgba(164, 216, 242, 0.42)");
    glassGrad.addColorStop(1, "rgba(92, 148, 186, 0.48)");
    ctx.fillStyle = glassGrad;
    ctx.strokeStyle = "#2a3445";
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-14, -15);
    ctx.lineTo(14, -15);
    ctx.lineTo(18, -3);
    ctx.lineTo(14, 17);
    ctx.lineTo(-14, 17);
    ctx.lineTo(-18, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const flies = [
        { x: 0, y: 1 - lift * 4.5, r: 6.2 },
        { x: -7, y: 6 - lift * 2.5, r: 3.4 },
        { x: 7.5, y: -4 - lift * 5.2, r: 3.6 }
    ];
    for (const f of flies) {
        const fg = ctx.createRadialGradient(f.x, f.y, 0.8, f.x, f.y, f.r * 2.1);
        fg.addColorStop(0, "#ffffff");
        fg.addColorStop(0.5, "rgba(210, 244, 255, 0.85)");
        fg.addColorStop(1, "rgba(120, 200, 245, 0)");
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 2.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 0.62, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.strokeStyle = "#2a3445";
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-7, -15); ctx.quadraticCurveTo(-10, -1, -7, 17);
    ctx.moveTo(7, -15); ctx.quadraticCurveTo(10, -1, 7, 17);
    ctx.stroke();

    ctx.fillStyle = "#1a2232";
    ctx.strokeStyle = "#2a3445";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-18, 17);
    ctx.lineTo(18, 17);
    ctx.lineTo(14, 23);
    ctx.lineTo(5, 25);
    ctx.lineTo(0, 31);
    ctx.lineTo(-5, 25);
    ctx.lineTo(-14, 23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#526582";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-15, 19); ctx.lineTo(15, 19);
    ctx.stroke();

    ctx.save();
    ctx.translate(0, -15 - lift * 4.5);
    ctx.fillStyle = "#1b2436";
    ctx.strokeStyle = "#2a3445";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-21, 1);
    ctx.quadraticCurveTo(-14, -7, -8, -12);
    ctx.quadraticCurveTo(0, -18, 0, -24);
    ctx.quadraticCurveTo(0, -18, 8, -12);
    ctx.quadraticCurveTo(14, -7, 21, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#5a6e8c";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.quadraticCurveTo(-6, -9, -1, -16);
    ctx.stroke();

    ctx.strokeStyle = "#2a3445";
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(0, -27, 4.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
}

// =========================================================================
// 3. EL CABALLERO (The Knight — anatomía 1:1 fiel a la referencia)
// =========================================================================

// Aguijón Viejo (Old Nail): empuñadura arriba (-Y), punta de la hoja abajo (+Y)
// En la espalda cruza diagonalmente: empuñadura arriba-izq, punta asomando abajo-der!
function drawOldNail(ctx, x, y, angle, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#2a3445";
    ctx.lineWidth = 1.7;
    ctx.lineJoin = "round";

    // Empuñadura gris-pizarra con vendaje/rayas
    ctx.fillStyle = "#8a929e";
    ctx.beginPath();
    ctx.roundRect(-2.8, -32, 5.6, 14, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#3c424d";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-2.5, -27); ctx.lineTo(2.5, -25);
    ctx.moveTo(-2.5, -22); ctx.lineTo(2.5, -20);
    ctx.stroke();

    // Guarda / cruz metálica
    ctx.fillStyle = "#7a8391";
    ctx.strokeStyle = "#2a3445";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-7.5, -18.5, 15, 4.5, 1.5);
    ctx.fill();
    ctx.stroke();

    // Hoja cónica alargada con muescas y filo plateado apuntando hacia +Y
    const bladeGrad = ctx.createLinearGradient(-5, 0, 5, 0);
    bladeGrad.addColorStop(0, "#757e8c");
    bladeGrad.addColorStop(0.5, "#cfd6e0");
    bladeGrad.addColorStop(1, "#8d96a6");
    ctx.fillStyle = bladeGrad;
    ctx.beginPath();
    ctx.moveTo(-5.2, -14);
    ctx.lineTo(5.2, -14);
    ctx.lineTo(2.6, 28);
    ctx.lineTo(0, 38);
    ctx.lineTo(-2.6, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Muescas de desgaste en la hoja
    ctx.strokeStyle = "#48505e";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -11); ctx.lineTo(0, 29);
    ctx.moveTo(-3.2, 16); ctx.lineTo(1.2, 18);
    ctx.moveTo(2.4, 24); ctx.lineTo(-1.0, 26);
    ctx.stroke();

    ctx.restore();
}

// Máscara blanca icónica del Caballero:
// - Frente superior ANCHA y casi plana entre los dos cuernos
// - Dos cuernos altos en U ancha / pinza de ciervo volante que se curvan FUERTE hacia adentro
//   con su muesca de doble puntita horizontal en los extremos
// - Cara ligeramente cuadrada-redondeada con ojos negros GRANDES casi circulares en la mitad inferior
function drawKnightMask(ctx, { face = "idle", isBlinking = false, lookX = 0, lookY = 0, isFocusing = false } = {}) {
    const maskPath = new Path2D();

    // Empezamos en el borde inferior izquierdo de la barbilla
    maskPath.moveTo(-16, 18);
    // Mejilla izquierda casi recta-suave subiendo a la sien izquierda
    maskPath.bezierCurveTo(-22, 15, -24, 3, -24, -12);
    // Cuerno izquierdo: abre ampliamente hacia afuera (-35), sube alto (-48) y se cierra hacia ADENTRO (-11)
    maskPath.bezierCurveTo(-34, -19, -37, -33, -31, -43);
    maskPath.bezierCurveTo(-26, -51, -17, -53, -10, -51);
    // Muesca / doble puntita interior en la punta del cuerno izquierdo
    maskPath.lineTo(-15.5, -48.2);
    maskPath.lineTo(-12.5, -46.2);
    // Curva interna del cuerno izquierdo bajando en arco limpio hasta la frente plana
    maskPath.bezierCurveTo(-21, -42, -25, -32, -22, -23);
    maskPath.bezierCurveTo(-20, -18, -17, -16, -12, -16);
    // Frente superior ancha y horizontal
    maskPath.quadraticCurveTo(0, -16.8, 12, -16);
    // Curva interna del cuerno derecho subiendo en arco espejo
    maskPath.bezierCurveTo(17, -16, 20, -18, 22, -23);
    maskPath.bezierCurveTo(25, -32, 21, -42, 12.5, -46.2);
    // Doble puntita interior del cuerno derecho
    maskPath.lineTo(15.5, -48.2);
    maskPath.lineTo(10, -51);
    // Arco exterior del cuerno derecho bajando a la sien derecha
    maskPath.bezierCurveTo(17, -53, 26, -51, 31, -43);
    maskPath.bezierCurveTo(37, -33, 34, -19, 24, -12);
    // Mejilla derecha bajando limpia a la barbilla redondeada
    maskPath.bezierCurveTo(24, 3, 22, 15, 16, 18);
    maskPath.bezierCurveTo(8, 22, -8, 22, -16, 18);
    maskPath.closePath();

    // Relleno blanco limpio con sombreado suave en el borde interior derecho/inferior
    ctx.fillStyle = "#eef1f2";
    ctx.fill(maskPath);

    ctx.save();
    ctx.clip(maskPath);
    // Sombra sutil gris-perla en el contorno interior (como el sombreado suave de la ilustración oficial)
    ctx.strokeStyle = "rgba(182, 188, 198, 0.55)";
    ctx.lineWidth = 6.5;
    ctx.stroke(maskPath);
    ctx.fillStyle = "rgba(176, 184, 198, 0.22)";
    ctx.beginPath();
    ctx.ellipse(22, 0, 12, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Contorno negro nítido estilo tinta
    ctx.strokeStyle = "#2a3445";
    ctx.lineWidth = 2.1;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke(maskPath);

    // Ojos grandes casi circulares de Vacío puro, ubicados bajos y bien separados
    const lx = clamp(lookX, -2.0, 2.0);
    const ly = clamp(lookY, -1.5, 1.5);

    const drawVoidEye = (ex, ey, rx, ry) => {
        if (face === "sleep" || isBlinking) {
            ctx.strokeStyle = "#2a3445";
            ctx.lineWidth = 2.5;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(ex - rx * 0.9, ey + 1.5);
            ctx.quadraticCurveTo(ex, ey + 5.2, ex + rx * 0.9, ey + 1.5);
            ctx.stroke();
        } else if (face === "happy") {
            ctx.strokeStyle = "#2a3445";
            ctx.lineWidth = 2.6;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(ex - rx * 0.9, ey + 2.5);
            ctx.quadraticCurveTo(ex, ey - 5.5, ex + rx * 0.9, ey + 2.5);
            ctx.stroke();
        } else {
            ctx.fillStyle = "#1c2433";
            ctx.beginPath();
            ctx.ellipse(ex + lx, ey + ly, rx, isFocusing ? ry * 0.82 : ry, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    };

    drawVoidEye(-11.2, 5.2, 6.8, 7.6);
    drawVoidEye(11.8, 5.2, 6.8, 7.6);
}

// Capa Mothwing de dos paneles diagonales cruzados con abertura central en V invertida
function drawMothwingCloak(ctx, { breath = 0, cloakLag = 0, cloakBottom = 36, isLie = false } = {}) {
    ctx.strokeStyle = "#2a3445";
    ctx.lineWidth = 2.0;
    ctx.lineJoin = "round";

    // Panel izquierdo (detrás, ligeramente más oscuro, fluye en diagonal hacia abajo-izquierda)
    const leftGrad = ctx.createLinearGradient(-22, -4, 4, cloakBottom);
    leftGrad.addColorStop(0, "#384150");
    leftGrad.addColorStop(0.6, "#2c3442");
    leftGrad.addColorStop(1, "#202632");
    ctx.fillStyle = leftGrad;

    ctx.beginPath();
    ctx.moveTo(-6, -4 + breath);
    ctx.bezierCurveTo(-18 - cloakLag * 0.4, 6, -24 - cloakLag * 0.9, 20, -21 - cloakLag * 1.1, cloakBottom - 1);
    // Puntas rasgadas del borde izquierdo
    ctx.lineTo(-16 - cloakLag * 0.85, cloakBottom - 5);
    ctx.lineTo(-13 - cloakLag * 0.7, cloakBottom + 1);
    ctx.lineTo(-9 - cloakLag * 0.45, cloakBottom - 4);
    ctx.lineTo(-4 - cloakLag * 0.25, cloakBottom - 1);
    // Abertura diagonal central en V invertida dejando ver el cuerpo de Vacío!
    ctx.quadraticCurveTo(2, cloakBottom - 14, 4, -4 + breath);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pliegues curvos del panel izquierdo
    ctx.strokeStyle = "#191e28";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, 1 + breath);
    ctx.quadraticCurveTo(-15 - cloakLag * 0.45, 16, -15 - cloakLag * 0.7, cloakBottom - 5);
    ctx.moveTo(-3, 2 + breath);
    ctx.quadraticCurveTo(-9 - cloakLag * 0.25, 18, -9 - cloakLag * 0.4, cloakBottom - 4);
    ctx.stroke();

    // Panel derecho (por delante, cruzando en diagonal desde el centro del cuello hacia abajo-derecha!)
    const rightGrad = ctx.createLinearGradient(-4, -4, 24, cloakBottom);
    rightGrad.addColorStop(0, "#4c576b");
    rightGrad.addColorStop(0.55, "#3b4454");
    rightGrad.addColorStop(1, "#2a313e");
    ctx.fillStyle = rightGrad;
    ctx.strokeStyle = "#2a3445";
    ctx.lineWidth = 2.0;

    ctx.beginPath();
    ctx.moveTo(-4, -4 + breath);
    // Borde frontal que cruza diagonalmente sobre el pecho creando la V invertida
    ctx.bezierCurveTo(-5, 10, 2 - cloakLag * 0.15, 22, 10 - cloakLag * 0.25, cloakBottom - 2);
    // Puntas rasgadas del borde derecho
    ctx.lineTo(13 - cloakLag * 0.2, cloakBottom - 5);
    ctx.lineTo(17 - cloakLag * 0.15, cloakBottom + 1);
    ctx.lineTo(20 - cloakLag * 0.1, cloakBottom - 4);
    ctx.lineTo(22 - cloakLag * 0.1, cloakBottom - 1);
    ctx.bezierCurveTo(24, 18, 20, 4, 8, -4 + breath);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pliegues curvos largos del panel derecho
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -1 + breath);
    ctx.quadraticCurveTo(4, 15, 13 - cloakLag * 0.15, cloakBottom - 4);
    ctx.moveTo(4, -2 + breath);
    ctx.quadraticCurveTo(11, 14, 18 - cloakLag * 0.1, cloakBottom - 4);
    ctx.stroke();

    if (isLie) {
        // Borde suave extra en reposo acostado
        ctx.strokeStyle = "rgba(10, 12, 16, 0.35)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-16, cloakBottom - 1);
        ctx.quadraticCurveTo(0, cloakBottom + 3, 18, cloakBottom - 1);
        ctx.stroke();
    }
}

// Dibuja el arco de corte estilo Hollow Knight (media luna blanca afilada con estela y chispas!)
function drawNailSlashArc(ctx, cx, cy, radius, startAngle, sweepAngle, progress, flip = false) {
    // progress: 0..1 durante la fase activa del tajo
    if (progress <= 0 || progress >= 1) return;
    const fade = progress < 0.28 ? progress / 0.28 : Math.max(0, 1 - (progress - 0.28) / 0.72);
    const tailAngle = startAngle + sweepAngle * Math.max(0, progress - 0.55) * 1.2;
    const headAngle = startAngle + sweepAngle * Math.min(1, progress * 1.35);

    ctx.save();
    ctx.translate(cx, cy);
    if (flip) ctx.scale(1, -1);

    // Resplandor azulado exterior del tajo
    ctx.globalAlpha = fade * 0.42;
    ctx.strokeStyle = "#b8e6ff";
    ctx.lineWidth = 14 * (1 - progress * 0.45);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, radius, Math.min(tailAngle, headAngle), Math.max(tailAngle, headAngle));
    ctx.stroke();

    // Media luna blanca afilada y ahusada (firma visual exacta de los cortes de Hollow Knight!)
    ctx.globalAlpha = fade * 0.96;
    ctx.fillStyle = "#ffffff";
    const steps = 14;
    const outerPts = [];
    const innerPts = [];
    for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const a = tailAngle + (headAngle - tailAngle) * u;
        // Grosor en forma de hoz: fino en la cola, ancho en el 75 %, punta afilada en el frente
        const thick = Math.sin(Math.pow(u, 0.75) * Math.PI) * 11.5 * (1 - progress * 0.35);
        outerPts.push([Math.cos(a) * (radius + thick * 0.55), Math.sin(a) * (radius + thick * 0.55)]);
        innerPts.push([Math.cos(a) * (radius - thick * 0.75), Math.sin(a) * (radius - thick * 0.75)]);
    }
    ctx.beginPath();
    outerPts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    for (let i = innerPts.length - 1; i >= 0; i--) ctx.lineTo(innerPts[i][0], innerPts[i][1]);
    ctx.closePath();
    ctx.fill();

    // Línea interior cortante de velocidad
    ctx.globalAlpha = fade * 0.75;
    ctx.strokeStyle = "#e6f6ff";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 9, Math.min(tailAngle, headAngle), Math.max(tailAngle, headAngle));
    ctx.stroke();

    // Chispas blancas desprendiéndose del filo
    ctx.globalAlpha = fade * 0.9;
    ctx.fillStyle = "#ffffff";
    for (let s = 0; s < 3; s++) {
        const sa = headAngle - s * 0.28;
        const sr = radius + 4 + progress * 14 + s * 3;
        ctx.beginPath();
        ctx.arc(Math.cos(sa) * sr, Math.sin(sa) * sr, Math.max(0.8, 2.4 - progress * 1.8), 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

// Dibuja el Aguijón empuñado por la manita de Vacío del Caballero (pivote en la empuñadura!)
function drawHeldNail(ctx, handX, handY, angle, scale = 1, smear = 0) {
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    // Estela de movimiento (motion blur) cuando la espada se agita rápido
    if (smear > 0.05) {
        ctx.save();
        ctx.globalAlpha = smear * 0.35;
        ctx.fillStyle = "#e8f6ff";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(44, -10);
        ctx.lineTo(48, 0);
        ctx.lineTo(44, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    // Hoja apuntando hacia +X desde la mano (empuñadura en 0,0)
    ctx.strokeStyle = "#2a3445";
    ctx.lineWidth = 1.6;
    ctx.lineJoin = "round";

    // Pomo trasero
    ctx.fillStyle = "#7a8391";
    ctx.beginPath();
    ctx.roundRect(-11, -2.5, 11, 5, 1.5);
    ctx.fill();
    ctx.stroke();

    // Guarda metálica
    ctx.fillStyle = "#6c7584";
    ctx.beginPath();
    ctx.roundRect(0, -7, 4.5, 14, 1.5);
    ctx.fill();
    ctx.stroke();

    // Hoja cónica plateada larga
    const grad = ctx.createLinearGradient(4, -5, 4, 5);
    grad.addColorStop(0, "#eef4fa");
    grad.addColorStop(0.5, "#cfd6e0");
    grad.addColorStop(1, "#7b8494");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(4.5, -4.8);
    ctx.lineTo(38, -2.4);
    ctx.lineTo(48, 0);
    ctx.lineTo(38, 2.4);
    ctx.lineTo(4.5, 4.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Surco y muescas del Aguijón Viejo
    ctx.strokeStyle = "#48505e";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(7, 0); ctx.lineTo(39, 0);
    ctx.moveTo(22, -3.4); ctx.lineTo(24, 1.2);
    ctx.moveTo(31, 2.6); ctx.lineTo(33, -1.0);
    ctx.stroke();

    // Manita de Vacío negro sujetando la empuñadura
    ctx.fillStyle = "#1c2433";
    ctx.beginPath();
    ctx.arc(-2, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// Calcula la coreografía cuadro a cuadro del combo de 2 tajos (o 1 tajo de práctica)
function computeSlashState(elapsedMs, isDoubleCombo) {
    // Tajo 1: 0..105ms preparación atrás, 105..255ms tajo descendente explosivo, 255..355ms pausa corta
    // Tajo 2 (combo): 355..510ms contra-tajo ascendente, 510..760ms recuperación elegante a la espalda
    const totalActive = isDoubleCombo ? 820 : 520;
    if (elapsedMs < 0 || elapsedMs > totalActive) {
        return { active: false, bodyLungeX: 0, bodyLean: 0, cloakKick: 0 };
    }

    const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
    const easeInOut = (t) => {
        const u = clamp(t, 0, 1);
        return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    };

    if (elapsedMs < 105) {
        // Anticipación: echa el Aguijón hacia atrás arriba del hombro
        const t = easeOut(elapsedMs / 105);
        return {
            active: true,
            handX: 6 - t * 12,
            handY: 6 - t * 12,
            nailAngle: -1.8 - t * 0.75,
            smear: 0,
            arc1: 0,
            arc2: 0,
            bodyLungeX: -t * 5,
            bodyLean: -t * 0.14,
            cloakKick: -t * 6
        };
    }

    if (elapsedMs < 265) {
        // TAJO 1: barrido explosivo hacia adelante y abajo (de -2.55 rad a +0.85 rad!)
        const t = (elapsedMs - 105) / 160;
        const e = easeOut(t);
        return {
            active: true,
            handX: -6 + e * 24,
            handY: -6 + e * 16,
            nailAngle: -2.55 + e * 3.45,
            smear: Math.sin(t * Math.PI),
            arc1: t,
            arc2: 0,
            bodyLungeX: -5 + e * 15,
            bodyLean: -0.14 + e * 0.34,
            cloakKick: 14 * Math.sin(t * Math.PI)
        };
    }

    if (!isDoubleCombo) {
        // Recuperación suave del tajo de práctica (265..520ms)
        const t = easeInOut((elapsedMs - 265) / 255);
        return {
            active: true,
            handX: 18 * (1 - t) - 6 * t,
            handY: 10 * (1 - t) + 2 * t,
            nailAngle: 0.90 + t * 1.45,
            smear: 0,
            arc1: elapsedMs < 340 ? 0.85 + ((elapsedMs - 265) / 75) * 0.15 : 0,
            arc2: 0,
            bodyLungeX: 10 * (1 - t),
            bodyLean: 0.20 * (1 - t),
            cloakKick: 6 * (1 - t)
        };
    }

    if (elapsedMs < 355) {
        // Preparación breve para el 2° contra-tajo ascendente
        const t = easeInOut((elapsedMs - 265) / 90);
        return {
            active: true,
            handX: 18 - t * 6,
            handY: 10 + t * 7,
            nailAngle: 0.90 + t * 0.55,
            smear: 0,
            arc1: 0,
            arc2: 0,
            bodyLungeX: 10 - t * 4,
            bodyLean: 0.20 - t * 0.10,
            cloakKick: 4
        };
    }

    if (elapsedMs < 525) {
        // TAJO 2: contra-corte ascendente veloz (de +1.45 rad a -1.75 rad!)
        const t = (elapsedMs - 355) / 170;
        const e = easeOut(t);
        return {
            active: true,
            handX: 12 + e * 9,
            handY: 17 - e * 24,
            nailAngle: 1.45 - e * 3.15,
            smear: Math.sin(t * Math.PI),
            arc1: 0,
            arc2: t,
            bodyLungeX: 6 + e * 7,
            bodyLean: 0.10 - e * 0.24,
            cloakKick: 16 * Math.sin(t * Math.PI)
        };
    }

    // Recuperación y envaine limpio a la espalda (525..820ms)
    const t = easeInOut((elapsedMs - 525) / 295);
    return {
        active: true,
        handX: 21 * (1 - t) - 10 * t,
        handY: -7 * (1 - t) + 4 * t,
        nailAngle: -1.70 - t * 0.65,
        smear: 0,
        arc1: 0,
        arc2: elapsedMs < 595 ? 0.85 + ((elapsedMs - 525) / 70) * 0.15 : 0,
        bodyLungeX: 13 * (1 - t),
        bodyLean: -0.14 * (1 - t),
        cloakKick: 5 * (1 - t)
    };
}

function drawHollowCompanionRaw(ctx, width, height, {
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
    scratchPhase = 0,
    isScratching = false,
    isEating = false,
    eatProgress = 0,
    biteLevel = 0,
    isPanting = false,
    pantPhase = 0,
    isBlinking = false,
    breathPhase = 0
} = {}) {
    ctx.clearRect(0, 0, width, height);

    const scale = Math.min(width / 184, height / 160);
    const isLie = pose === "lie";
    const isSit = pose === "sit";
    const breath = Math.sin(breathPhase) * 1.4;
    const stride = isWalking ? Math.sin(walkPhase) : 0;
    const isFocusing = isEating && eatProgress < 0.94;
    const isFocusBurst = isEating && eatProgress >= 0.88;

    // Coreografía de espada: doble tajo al acariciar/celebrar (happy), tajo de práctica al quirk (scratch)
    const slash = face === "happy"
        ? computeSlashState(stateElapsed, true)
        : isScratching
            ? computeSlashState(stateElapsed, false)
            : { active: false, bodyLungeX: 0, bodyLean: 0, cloakKick: 0 };

    const runTilt = isWalking ? (isSprinting ? 0.24 : 0.15) : 0;

    ctx.save();
    ctx.translate(width * 0.5, height * 0.59);
    ctx.scale(scale * (facing >= 0 ? 1 : -1), scale);

    // --- 0. Nubes de polvo al caminar/correr + estela de Dash al perseguir el Orbe ---
    if (isWalking && !isLie) {
        ctx.save();
        for (let d = 0; d < 3; d++) {
            const p = ((walkPhase * 0.45 + d * 0.33) % 1);
            const dx = -16 - p * (isSprinting ? 34 : 20);
            const dy = 48 - p * 8 + Math.sin(d * 2.1) * 3;
            const r = (1 - p) * (isSprinting ? 5.2 : 3.6);
            ctx.fillStyle = `rgba(224, 236, 248, ${((1 - p) * 0.45).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(dx, dy, r, 0, Math.PI * 2);
            ctx.fill();
        }
        if (isSprinting) {
            ctx.strokeStyle = "rgba(225, 245, 255, 0.45)";
            ctx.lineWidth = 2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(-26, 2); ctx.lineTo(-52, 2);
            ctx.moveTo(-24, 18); ctx.lineTo(-46, 18);
            ctx.stroke();
        }
        ctx.restore();
    }

    // --- 1. Orbe de Alma en el suelo + espirales y destello de Enfoque (Focus) al comer ---
    if (isFocusing && biteLevel < 3) {
        const orbX = 48;
        const orbY = 39;

        ctx.save();
        ctx.translate(orbX - 24, orbY - 24);
        drawHollowTreat(ctx, 48, 48, { rotZ: eatProgress * 6, biteLevel, pulse: eatProgress * 22 });
        ctx.restore();

        const cycle = (eatProgress * 3) % 1;
        ctx.save();
        // Partículas de Alma elevándose alrededor del Caballero mientras concentra
        for (let k = 0; k < 5; k++) {
            const t = (cycle + k * 0.2) % 1;
            const px = k < 3
                ? orbX * (1 - t) + 2 * t
                : Math.sin(t * 7 + k) * 22;
            const py = k < 3
                ? orbY * (1 - t) + (6 - Math.sin(t * Math.PI) * 18) * t
                : 32 - t * 52;
            const alpha = Math.sin(t * Math.PI) * 0.92;
            ctx.fillStyle = `rgba(235, 250, 255, ${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(px, py, 2.2 + (1 - t) * 3.0, 0, Math.PI * 2);
            ctx.fill();
        }
        const focusGlow = ctx.createRadialGradient(2, 10, 8, 2, 10, 48);
        focusGlow.addColorStop(0, "rgba(235, 250, 255, 0.30)");
        focusGlow.addColorStop(1, "rgba(150, 215, 255, 0)");
        ctx.fillStyle = focusGlow;
        ctx.beginPath();
        ctx.arc(2, 10, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // Destello circular blanco de Focus completado (icónico de Hollow Knight al curarse!)
    if (isFocusBurst) {
        const bt = clamp((eatProgress - 0.88) / 0.12, 0, 1);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - bt) * 0.95})`;
        ctx.lineWidth = 4.5 * (1 - bt * 0.6);
        ctx.beginPath();
        ctx.arc(0, 4, 16 + bt * 48, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    // --- 2. Motas de Esencia de Sueño al dormir ---
    if (isLie && face === "sleep") {
        ctx.save();
        for (let i = 0; i < 3; i++) {
            const p = ((breathPhase * 0.35 + i * 0.33) % 1);
            const mx = -8 + Math.sin(p * 6 + i) * 14 + i * 10;
            const my = 4 - p * 44;
            const alpha = Math.sin(p * Math.PI) * 0.78;
            ctx.strokeStyle = `rgba(236, 248, 255, ${alpha.toFixed(2)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(mx, my, 2.4 + (1 - p) * 2.2, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }

    // --- 3. Mosca de luz curiosa ---
    if (isPanting) {
        const fx = 36 + Math.cos(pantPhase * 0.8) * 7;
        const fy = -24 + Math.sin(pantPhase * 1.1) * 6;
        const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 12);
        fg.addColorStop(0, "#ffffff");
        fg.addColorStop(0.45, "rgba(196, 240, 255, 0.8)");
        fg.addColorStop(1, "rgba(120, 200, 245, 0)");
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, 12, 0, Math.PI * 2);
        ctx.fill();
    }

    // --- 4. Cuerpo principal del Caballero ---
    const walkBob = isWalking ? -Math.abs(Math.sin(walkPhase)) * 3.5 : 0;
    const rootY = (isLie ? 24 : isSit ? 13 : isFocusing ? 15 : 8) + walkBob;
    ctx.save();
    ctx.translate(slash.bodyLungeX, rootY);
    ctx.rotate(runTilt + slash.bodyLean + shakeRoll * 0.22);

    // Aguijón guardado a la espalda (solo cuando NO está empuñándolo en un tajo)
    if (!isLie && !slash.active) {
        drawOldNail(ctx, 2, 16 + breath, -0.78, 0.94);
    }

    // Cuerpo de Vacío negro puro y patas cónicas afiladas
    ctx.fillStyle = "#1c2433";
    if (isLie) {
        ctx.beginPath();
        ctx.ellipse(0, 22, 18, 7, 0, 0, Math.PI * 2);
        ctx.fill();
    } else {
        ctx.beginPath();
        ctx.ellipse(0, 22 + breath * 0.4, 11, 13, 0, 0, Math.PI * 2);
        ctx.fill();

        const legY = isSit || isFocusing ? 28 : 30;
        const drawVoidLeg = (lx, rot) => {
            ctx.save();
            ctx.translate(lx, legY);
            ctx.rotate(rot);
            ctx.beginPath();
            ctx.moveTo(-4.6, -2);
            ctx.quadraticCurveTo(-4.2, 8, -0.5, 14.5);
            ctx.quadraticCurveTo(0.8, 15.2, 1.5, 14);
            ctx.quadraticCurveTo(4.2, 8, 4.4, -2);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        };

        if (slash.active) {
            // Postura firme de combate con piernas separadas durante el tajo
            drawVoidLeg(-8.5, 0.22);
            drawVoidLeg(8.0, -0.26);
        } else if (isSit || isFocusing) {
            drawVoidLeg(-6.2, -0.14);
            drawVoidLeg(5.8, 0.14);
        } else {
            drawVoidLeg(-6.2, stride * 0.72);
            drawVoidLeg(5.8, -stride * 0.72);
        }
    }

    // Capa Mothwing (ondea con la corrida, con el viento de Focus y con la inercia de cada tajo!)
    const focusFlutter = isFocusing ? 7 + Math.sin(eatProgress * 36) * 3 : 0;
    const cloakLag = (isWalking ? (isSprinting ? 23 : 16) + Math.sin(walkPhase * 2) * 3.5 : 0)
        + focusFlutter
        + slash.cloakKick
        + (!isWalking && !isFocusing && !slash.active ? Math.sin(breathPhase * 0.9) * 1.5 : 0);
    const cloakBottom = isLie ? 24 : isSit || isFocusing ? 34 : 36;
    drawMothwingCloak(ctx, { breath, cloakLag, cloakBottom, isLie });

    // --- 5. Cabeza / Máscara con cuernos en pinza ancha ---
    const headY = isLie ? -4 + breath : isFocusing ? -14 + breath : -22 + breath;
    const headTilt = isLie
        ? 0.24
        : isFocusing
            ? 0.18
            : slash.active
                ? slash.bodyLean * 0.55
                : headRoll * 0.42 - (isWalking ? 0.06 : 0);

    ctx.save();
    ctx.translate(isFocusing ? 4 : 0, headY);
    ctx.rotate(headTilt);
    drawKnightMask(ctx, {
        face: slash.active ? "idle" : face,
        isBlinking,
        lookX: slash.active ? 2.0 : headYaw * 4.2,
        lookY: headPitch * 3.2,
        isFocusing
    });
    ctx.restore();

    // --- 6. Aguijón empuñado + Media luna de corte VFX por delante del Caballero ---
    if (slash.active) {
        drawHeldNail(ctx, slash.handX, slash.handY + breath, slash.nailAngle, 0.96, slash.smear);
        if (slash.arc1 > 0) {
            drawNailSlashArc(ctx, 14, 4, 46, -2.05, 2.85, slash.arc1, false);
        }
        if (slash.arc2 > 0) {
            drawNailSlashArc(ctx, 16, 2, 48, -1.95, 2.75, slash.arc2, true);
        }
    }

    ctx.restore();
    ctx.restore();
}


// =========================================================================
// ACABADO "TINTA + ACUARELA": mismo trazo que el fondo pintado del Abismo.
// Se aplica encima de cada dibujo sin alterar formas ni animaciones.
// =========================================================================
function applyInkWatercolorFinish(ctx, _w, _h, seedBase = 11) {
    // Trabaja en píxeles reales del canvas (respeta devicePixelRatio)
    const width = ctx.canvas.width;
    const height = ctx.canvas.height;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-atop";
    // Lavado frío de luz brumosa arriba-izquierda y sombra azulada abajo
    const wash = ctx.createLinearGradient(0, 0, width * 0.4, height);
    wash.addColorStop(0, "rgba(210, 228, 238, 0.16)");
    wash.addColorStop(0.55, "rgba(120, 150, 175, 0.05)");
    wash.addColorStop(1, "rgba(40, 60, 85, 0.22)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);
    // Grano de papel + manchas de pigmento
    let seed = seedBase;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const n = Math.round((width * height) / 34);
    for (let i = 0; i < n; i++) {
        const r = rnd();
        ctx.fillStyle = r > 0.55 ? "rgba(255,255,255,0.10)" : "rgba(40,58,80,0.10)";
        ctx.fillRect(rnd() * width, rnd() * height, 1, 1);
    }
    for (let i = 0; i < 10; i++) {
        const x = rnd() * width, y = rnd() * height, rr = 6 + rnd() * 14;
        const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
        g.addColorStop(0, "rgba(90, 120, 145, 0.07)");
        g.addColorStop(1, "rgba(90, 120, 145, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    ctx.restore();
    // Halo de bruma suave alrededor de la figura (bordes menos duros)
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "destination-over";
    ctx.filter = "blur(1.2px)";
    ctx.globalAlpha = 0.35;
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.restore();
}

export function drawHollowTreat(ctx, width, height, opts = {}) {
    drawHollowTreatRaw(ctx, width, height, opts);
    applyInkWatercolorFinish(ctx, width, height, 17);
}

export function drawHollowContainer(ctx, width, height, opts = {}) {
    drawHollowContainerRaw(ctx, width, height, opts);
    applyInkWatercolorFinish(ctx, width, height, 23);
}

export function drawHollowCompanion(ctx, width, height, opts = {}) {
    drawHollowCompanionRaw(ctx, width, height, opts);
    applyInkWatercolorFinish(ctx, width, height, 11);
}
