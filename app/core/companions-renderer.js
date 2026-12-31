// Renderizador animado en Canvas 2D para los 7 mundos ilustrados de Orbis:
// hollow (Abismo), hyrule (Santuario), dreamland (Nube), valley (Valle),
// slime (Alquimia), astro (Órbita) y crew (Nave).
// Cada compañero soporta facing (-1 / 1), poses (stand, sit, lie), expresiones,
// quirks y alimentación realista en el suelo frente a su propio snack.

import {
    drawHollowCompanion as renderHollowCompanion,
    drawHollowTreat as renderHollowTreat,
    drawHollowContainer as renderHollowContainer
} from "./renderers/hollow-renderer.js";
import {
    drawKirbyCompanion as renderKirbyCompanion,
    drawKirbyTreat as renderKirbyTreat,
    drawKirbyContainer as renderKirbyContainer
} from "./renderers/kirby-renderer.js";
import {
    drawStardewCompanion as renderStardewCompanion,
    drawStardewTreat as renderStardewTreat,
    drawStardewContainer as renderStardewContainer
} from "./renderers/stardew-renderer.js";
import {
    drawPokemonCompanion as renderPokemonCompanion,
    drawPokemonTreat as renderPokemonTreat,
    drawPokemonContainer as renderPokemonContainer
} from "./renderers/pokemon-renderer.js";
import {
    drawCrewCompanion as renderCrewCompanion,
    drawCrewTreat as renderCrewTreat,
    drawCrewContainer as renderCrewContainer
} from "./renderers/crew-renderer.js";

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
}

function drawSparkle(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.2, -size * 0.2, size, 0);
    ctx.quadraticCurveTo(size * 0.2, size * 0.2, 0, size);
    ctx.quadraticCurveTo(-size * 0.2, size * 0.2, -size, 0);
    ctx.quadraticCurveTo(-size * 0.2, -size * 0.2, 0, -size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

// =========================================================================
// 1. TREATS (comida en arrastre, caída, rebote y en el suelo al comer)
// =========================================================================

function drawSoulOrb(ctx, biteLevel = 0, pulse = 0) {
    if (biteLevel >= 3) return;
    const sc = biteLevel === 0 ? 1 : biteLevel === 1 ? 0.76 : 0.5;
    ctx.save();
    ctx.scale(sc, sc);
    const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 22);
    glow.addColorStop(0, "rgba(220, 248, 255, 0.95)");
    glow.addColorStop(0.45, "rgba(116, 212, 255, 0.55)");
    glow.addColorStop(1, "rgba(116, 212, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 22 + Math.sin(pulse) * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#eafbff";
    ctx.strokeStyle = "#5cc6f2";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-3.5, -3.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawGoldenAcorn(ctx, biteLevel = 0) {
    if (biteLevel >= 3) return;
    const sc = biteLevel === 0 ? 1 : biteLevel === 1 ? 0.78 : 0.54;
    ctx.save();
    ctx.scale(sc, sc);
    // Cuerpo dorado
    const grad = ctx.createLinearGradient(-10, -8, 12, 14);
    grad.addColorStop(0, "#ffe47a");
    grad.addColorStop(0.55, "#e8a832");
    grad.addColorStop(1, "#b46f18");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#4b2c12";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-11, -3);
    ctx.bezierCurveTo(-12, 12, -3, 16, 0, 18);
    ctx.bezierCurveTo(3, 16, 12, 12, 11, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sombrero de bellota
    ctx.fillStyle = "#7c4c24";
    ctx.beginPath();
    ctx.ellipse(0, -5, 13, 6.5, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(13, -3);
    ctx.quadraticCurveTo(0, 1, -13, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tallito
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.quadraticCurveTo(2, -16, 5, -16);
    ctx.strokeStyle = "#4b2c12";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.stroke();

    // Brillo especular
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath();
    ctx.ellipse(-4.5, 4, 2.2, 4.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawStrawberryCake(ctx, biteLevel = 0) {
    if (biteLevel >= 3) return;
    const sc = biteLevel === 0 ? 1 : biteLevel === 1 ? 0.78 : 0.52;
    ctx.save();
    ctx.scale(sc, sc);
    // Cuña de bizcocho vainilla
    ctx.fillStyle = "#fbe5b5";
    ctx.strokeStyle = "#6c3a44";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-15, 10);
    ctx.lineTo(15, 10);
    ctx.lineTo(15, -4);
    ctx.lineTo(-15, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Capa de crema y mermelada de fresa en medio
    ctx.fillStyle = "#ff6c8c";
    ctx.fillRect(-14, 2, 28, 3.2);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-14, -1.5, 28, 3.5);

    // Glaseado superior cremoso
    ctx.fillStyle = "#fff9f5";
    ctx.beginPath();
    ctx.moveTo(-16, -2);
    ctx.quadraticCurveTo(0, -10, 16, -5);
    ctx.lineTo(16, -1);
    ctx.quadraticCurveTo(8, 2, 3, -2);
    ctx.quadraticCurveTo(-5, 3, -16, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fresa roja arriba
    ctx.fillStyle = "#f23b5e";
    ctx.beginPath();
    ctx.arc(2, -10, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#56b848";
    ctx.beginPath();
    ctx.ellipse(2, -15.5, 4.2, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd6df";
    ctx.beginPath();
    ctx.arc(0, -11.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawStarfruit(ctx, biteLevel = 0) {
    if (biteLevel >= 3) return;
    const sc = biteLevel === 0 ? 1 : biteLevel === 1 ? 0.78 : 0.54;
    ctx.save();
    ctx.scale(sc, sc);
    const grad = ctx.createRadialGradient(-3, -4, 2, 0, 0, 18);
    grad.addColorStop(0, "#fff29a");
    grad.addColorStop(0.65, "#f5be2c");
    grad.addColorStop(1, "#d48512");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#6c3f0b";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const angle = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? 16 : 8.5;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hojita verde
    ctx.fillStyle = "#59b84d";
    ctx.beginPath();
    ctx.ellipse(4, -14, 5, 2.6, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

function drawSweetGem(ctx, biteLevel = 0) {
    if (biteLevel >= 3) return;
    const sc = biteLevel === 0 ? 1 : biteLevel === 1 ? 0.76 : 0.5;
    ctx.save();
    ctx.scale(sc, sc);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
    glow.addColorStop(0, "rgba(255, 160, 224, 0.75)");
    glow.addColorStop(1, "rgba(110, 210, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ff6cc6";
    ctx.strokeStyle = "#54194b";
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(12, -3);
    ctx.lineTo(7, 13);
    ctx.lineTo(-7, 13);
    ctx.lineTo(-12, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Facetas luminosas
    ctx.fillStyle = "rgba(255, 232, 248, 0.7)";
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(6, -3);
    ctx.lineTo(-5, -3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawEnergyBattery(ctx, biteLevel = 0) {
    if (biteLevel >= 3) return;
    const sc = biteLevel === 0 ? 1 : biteLevel === 1 ? 0.82 : 0.62;
    ctx.save();
    ctx.scale(sc, sc);
    // Cuerpo metálico blanco-azul
    ctx.fillStyle = "#eef5fb";
    ctx.strokeStyle = "#1c3354";
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, -10, -12, 20, 25, 4);
    ctx.fill();
    ctx.stroke();
    // Terminal superior
    ctx.fillStyle = "#7b93b0";
    roundRectPath(ctx, -4.5, -16, 9, 4.5, 2);
    ctx.fill();
    ctx.stroke();
    // Barras de energía cian según nivel restante
    const bars = 3 - biteLevel;
    for (let i = 0; i < bars; i++) {
        ctx.fillStyle = i === 2 ? "#7df7ff" : "#22d3ee";
        ctx.fillRect(-6.5, 6 - i * 6.5, 13, 4.5);
    }
    ctx.restore();
}

function drawGlazedDonut(ctx, biteLevel = 0) {
    if (biteLevel >= 3) return;
    const sc = biteLevel === 0 ? 1 : biteLevel === 1 ? 0.8 : 0.56;
    ctx.save();
    ctx.scale(sc, sc);
    // Masa dorada
    ctx.fillStyle = "#e2a45c";
    ctx.strokeStyle = "#3a1e14";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Glaseado rosa
    ctx.fillStyle = "#ff78b8";
    ctx.beginPath();
    ctx.arc(0, -1, 11.5, 0, Math.PI * 2);
    ctx.fill();
    // Agujero central
    ctx.fillStyle = "#ffffff";
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = "#3a1e14";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
    ctx.stroke();
    // Chispitas de colores
    const sprinkles = [
        { x: -6, y: -6, c: "#fff275", r: 0.4 },
        { x: 6, y: -5, c: "#72efdd", r: -0.5 },
        { x: 7, y: 4, c: "#ffffff", r: 0.8 },
        { x: -7, y: 4, c: "#72efdd", r: -0.3 },
        { x: 0, y: -8.5, c: "#ffffff", r: 0.1 }
    ];
    for (const sp of sprinkles) {
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(sp.r);
        ctx.fillStyle = sp.c;
        ctx.fillRect(-2.2, -1, 4.4, 2);
        ctx.restore();
    }
    ctx.restore();
}

export function drawThemeTreat(themeId, ctx, width, height, {
    rotZ = 0,
    biteLevel = 0,
    pulse = 0
} = {}) {
    if (themeId === "hollow") {
        renderHollowTreat(ctx, width, height, { rotZ, biteLevel, pulse });
        return;
    }
    if (themeId === "dreamland") {
        renderKirbyTreat(ctx, width, height, { rotZ, biteLevel });
        return;
    }
    if (themeId === "valley") {
        renderStardewTreat(ctx, width, height, { biteLevel });
        return;
    }
    if (themeId === "pokemon") {
        renderPokemonTreat(ctx, width, height, { rotZ, biteLevel });
        return;
    }
    if (themeId === "crew") {
        renderCrewTreat(ctx, width, height, { rotZ, biteLevel });
        return;
    }
    ctx.clearRect(0, 0, width, height);
    const scale = Math.min(width, height) / 44;
    ctx.save();
    ctx.translate(width * 0.5, height * 0.52);
    ctx.rotate(rotZ * 0.65);
    ctx.scale(scale, scale);

    switch (themeId) {
        case "hollow": drawSoulOrb(ctx, biteLevel, pulse); break;
        case "hyrule": drawGoldenAcorn(ctx, biteLevel); break;
        case "dreamland": drawStrawberryCake(ctx, biteLevel); break;
        case "valley": drawStarfruit(ctx, biteLevel); break;
        case "slime": drawSweetGem(ctx, biteLevel); break;
        case "astro": drawEnergyBattery(ctx, biteLevel); break;
        case "crew": drawGlazedDonut(ctx, biteLevel); break;
        default: drawStarfruit(ctx, biteLevel); break;
    }
    ctx.restore();
}

// =========================================================================
// 2. CONTAINERS (recipientes flotantes con snacks infinitos)
// =========================================================================

export function drawThemeContainer(themeId, ctx, width, height, { openAmount = 0.45 } = {}) {
    if (themeId === "hollow") {
        renderHollowContainer(ctx, width, height, { openAmount });
        return;
    }
    if (themeId === "dreamland") {
        renderKirbyContainer(ctx, width, height, { openAmount });
        return;
    }
    if (themeId === "valley") {
        renderStardewContainer(ctx, width, height, { openAmount });
        return;
    }
    if (themeId === "pokemon") {
        renderPokemonContainer(ctx, width, height, { openAmount });
        return;
    }
    if (themeId === "crew") {
        renderCrewContainer(ctx, width, height, { openAmount });
        return;
    }
    ctx.clearRect(0, 0, width, height);
    const s = Math.min(width, height) / 88;
    const lift = clamp(openAmount, 0, 1);

    ctx.save();
    ctx.translate(width * 0.5, height * 0.54);
    ctx.scale(s, s);

    if (themeId === "hollow") {
        // Farol gótico de cristal con orbe de luz pulsante
        const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
        glow.addColorStop(0, `rgba(170, 236, 255, ${0.42 + lift * 0.35})`);
        glow.addColorStop(1, "rgba(110, 200, 255, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 2, 34, 0, Math.PI * 2);
        ctx.fill();

        // Cuerpo de cristal
        ctx.fillStyle = "rgba(205, 244, 255, 0.35)";
        ctx.strokeStyle = "#1b2434";
        ctx.lineWidth = 3;
        roundRectPath(ctx, -18, -14, 36, 36, 8);
        ctx.fill();
        ctx.stroke();

        // Orbe brillante adentro
        ctx.save();
        ctx.translate(0, 4 - lift * 4);
        ctx.scale(0.85, 0.85);
        drawSoulOrb(ctx, 0, lift * 3);
        ctx.restore();

        // Reja de hierro forjado
        ctx.strokeStyle = "#263348";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-7, -14); ctx.lineTo(-7, 22);
        ctx.moveTo(7, -14); ctx.lineTo(7, 22);
        ctx.stroke();

        // Techo gótico + argolla que se eleva al abrir
        ctx.save();
        ctx.translate(0, -14 - lift * 5);
        ctx.fillStyle = "#2a3548";
        ctx.strokeStyle = "#111824";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-22, 0);
        ctx.quadraticCurveTo(0, -18, 22, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -14, 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Base de hierro
        ctx.fillStyle = "#253042";
        ctx.strokeStyle = "#111824";
        ctx.lineWidth = 2.6;
        roundRectPath(ctx, -21, 20, 42, 8, 4);
        ctx.fill();
        ctx.stroke();
    } else if (themeId === "hyrule") {
        // Tronco hueco musgoso con bellotas doradas
        ctx.fillStyle = "#7a4e28";
        ctx.strokeStyle = "#3b2310";
        ctx.lineWidth = 2.8;
        roundRectPath(ctx, -26, -6, 52, 34, 12);
        ctx.fill();
        ctx.stroke();
        // Abertura oscura superior
        ctx.fillStyle = "#36200f";
        ctx.beginPath();
        ctx.ellipse(0, -5, 22, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Bellotas doradas asomando
        ctx.save();
        ctx.translate(-8, -7 - lift * 4);
        ctx.rotate(-0.2);
        ctx.scale(0.68, 0.68);
        drawGoldenAcorn(ctx, 0);
        ctx.restore();
        ctx.save();
        ctx.translate(8, -8 - lift * 5);
        ctx.rotate(0.24);
        ctx.scale(0.72, 0.72);
        drawGoldenAcorn(ctx, 0);
        ctx.restore();
        // Musgo y hojitas verdes en el tronco
        ctx.fillStyle = "#62b84f";
        ctx.strokeStyle = "#2b5e24";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(-18, 6, 9, 5, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(20, 14, 8, 4.5, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    } else if (themeId === "dreamland") {
        // Cesta de picnic tejida con pasteles de fresa
        // Asa curvada
        ctx.strokeStyle = "#b07638";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, -6, 22, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
        ctx.strokeStyle = "#5c3818";
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Pastel asomando
        ctx.save();
        ctx.translate(-6, -8 - lift * 6);
        ctx.scale(0.76, 0.76);
        drawStrawberryCake(ctx, 0);
        ctx.restore();
        ctx.save();
        ctx.translate(9, -6 - lift * 5);
        ctx.scale(0.72, 0.72);
        drawStrawberryCake(ctx, 0);
        ctx.restore();

        // Cuerpo de mimbre
        ctx.fillStyle = "#dfae64";
        ctx.strokeStyle = "#6c421a";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-27, -4);
        ctx.lineTo(27, -4);
        ctx.lineTo(22, 24);
        ctx.quadraticCurveTo(0, 29, -22, 24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Trama de mimbre
        ctx.strokeStyle = "rgba(128, 76, 26, 0.45)";
        ctx.lineWidth = 2;
        for (let y = 4; y <= 18; y += 7) {
            ctx.beginPath(); ctx.moveTo(-23, y); ctx.lineTo(23, y); ctx.stroke();
        }
        // Mantelito rojo/rosa en el borde
        ctx.fillStyle = "#ff6b94";
        ctx.strokeStyle = "#6c243c";
        ctx.lineWidth = 2.2;
        roundRectPath(ctx, -29, -8, 58, 9, 4);
        ctx.fill();
        ctx.stroke();
    } else if (themeId === "valley") {
        // Cajón de madera de granja con frutas estrella
        // Frutas estrella asomando
        ctx.save();
        ctx.translate(-10, -10 - lift * 5);
        ctx.scale(0.72, 0.72);
        drawStarfruit(ctx, 0);
        ctx.restore();
        ctx.save();
        ctx.translate(9, -11 - lift * 6);
        ctx.scale(0.75, 0.75);
        drawStarfruit(ctx, 0);
        ctx.restore();

        // Caja de tablones cálidos
        ctx.fillStyle = "#c98542";
        ctx.strokeStyle = "#5a3214";
        ctx.lineWidth = 2.6;
        roundRectPath(ctx, -26, -6, 52, 34, 5);
        ctx.fill();
        ctx.stroke();
        // Tablones horizontales
        ctx.strokeStyle = "#7a471e";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-25, 5); ctx.lineTo(25, 5);
        ctx.moveTo(-25, 16); ctx.lineTo(25, 16);
        ctx.stroke();
        // Listones laterales
        ctx.fillStyle = "#a8682c";
        ctx.fillRect(-24, -4, 7, 30);
        ctx.fillRect(17, -4, 7, 30);
    } else if (themeId === "slime") {
        // Frasco de cristal de alquimia con gemas brillantes y tapón de corcho
        const glow = ctx.createRadialGradient(0, 6, 4, 0, 6, 32);
        glow.addColorStop(0, `rgba(255, 130, 210, ${0.32 + lift * 0.25})`);
        glow.addColorStop(1, "rgba(80, 190, 255, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 6, 32, 0, Math.PI * 2);
        ctx.fill();

        // Cristal redondeado
        ctx.fillStyle = "rgba(186, 238, 255, 0.42)";
        ctx.strokeStyle = "#1b436e";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, 9, 23, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Gemas dentro
        ctx.save();
        ctx.translate(-7, 10);
        ctx.scale(0.62, 0.62);
        drawSweetGem(ctx, 0);
        ctx.restore();
        ctx.save();
        ctx.translate(7, 11);
        ctx.scale(0.58, 0.58);
        drawSweetGem(ctx, 0);
        ctx.restore();
        ctx.save();
        ctx.translate(0, -1 - lift * 4);
        ctx.scale(0.62, 0.62);
        drawSweetGem(ctx, 0);
        ctx.restore();

        // Cuello del frasco
        ctx.fillStyle = "rgba(210, 245, 255, 0.65)";
        roundRectPath(ctx, -12, -18, 24, 9, 3);
        ctx.fill();
        ctx.stroke();

        // Corcho que se levanta al hacer hover
        ctx.save();
        ctx.translate(0, -23 - lift * 7);
        ctx.rotate(-lift * 0.22);
        ctx.fillStyle = "#c88d55";
        ctx.strokeStyle = "#5c391a";
        ctx.lineWidth = 2.4;
        roundRectPath(ctx, -9, -6, 18, 12, 3);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    } else if (themeId === "astro") {
        // Base futurista de carga con baterías brillantes
        ctx.save();
        ctx.translate(-9, -8 - lift * 5);
        ctx.scale(0.75, 0.75);
        drawEnergyBattery(ctx, 0);
        ctx.restore();
        ctx.save();
        ctx.translate(9, -10 - lift * 6);
        ctx.scale(0.78, 0.78);
        drawEnergyBattery(ctx, 0);
        ctx.restore();

        // Chasis blanco futurista
        ctx.fillStyle = "#f2f7fc";
        ctx.strokeStyle = "#1d365c";
        ctx.lineWidth = 2.8;
        roundRectPath(ctx, -27, -2, 54, 28, 9);
        ctx.fill();
        ctx.stroke();
        // Franja LED cian
        ctx.fillStyle = "#22d3ee";
        roundRectPath(ctx, -19, 8, 38, 7, 3.5);
        ctx.fill();
        ctx.fillStyle = "#bff8ff";
        roundRectPath(ctx, -15, 10, 30, 3, 1.5);
        ctx.fill();
    } else {
        // Nave (crew): Caja de suministros metálica con donuts
        ctx.save();
        ctx.translate(-8, -9 - lift * 6);
        ctx.scale(0.74, 0.74);
        drawGlazedDonut(ctx, 0);
        ctx.restore();
        ctx.save();
        ctx.translate(9, -8 - lift * 5);
        ctx.scale(0.72, 0.72);
        drawGlazedDonut(ctx, 0);
        ctx.restore();

        // Caja metálica azul-acero
        ctx.fillStyle = "#627994";
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2.8;
        roundRectPath(ctx, -26, -6, 52, 34, 6);
        ctx.fill();
        ctx.stroke();
        // Tapa inclinada atrás
        ctx.fillStyle = "#88a0bc";
        roundRectPath(ctx, -28, -11 - lift * 4, 56, 9, 4);
        ctx.fill();
        ctx.stroke();
        // Emblema cian
        ctx.fillStyle = "#38bdf8";
        roundRectPath(ctx, -9, 5, 18, 12, 4);
        ctx.fill();
        ctx.stroke();
    }

    ctx.restore();
}

// =========================================================================
// 3. COMPANIONS (7 compañeros animados con poses, quirks y ground-eating)
// =========================================================================

function drawHollowCompanion(ctx, st) {
    const { pose = "stand", face = "idle", walkPhase = 0, isWalking = false, isBlinking = false, breathPhase = 0, isEating = false, eatProgress = 0, biteLevel = 0, headRoll = 0, shakeRoll = 0 } = st;
    const isLie = pose === "lie";
    const isSit = pose === "sit";
    const breath = Math.sin(breathPhase) * 2.2;
    const stride = isWalking ? Math.sin(walkPhase) : 0;
    const eatDip = isEating && eatProgress < 0.94 ? Math.sin(((eatProgress * 3) % 1) * Math.PI) : 0;

    ctx.save();
    ctx.translate(0, isLie ? 24 : isSit ? 10 : 4);
    ctx.rotate(shakeRoll * 0.25);

    // Orbe de luz en el suelo al comer (con anillos de absorción de alma)
    if (isEating && eatProgress < 0.94 && biteLevel < 3) {
        ctx.save();
        ctx.translate(46, 36);
        ctx.scale(0.86, 0.86);
        drawSoulOrb(ctx, biteLevel, eatProgress * 18);
        ctx.restore();

        // Anillo luminoso viajando del orbe hacia el caballerito
        const ringT = (eatProgress * 3) % 1;
        const rx = 46 * (1 - ringT) + 6 * ringT;
        const ry = 36 * (1 - ringT) + 0 * ringT;
        ctx.save();
        ctx.strokeStyle = `rgba(182, 240, 255, ${Math.sin(ringT * Math.PI) * 0.85})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(rx, ry, 7 + ringT * 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    // Aguijón / espiga plateada asomando detrás de la capa
    ctx.save();
    ctx.translate(-20, -4 + breath);
    ctx.rotate(-0.52);
    ctx.fillStyle = "#c8d4e0";
    ctx.strokeStyle = "#161c28";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.lineTo(4, -22);
    ctx.lineTo(2, 18);
    ctx.lineTo(-2, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Patitas oscuras
    if (!isLie) {
        ctx.fillStyle = "#141824";
        ctx.beginPath();
        ctx.ellipse(-9 + stride * 7, 41 - (isSit ? 3 : 0), 5.5, 7, stride * 0.3, 0, Math.PI * 2);
        ctx.ellipse(9 - stride * 7, 41 - (isSit ? 3 : 0), 5.5, 7, -stride * 0.3, 0, Math.PI * 2);
        ctx.fill();
    }

    // Capa azul-pizarra con pliegues rasgados
    const sway = isWalking ? Math.sin(walkPhase) * 4 : Math.sin(breathPhase * 0.8) * 1.5;
    ctx.fillStyle = "#485873";
    ctx.strokeStyle = "#141926";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, -6 + breath);
    ctx.quadraticCurveTo(-28 - sway, 18, -24 - sway, isLie ? 24 : 38);
    ctx.lineTo(-10, isLie ? 22 : 34);
    ctx.lineTo(0, isLie ? 25 : 40);
    ctx.lineTo(11, isLie ? 22 : 35);
    ctx.lineTo(23 - sway * 0.6, isLie ? 24 : 37);
    ctx.quadraticCurveTo(26, 15, 18, -6 + breath);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pliegue interior más oscuro
    ctx.strokeStyle = "#2b374c";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-7, -2 + breath);
    ctx.quadraticCurveTo(-9, 16, -8, isLie ? 21 : 33);
    ctx.moveTo(7, -2 + breath);
    ctx.quadraticCurveTo(9, 16, 10, isLie ? 21 : 33);
    ctx.stroke();

    // Cabeza / máscara blanca con cuernos curvos
    ctx.save();
    ctx.translate(eatDip * 9, -24 + breath + (isLie ? 12 : 0) + eatDip * 10);
    ctx.rotate(headRoll * 0.45 + eatDip * 0.22 + (isLie ? 0.14 : 0));

    ctx.fillStyle = "#f4f6fa";
    ctx.strokeStyle = "#171c29";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    // Contorno unificado con cuernos en media luna
    ctx.moveTo(-22, -4);
    ctx.bezierCurveTo(-28, -24, -22, -46, -12, -52);
    ctx.bezierCurveTo(-15, -36, -10, -28, -2, -26);
    ctx.lineTo(4, -26);
    ctx.bezierCurveTo(12, -28, 17, -36, 14, -52);
    ctx.bezierCurveTo(24, -46, 30, -24, 24, -4);
    ctx.bezierCurveTo(26, 14, 15, 22, 1, 22);
    ctx.bezierCurveTo(-15, 22, -24, 14, -22, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sombra sutil en el borde izquierdo de la máscara
    ctx.fillStyle = "rgba(154, 174, 206, 0.25)";
    ctx.beginPath();
    ctx.ellipse(-12, 4, 7, 13, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Ojos expresivos
    const drawEye = (ex, ey) => {
        if (face === "sleep" || isBlinking) {
            ctx.strokeStyle = "#141824";
            ctx.lineWidth = 3.2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(ex - 6, ey + 1);
            ctx.quadraticCurveTo(ex, ey + 5, ex + 6, ey + 1);
            ctx.stroke();
        } else if (face === "happy" || face === "eat") {
            ctx.strokeStyle = "#141824";
            ctx.lineWidth = 3.4;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(ex - 6, ey + 3);
            ctx.quadraticCurveTo(ex, ey - 6, ex + 6, ey + 3);
            ctx.stroke();
        } else {
            ctx.fillStyle = "#121622";
            ctx.beginPath();
            ctx.ellipse(ex, ey, 6.2, 8.6, 0, 0, Math.PI * 2);
            ctx.fill();
            // Brillo sutil en ojos al estar curioso
            if (face === "curious") {
                ctx.fillStyle = "#b8eeff";
                ctx.beginPath();
                ctx.arc(ex + 2, ey - 2.5, 2, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    };
    drawEye(-8, 1);
    drawEye(11, 1);

    if (face === "happy") {
        drawSparkle(ctx, 26, -16, 6, "#aeeeff");
    }
    ctx.restore();
    ctx.restore();
}

function drawHyruleCompanion(ctx, st) {
    const { pose = "stand", face = "idle", walkPhase = 0, isWalking = false, isBlinking = false, breathPhase = 0, isEating = false, eatProgress = 0, biteLevel = 0, headRoll = 0, shakeRoll = 0 } = st;
    const isLie = pose === "lie";
    const isSit = pose === "sit";
    const breath = Math.sin(breathPhase) * 2.4;
    const stride = isWalking ? Math.sin(walkPhase) : 0;
    const eatDip = isEating && eatProgress < 0.94 ? Math.sin(((eatProgress * 3) % 1) * Math.PI) : 0;

    ctx.save();
    ctx.translate(0, isLie ? 24 : isSit ? 10 : 4);
    ctx.rotate(shakeRoll * 0.3);

    // Bellota dorada en el suelo al comer
    if (isEating && eatProgress < 0.94 && biteLevel < 3) {
        ctx.save();
        ctx.translate(42, 34);
        ctx.scale(0.84, 0.84);
        drawGoldenAcorn(ctx, biteLevel);
        ctx.restore();
    }

    // Hojita hélice arriba de la cabeza (gira rápido al caminar o celebrar!)
    const leafSpin = (isWalking || face === "happy") ? Math.sin(breathPhase * 7 + walkPhase * 1.5) : Math.sin(breathPhase * 1.4) * 0.25;
    ctx.save();
    ctx.translate(0, -34 + breath + (isLie ? 14 : 0) + eatDip * 12);
    ctx.rotate(headRoll * 0.4 + eatDip * 0.2);
    ctx.strokeStyle = "#4d2f16";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(0, -10);
    ctx.stroke();

    // Dos hojitas giratorias
    ctx.save();
    ctx.translate(0, -11);
    ctx.fillStyle = "#52c456";
    ctx.strokeStyle = "#225a27";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-11 * Math.cos(leafSpin), -1, Math.max(4, Math.abs(12 * Math.cos(leafSpin))), 5.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(11 * Math.cos(leafSpin), -1, Math.max(4, Math.abs(12 * Math.cos(leafSpin))), 5.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Patitas de madera
    if (!isLie) {
        ctx.fillStyle = "#8a5a32";
        ctx.strokeStyle = "#422712";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(-10 + stride * 7, 36, 6, 8, stride * 0.3, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(10 - stride * 7, 36, 6, 8, -stride * 0.3, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
    }

    // Cuerpo gordito de madera del espíritu del bosque
    ctx.save();
    ctx.translate(eatDip * 8, breath + (isLie ? 12 : 0) + eatDip * 10);
    ctx.rotate(eatDip * 0.24 + (isLie ? 0.25 : 0));

    const woodGrad = ctx.createRadialGradient(-6, -4, 4, 0, 8, 34);
    woodGrad.addColorStop(0, "#d49b63");
    woodGrad.addColorStop(0.7, "#a66c3c");
    woodGrad.addColorStop(1, "#7c4c24");
    ctx.fillStyle = woodGrad;
    ctx.strokeStyle = "#422712";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 8, isLie ? 29 : 23, isLie ? 20 : 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bracitos agitándose
    const armWave = (face === "happy" || isEating) ? Math.sin(breathPhase * 6) * 0.5 : stride * 0.35;
    ctx.save();
    ctx.translate(-20, 6);
    ctx.rotate(-0.4 + armWave);
    ctx.fillStyle = "#a66c3c";
    roundRectPath(ctx, -10, -4, 12, 8, 4);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(20, 6);
    ctx.rotate(0.4 - armWave);
    ctx.fillStyle = "#a66c3c";
    roundRectPath(ctx, -2, -4, 12, 8, 4);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // Máscara de hoja verde vibrante
    ctx.save();
    ctx.translate(3, -8);
    ctx.rotate(headRoll * 0.5);
    const leafGrad = ctx.createLinearGradient(-22, -22, 24, 18);
    leafGrad.addColorStop(0, "#9be864");
    leafGrad.addColorStop(0.6, "#5ec24b");
    leafGrad.addColorStop(1, "#3b9238");
    ctx.fillStyle = leafGrad;
    ctx.strokeStyle = "#205222";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.bezierCurveTo(22, -24, 28, -4, 20, 12);
    ctx.bezierCurveTo(12, 22, -12, 22, -20, 12);
    ctx.bezierCurveTo(-28, -4, -22, -24, 0, -25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Nervadura suave de hoja
    ctx.strokeStyle = "rgba(32, 82, 34, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -22); ctx.lineTo(0, 18);
    ctx.stroke();

    // Ojitos tallados y boquita
    ctx.fillStyle = "#231a12";
    ctx.strokeStyle = "#231a12";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    if (face === "sleep" || isBlinking) {
        ctx.beginPath();
        ctx.moveTo(-12, -2); ctx.lineTo(-4, -2);
        ctx.moveTo(5, -2); ctx.lineTo(13, -2);
        ctx.stroke();
    } else if (face === "happy" || face === "eat") {
        ctx.beginPath();
        ctx.moveTo(-12, 0); ctx.quadraticCurveTo(-8, -6, -4, 0);
        ctx.moveTo(5, 0); ctx.quadraticCurveTo(9, -6, 13, 0);
        ctx.stroke();
    } else {
        ctx.beginPath();
        ctx.ellipse(-8, -3, 3.6, 4.4, 0, 0, Math.PI * 2);
        ctx.ellipse(9, -3, 3.4, 4.0, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    // Boca tallada
    ctx.beginPath();
    if (isEating) {
        ctx.arc(1, 7, 4 + Math.abs(Math.sin(eatProgress * 22)) * 2.5, 0, Math.PI * 2);
        ctx.fill();
    } else {
        ctx.arc(1, 6, 3.2, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
    ctx.restore();
    ctx.restore();
}

function drawDreamlandCompanion(ctx, st) {
    const { pose = "stand", face = "idle", walkPhase = 0, isWalking = false, isBlinking = false, breathPhase = 0, isEating = false, eatProgress = 0, biteLevel = 0, headRoll = 0, shakeRoll = 0 } = st;
    const isLie = pose === "lie";
    const isSit = pose === "sit";
    const breath = Math.sin(breathPhase) * 2;
    const stride = isWalking ? Math.sin(walkPhase) : 0;
    const inhaleCycle = isEating && eatProgress < 0.94 ? (eatProgress * 3) % 1 : 0;
    const isInhaling = isEating && eatProgress < 0.94 && inhaleCycle < 0.55;

    ctx.save();
    ctx.translate(0, isLie ? 22 : isSit ? 10 : 6);
    ctx.rotate(shakeRoll * 0.28 + headRoll * 0.18);

    // Pastel de fresa en el suelo siendo aspirado hacia la boca!
    if (isEating && eatProgress < 0.94 && biteLevel < 3) {
        const pull = isInhaling ? Math.sin((inhaleCycle / 0.55) * Math.PI) * 14 : 0;
        ctx.save();
        ctx.translate(48 - pull, 24 - pull * 0.35);
        ctx.scale(0.84, 0.84);
        drawStrawberryCake(ctx, biteLevel);
        ctx.restore();

        // Líneas de succión icónicas
        if (isInhaling) {
            ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
            ctx.lineWidth = 2.4;
            ctx.lineCap = "round";
            for (let i = -1; i <= 1; i++) {
                ctx.beginPath();
                ctx.moveTo(42 - pull * 0.6, 18 + i * 7);
                ctx.quadraticCurveTo(30, 14 + i * 4, 21, 10 + i * 2);
                ctx.stroke();
            }
        }
    }

    // Zapatitos rojos grandes
    ctx.fillStyle = "#e63556";
    ctx.strokeStyle = "#6c162b";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(-14 + stride * 9, 28, 15, 9, isSit ? -0.35 : stride * 0.25, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(14 - stride * 9, 28, 15, 9, isSit ? 0.35 : -stride * 0.25, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Bracito trasero
    ctx.fillStyle = "#ff99c2";
    ctx.strokeStyle = "#7a2c4b";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(27, 4 + breath - (face === "happy" ? 10 : 0), 10, 8, -0.3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Cuerpo esférico rosado súper suave
    const puffScale = isEating && !isInhaling ? 1.07 : 1;
    const rx = (isLie ? 33 : 29) * puffScale;
    const ry = (isLie ? 24 : 28) * (isLie ? 1 : 2 - puffScale);
    const bodyGrad = ctx.createRadialGradient(-10, -10, 4, 0, 2, 34);
    bodyGrad.addColorStop(0, "#ffd4e6");
    bodyGrad.addColorStop(0.55, "#ff9ec5");
    bodyGrad.addColorStop(1, "#ee72a6");
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = "#7a2c4b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 2 + breath, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bracito delantero
    ctx.fillStyle = "#ffa8cb";
    ctx.beginPath();
    ctx.ellipse(-26, 6 + breath - (face === "happy" ? 12 : 0), 10, 8, 0.4, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Gorrito estrellado de dormir cuando descansa
    if (isLie) {
        ctx.save();
        ctx.translate(-6, -18 + breath);
        ctx.rotate(-0.28);
        ctx.fillStyle = "#5c88e6";
        ctx.strokeStyle = "#263f78";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-18, 4);
        ctx.quadraticCurveTo(-4, -22, 22, -12);
        ctx.quadraticCurveTo(8, 0, 14, 6);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fff4a3";
        ctx.beginPath();
        ctx.arc(23, -12, 5.5, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();
    }

    // Mejillas rosadas
    ctx.fillStyle = "#ff5c93";
    ctx.beginPath();
    ctx.ellipse(-11, 5 + breath, 5.5, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(19, 5 + breath, 5.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ojos expresivos estilo anime brillante
    const drawKirbEye = (ex, ey) => {
        if (face === "sleep" || isBlinking) {
            ctx.strokeStyle = "#2d1a2c";
            ctx.lineWidth = 3;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(ex - 4, ey);
            ctx.quadraticCurveTo(ex, ey + 4, ex + 4, ey);
            ctx.stroke();
        } else if (face === "happy") {
            ctx.strokeStyle = "#2d1a2c";
            ctx.lineWidth = 3.2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(ex - 4.5, ey + 2);
            ctx.quadraticCurveTo(ex, ey - 5, ex + 4.5, ey + 2);
            ctx.stroke();
        } else {
            ctx.fillStyle = "#1c1f40";
            ctx.beginPath();
            ctx.ellipse(ex, ey, 4.4, 8.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#3f7ae8";
            ctx.beginPath();
            ctx.ellipse(ex, ey + 3, 2.8, 3.4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(ex - 0.8, ey - 3.2, 2.0, 2.8, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    };
    drawKirbEye(-2, -3 + breath);
    drawKirbEye(12, -3 + breath);

    // Boquita (se abre grande al aspirar el pastel!)
    if (isInhaling) {
        ctx.fillStyle = "#7c1836";
        ctx.strokeStyle = "#521024";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(7, 10 + breath, 9.5, 10.5, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ff6d91";
        ctx.beginPath();
        ctx.ellipse(7, 15 + breath, 5.5, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
    } else if (face === "happy" || isEating) {
        ctx.fillStyle = "#d93b6b";
        ctx.beginPath();
        ctx.arc(5, 7 + breath, 4.5, 0, Math.PI);
        ctx.fill();
    } else if (face !== "sleep") {
        ctx.strokeStyle = "#6c1d38";
        ctx.lineWidth = 2.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(5, 6 + breath, 3.2, 0.15, Math.PI - 0.15);
        ctx.stroke();
    }

    ctx.restore();
}

function drawValleyCompanion(ctx, st) {
    const { pose = "stand", face = "idle", walkPhase = 0, isWalking = false, isBlinking = false, breathPhase = 0, isEating = false, eatProgress = 0, biteLevel = 0, headRoll = 0, shakeRoll = 0 } = st;
    const isLie = pose === "lie";
    const isSit = pose === "sit";
    const hop = isWalking ? Math.abs(Math.sin(walkPhase)) * 10 : Math.abs(Math.sin(breathPhase * 1.3)) * 2;
    const eatDip = isEating && eatProgress < 0.94 ? Math.sin(((eatProgress * 3) % 1) * Math.PI) : 0;

    ctx.save();
    ctx.translate(0, (isLie ? 24 : isSit ? 12 : 8) - hop);
    ctx.rotate(shakeRoll * 0.25 + headRoll * 0.2);

    // Fruta estrella en el suelo al comer
    if (isEating && eatProgress < 0.94 && biteLevel < 3) {
        ctx.save();
        ctx.translate(42, 26 + hop);
        ctx.scale(0.84, 0.84);
        drawStarfruit(ctx, biteLevel);
        ctx.restore();
    }

    // Piernitas de palito simpáticas
    if (!isLie) {
        ctx.strokeStyle = "#263f22";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        const s = isWalking ? Math.sin(walkPhase) * 6 : 0;
        ctx.beginPath();
        ctx.moveTo(-8, 22); ctx.lineTo(-10 + s, 32);
        ctx.moveTo(8, 22); ctx.lineTo(10 - s, 32);
        ctx.stroke();
    }

    // Bracitos de palito levantados con energía
    const armLift = (face === "happy" || isEating) ? -14 + Math.sin(breathPhase * 7) * 6 : Math.sin(breathPhase * 2) * 3;
    ctx.strokeStyle = "#263f22";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-22, 4); ctx.quadraticCurveTo(-32, -2 + armLift, -30, -10 + armLift);
    ctx.moveTo(22, 4); ctx.quadraticCurveTo(32, -2 + armLift, 30, -10 + armLift);
    ctx.stroke();

    // Cuerpo redondito tipo manzana verde-menta
    ctx.save();
    ctx.translate(eatDip * 7, eatDip * 8);
    const rx = isLie ? 30 : 25;
    const ry = isLie ? 19 : 23;
    const g = ctx.createRadialGradient(-8, -8, 3, 0, 2, 30);
    g.addColorStop(0, "#b8f294");
    g.addColorStop(0.6, "#75cf62");
    g.addColorStop(1, "#4ba144");
    ctx.fillStyle = g;
    ctx.strokeStyle = "#245424";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 2, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tallo y hojita arriba
    ctx.strokeStyle = "#245424";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, -ry + 2);
    ctx.quadraticCurveTo(2, -ry - 9, 7, -ry - 12);
    ctx.stroke();
    ctx.fillStyle = "#5cc44c";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(12, -ry - 10, 9, 5, -0.35, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Carita pixel-adorable
    ctx.fillStyle = "#1d2e1b";
    ctx.strokeStyle = "#1d2e1b";
    ctx.lineWidth = 2.8;
    if (face === "sleep" || isBlinking) {
        ctx.beginPath();
        ctx.moveTo(-10, 0); ctx.lineTo(-4, 0);
        ctx.moveTo(6, 0); ctx.lineTo(12, 0);
        ctx.stroke();
    } else if (face === "happy" || face === "eat") {
        ctx.beginPath();
        ctx.moveTo(-10, 1); ctx.quadraticCurveTo(-7, -4, -4, 1);
        ctx.moveTo(6, 1); ctx.quadraticCurveTo(9, -4, 12, 1);
        ctx.stroke();
    } else {
        ctx.beginPath();
        ctx.arc(-7, -1, 3.2, 0, Math.PI * 2);
        ctx.arc(9, -1, 3.2, 0, Math.PI * 2);
        ctx.fill();
    }
    // Mejillas cálidas
    ctx.fillStyle = "rgba(255, 134, 148, 0.62)";
    ctx.beginPath();
    ctx.ellipse(-13, 5, 4.2, 2.4, 0, 0, Math.PI * 2);
    ctx.ellipse(15, 5, 4.2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
}

function drawSlimeCompanion(ctx, st) {
    const { pose = "stand", face = "idle", walkPhase = 0, isWalking = false, isBlinking = false, breathPhase = 0, isEating = false, eatProgress = 0, biteLevel = 0, headRoll = 0, shakeRoll = 0 } = st;
    const isLie = pose === "lie";
    const hopCycle = isWalking ? Math.abs(Math.sin(walkPhase)) : 0;
    const squash = isLie
        ? { sx: 1.24, sy: 0.72 }
        : isWalking
            ? { sx: 1 - hopCycle * 0.14, sy: 1 + hopCycle * 0.18 }
            : { sx: 1 + Math.sin(breathPhase * 1.4) * 0.05, sy: 1 - Math.sin(breathPhase * 1.4) * 0.05 };

    ctx.save();
    ctx.translate(0, (isLie ? 24 : 16) - hopCycle * 16);
    ctx.rotate(shakeRoll * 0.22);

    // Gema dulce: antes del primer mordisco está en el suelo; luego se absorbe DENTRO de su cuerpo traslúcido!
    const absorbed = isEating && eatProgress >= 0.22 && eatProgress < 0.94 && biteLevel < 3;
    if (isEating && !absorbed && eatProgress < 0.22 && biteLevel < 3) {
        ctx.save();
        ctx.translate(42, 18);
        ctx.scale(0.84, 0.84);
        drawSweetGem(ctx, biteLevel);
        ctx.restore();
    }

    ctx.save();
    ctx.scale(squash.sx, squash.sy);

    // Cuerpo gelatinoso azul cristalino en gota RPG
    const grad = ctx.createRadialGradient(-10, -14, 4, 0, 4, 38);
    grad.addColorStop(0, "rgba(148, 234, 255, 0.94)");
    grad.addColorStop(0.55, "rgba(42, 166, 248, 0.9)");
    grad.addColorStop(1, "rgba(20, 96, 198, 0.94)");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#103b75";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.bezierCurveTo(10, -24, 32, -8, 32, 12);
    ctx.bezierCurveTo(32, 26, 18, 28, 0, 28);
    ctx.bezierCurveTo(-18, 28, -32, 26, -32, 12);
    ctx.bezierCurveTo(-32, -8, -10, -24, 0, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gema brillando adentro de su pancita traslúcida al comerla!
    if (absorbed) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.translate(2, 10);
        ctx.scale(0.75, 0.75);
        drawSweetGem(ctx, biteLevel);
        ctx.restore();
    }

    // Reflejo especular gelatinoso
    ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
    ctx.beginPath();
    ctx.ellipse(-12, -4, 6.5, 10, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-6, -15, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Ojos grandes RPG y sonrisa clásica
    const drawSlimeEye = (ex, ey) => {
        if (face === "sleep" || isBlinking) {
            ctx.strokeStyle = "#0e294e";
            ctx.lineWidth = 3;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(ex - 5, ey); ctx.quadraticCurveTo(ex, ey + 4, ex + 5, ey);
            ctx.stroke();
        } else if (face === "happy" || face === "eat") {
            ctx.strokeStyle = "#0e294e";
            ctx.lineWidth = 3.2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(ex - 5, ey + 2); ctx.quadraticCurveTo(ex, ey - 5, ex + 5, ey + 2);
            ctx.stroke();
        } else {
            ctx.fillStyle = "#ffffff";
            ctx.strokeStyle = "#0e294e";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(ex, ey, 6.4, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#0e294e";
            ctx.beginPath();
            ctx.arc(ex + 1.4, ey, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(ex + 0.4, ey - 1.5, 1.3, 0, Math.PI * 2);
            ctx.fill();
        }
    };
    drawSlimeEye(-6, 4);
    drawSlimeEye(12, 4);

    // Sonrisa
    if (face !== "sleep") {
        ctx.strokeStyle = "#0e294e";
        ctx.lineWidth = 2.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(3, 10, 9.5, 0.2, Math.PI - 0.2);
        ctx.stroke();
    }

    // Corona real dorada sobre la punta de la cabeza
    ctx.save();
    ctx.translate(0, -31);
    ctx.rotate(headRoll * 0.45 + (isLie ? 0.35 : 0));
    ctx.fillStyle = "#ffd24c";
    ctx.strokeStyle = "#7a4a0c";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.lineTo(-14, -9);
    ctx.lineTo(-5, -2);
    ctx.lineTo(0, -13);
    ctx.lineTo(5, -2);
    ctx.lineTo(14, -9);
    ctx.lineTo(12, 4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ff4d79";
    ctx.beginPath();
    ctx.arc(0, -1, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
    ctx.restore();
}

function drawAstroCompanion(ctx, st) {
    const { pose = "stand", face = "idle", walkPhase = 0, isWalking = false, isBlinking = false, breathPhase = 0, isEating = false, eatProgress = 0, biteLevel = 0, headRoll = 0, shakeRoll = 0 } = st;
    const isLie = pose === "lie";
    const isSit = pose === "sit";
    const hover = isLie ? 0 : Math.sin(breathPhase * 2) * 4;
    const stride = isWalking ? Math.sin(walkPhase) : 0;

    ctx.save();
    ctx.translate(0, (isLie ? 18 : isSit ? 8 : 2) - hover);
    ctx.rotate(shakeRoll * 0.22);

    // Batería en el suelo + rayo azul de recarga al comer!
    if (isEating && eatProgress < 0.94 && biteLevel < 3) {
        ctx.save();
        ctx.translate(45, 32 + hover);
        ctx.scale(0.84, 0.84);
        drawEnergyBattery(ctx, biteLevel);
        ctx.restore();
        // Arco eléctrico cian recargando
        ctx.strokeStyle = "#5cf2ff";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(16, 8);
        ctx.lineTo(28, 16 + Math.sin(eatProgress * 45) * 4);
        ctx.lineTo(38, 22);
        ctx.stroke();
    }

    // Chorro azul propulsor al caminar/flotar
    if (!isLie && (isWalking || face === "happy")) {
        const flame = 8 + Math.abs(Math.sin(breathPhase * 12)) * 8;
        ctx.fillStyle = "rgba(56, 220, 255, 0.72)";
        ctx.beginPath();
        ctx.moveTo(-13, 38); ctx.lineTo(-5, 38); ctx.lineTo(-9, 38 + flame); ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(5, 38); ctx.lineTo(13, 38); ctx.lineTo(9, 38 + flame); ctx.closePath(); ctx.fill();
    }

    // Capilla blanca/azul atrás
    ctx.fillStyle = "#2563eb";
    ctx.strokeStyle = "#162a4d";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-13, 6);
    ctx.lineTo(-24 - (isWalking ? 5 : 0), 30);
    ctx.lineTo(4, 28);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Piernas y botas blancas con suela azul
    ctx.fillStyle = "#f4f8fc";
    ctx.strokeStyle = "#1b2e4d";
    ctx.lineWidth = 2.6;
    roundRectPath(ctx, -14 + stride * 6, 24, 10, 15, 5); ctx.fill(); ctx.stroke();
    roundRectPath(ctx, 4 - stride * 6, 24, 10, 15, 5); ctx.fill(); ctx.stroke();

    // Torso compacto blanco & azul
    ctx.fillStyle = "#f5f9fd";
    roundRectPath(ctx, -15, 2, 30, 25, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2563eb";
    roundRectPath(ctx, -9, 8, 18, 10, 5); ctx.fill();
    ctx.fillStyle = "#67e8f9";
    ctx.beginPath(); ctx.arc(0, 13, 3, 0, Math.PI * 2); ctx.fill();

    // Bracitos
    const arm = (face === "happy" || isEating) ? -0.9 : stride * 0.4;
    ctx.save(); ctx.translate(-17, 10); ctx.rotate(0.35 - arm);
    ctx.fillStyle = "#f5f9fd"; roundRectPath(ctx, -6, -4, 9, 15, 4); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.translate(17, 10); ctx.rotate(-0.35 + arm);
    ctx.fillStyle = "#f5f9fd"; roundRectPath(ctx, -3, -4, 9, 15, 4); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Cabeza con visor LED expresivo + antena cian
    ctx.save();
    ctx.translate(0, -20);
    ctx.rotate(headRoll * 0.4 + (isLie ? 0.12 : 0));

    // Antena brillante
    ctx.strokeStyle = "#1b2e4d";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.quadraticCurveTo(4, -31, 9, -34);
    ctx.stroke();
    ctx.fillStyle = isLie ? "#3b82f6" : "#38f3ff";
    ctx.beginPath();
    ctx.arc(10, -35, 4.8, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Casco blanco brillante
    const helmetGrad = ctx.createLinearGradient(-24, -22, 24, 22);
    helmetGrad.addColorStop(0, "#ffffff");
    helmetGrad.addColorStop(1, "#dce8f7");
    ctx.fillStyle = helmetGrad;
    ctx.strokeStyle = "#1b2e4d";
    ctx.lineWidth = 3;
    roundRectPath(ctx, -26, -22, 52, 40, 18);
    ctx.fill(); ctx.stroke();

    // Orejeras azules laterales
    ctx.fillStyle = "#2563eb";
    roundRectPath(ctx, -30, -8, 6, 15, 3); ctx.fill(); ctx.stroke();
    roundRectPath(ctx, 24, -8, 6, 15, 3); ctx.fill(); ctx.stroke();

    // Visor negro-azul brillante
    ctx.fillStyle = "#0b1426";
    roundRectPath(ctx, -19, -14, 38, 26, 11);
    ctx.fill();

    // Ojos LED cian luminosos
    ctx.strokeStyle = "#4ff4ff";
    ctx.fillStyle = "#4ff4ff";
    ctx.lineWidth = 3.4;
    ctx.lineCap = "round";
    if (face === "sleep" || isBlinking) {
        ctx.beginPath();
        ctx.moveTo(-12, 0); ctx.lineTo(-4, 0);
        ctx.moveTo(6, 0); ctx.lineTo(14, 0);
        ctx.stroke();
    } else if (face === "happy" || face === "eat") {
        ctx.beginPath();
        ctx.moveTo(-12, 2); ctx.quadraticCurveTo(-8, -6, -4, 2);
        ctx.moveTo(6, 2); ctx.quadraticCurveTo(10, -6, 14, 2);
        ctx.stroke();
    } else {
        ctx.beginPath();
        ctx.ellipse(-8, -1, 4.6, 6.2, 0, 0, Math.PI * 2);
        ctx.ellipse(10, -1, 4.6, 6.2, 0, 0, Math.PI * 2);
        ctx.fill();
        if (face === "curious") {
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(-6.5, -3, 1.8, 0, Math.PI * 2);
            ctx.arc(11.5, -3, 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.restore();
    ctx.restore();
}

function drawCrewCompanion(ctx, st) {
    const { pose = "stand", face = "idle", walkPhase = 0, isWalking = false, breathPhase = 0, isEating = false, eatProgress = 0, biteLevel = 0, headRoll = 0, shakeRoll = 0 } = st;
    const isLie = pose === "lie";
    const isSit = pose === "sit";
    const breath = Math.sin(breathPhase) * 2;
    const stride = isWalking ? Math.sin(walkPhase) : 0;
    const eatDip = isEating && eatProgress < 0.94 ? Math.sin(((eatProgress * 3) % 1) * Math.PI) : 0;

    ctx.save();
    ctx.translate(0, isLie ? 24 : isSit ? 10 : 5);
    ctx.rotate(shakeRoll * 0.28 + (isLie ? -0.35 : 0));

    // Donut glaseado en el suelo al comer
    if (isEating && eatProgress < 0.94 && biteLevel < 3) {
        ctx.save();
        ctx.translate(42, 28);
        ctx.scale(0.84, 0.84);
        drawGlazedDonut(ctx, biteLevel);
        ctx.restore();
    }

    ctx.save();
    ctx.translate(eatDip * 8, breath + eatDip * 8);
    ctx.rotate(headRoll * 0.25 + eatDip * 0.22);

    // Mochila de oxígeno atrás
    ctx.fillStyle = "#b8242c";
    ctx.strokeStyle = "#1c1922";
    ctx.lineWidth = 3.2;
    roundRectPath(ctx, -31, -10, 15, 32, 6);
    ctx.fill(); ctx.stroke();

    // Patitas cortitas
    ctx.fillStyle = "#c82832";
    roundRectPath(ctx, -17 + stride * 7, 22, 14, 17, 6); ctx.fill(); ctx.stroke();
    roundRectPath(ctx, 4 - stride * 7, 22, 14, 17, 6); ctx.fill(); ctx.stroke();

    // Cuerpo frijolito rojo con sombreado cel-shaded
    ctx.fillStyle = "#e63946";
    ctx.beginPath();
    ctx.moveTo(-21, 24);
    ctx.lineTo(-21, -12);
    ctx.bezierCurveTo(-21, -34, 21, -34, 21, -12);
    ctx.lineTo(21, 24);
    ctx.quadraticCurveTo(0, 29, -21, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sombra inferior cel-shaded del traje
    ctx.fillStyle = "rgba(130, 16, 28, 0.28)";
    ctx.beginPath();
    ctx.moveTo(-19, 10);
    ctx.quadraticCurveTo(-2, 22, 19, 14);
    ctx.lineTo(19, 23);
    ctx.quadraticCurveTo(0, 27, -19, 22);
    ctx.closePath();
    ctx.fill();

    // Visor azul celeste cristalino con reflejo blanco
    ctx.fillStyle = "#8cd3f5";
    ctx.strokeStyle = "#1c1922";
    ctx.lineWidth = 3;
    roundRectPath(ctx, -3, -18, 28, 18, 9);
    ctx.fill(); ctx.stroke();

    // Sombra inferior visor + reflejo brillante
    ctx.fillStyle = "#5ba4cf";
    roundRectPath(ctx, -1, -7, 24, 6, 4);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(9, -13, 8, 3.2, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Expresión sutil en el visor para feliz / dormido
    if (face === "happy" || face === "eat") {
        drawSparkle(ctx, 26, -24, 6, "#fff176");
    } else if (face === "sleep") {
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 12px sans-serif";
        ctx.fillText("z", 22, -24);
    }

    // Brote de dos hojitas verdes arriba del casco (se agita al caminar/feliz!)
    const leafBounce = (face === "happy" || isWalking) ? Math.sin(breathPhase * 7 + walkPhase) * 0.28 : Math.sin(breathPhase * 2) * 0.08;
    ctx.save();
    ctx.translate(-2, -30);
    ctx.rotate(leafBounce);
    ctx.strokeStyle = "#1d4f22";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 2); ctx.lineTo(0, -10);
    ctx.stroke();
    ctx.fillStyle = "#58c952";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(-9, -11, 9, 5, 0.35, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(9, -11, 9, 5, -0.35, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    ctx.restore();
    ctx.restore();
}

export function drawThemeCompanion(themeId, ctx, width, height, state = {}) {
    if (themeId === "hollow") {
        renderHollowCompanion(ctx, width, height, state);
        return;
    }
    if (themeId === "dreamland") {
        renderKirbyCompanion(ctx, width, height, state);
        return;
    }
    if (themeId === "valley") {
        renderStardewCompanion(ctx, width, height, state);
        return;
    }
    if (themeId === "pokemon") {
        renderPokemonCompanion(ctx, width, height, state);
        return;
    }
    if (themeId === "crew") {
        renderCrewCompanion(ctx, width, height, state);
        return;
    }
    ctx.clearRect(0, 0, width, height);
    const scale = Math.min(width / 170, height / 145);
    const facing = state.facing ?? 1;

    ctx.save();
    ctx.translate(width * 0.5, height * 0.58);
    ctx.scale(scale * (facing >= 0 ? 1 : -1), scale);

    switch (themeId) {
        case "hollow": drawHollowCompanion(ctx, state); break;
        case "hyrule": drawHyruleCompanion(ctx, state); break;
        case "dreamland": drawDreamlandCompanion(ctx, state); break;
        case "valley": drawValleyCompanion(ctx, state); break;
        case "slime": drawSlimeCompanion(ctx, state); break;
        case "astro": drawAstroCompanion(ctx, state); break;
        default: drawValleyCompanion(ctx, state); break;
    }

    ctx.restore();
}
