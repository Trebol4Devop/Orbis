// Contratos unificados de los 9 compañeros interactivos de Orbis:
// enruta el renderizado entre el motor vóxel 3D (Pradera / Cerezo) y el motor 2D ilustrado (otros 7 mundos)

import {
    drawVoxelWolf,
    drawVoxelChest,
    drawVoxelBone,
    drawVoxelFox,
    drawVoxelBarrel,
    drawVoxelBerries
} from "./voxel-renderer.js";
import {
    drawThemeCompanion,
    drawThemeTreat,
    drawThemeContainer
} from "./companions-renderer.js";
import { getCompanionTheme } from "./themes-registry.js";

export const COMPANION_VIEWBOX_W = 240;
export const COMPANION_VIEWBOX_H = 200;
export const COMPANION_ASPECT = COMPANION_VIEWBOX_H / COMPANION_VIEWBOX_W;

export {
    drawVoxelWolf,
    drawVoxelChest,
    drawVoxelBone,
    drawVoxelFox,
    drawVoxelBarrel,
    drawVoxelBerries
};

export function drawCompanion(themeId, ctx, width, height, state = {}) {
    if (themeId === "voxel") {
        drawVoxelWolf(ctx, width, height, state);
    } else if (themeId === "cherry") {
        drawVoxelFox(ctx, width, height, state);
    } else {
        drawThemeCompanion(themeId, ctx, width, height, state);
    }
}

export function drawContainer(themeId, ctx, width, height, state = {}) {
    if (themeId === "voxel") {
        drawVoxelChest(ctx, width, height, { count: 3, ...state });
    } else if (themeId === "cherry") {
        drawVoxelBarrel(ctx, width, height, state);
    } else {
        drawThemeContainer(themeId, ctx, width, height, state);
    }
}

export function drawTreat(themeId, ctx, width, height, state = {}) {
    if (themeId === "voxel") {
        drawVoxelBone(ctx, width, height, state);
    } else if (themeId === "cherry") {
        drawVoxelBerries(ctx, width, height, state);
    } else {
        drawThemeTreat(themeId, ctx, width, height, state);
    }
}

export function createTreatCanvas(size = 52, opts = {}, themeId = "voxel") {
    const canvas = document.createElement("canvas");
    canvas.className = "treat-canvas";
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    const ctx = canvas.getContext("2d");
    if (ctx) {
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawTreat(themeId, ctx, size, size, opts);
        ctx.restore();
    }
    return canvas;
}

const FALLBACK_MESSAGES = {
    streak: ["Llevas una gran racha.", "Sigue firme con la racha.", "Constancia impecable."],
    combo: ["En cadena imparable.", "Qué buen ritmo llevas.", "Combo sólido."],
    sleepy: ["Descansando un rato...", "Modo descanso suave.", "Avísame cuando vuelvas."]
};

export function getCompanionMessage(context = "start", seed = 0, themeId = null) {
    const palette = themeId || document.documentElement?.getAttribute("data-palette") || "voxel";
    const theme = getCompanionTheme(palette);
    const list = theme.messages?.[context] || FALLBACK_MESSAGES[context] || theme.messages?.start || ["Listos para avanzar hoy."];
    const idx = Math.abs(Math.floor(seed)) % list.length;
    return list[idx];
}

// Compatibilidad auxiliar de renderTreatSvg
const BONE_PALETTE = {
    ".": null, "O": "#2b241d", "W": "#ffffff", "L": "#f0eadf", "S": "#cfc6b4", "D": "#a69c8a"
};
const BONE_DIAGONAL = [
    ".......OOO..", "......OWWLO.", "......OLWSOO", ".....OOWLSWO",
    "....OWLSWLO.", "...OWLSDSO..", "..OWLSDSO...", ".OOWLSDO....",
    "OWLSDSO.....", "OOSWLO......", ".OLSO.......", "..OO........"
];

export function renderTreatSvg(size = 44) {
    const s = 4;
    const rects = [];
    for (let y = 0; y < BONE_DIAGONAL.length; y++) {
        const row = BONE_DIAGONAL[y];
        for (let x = 0; x < row.length; x++) {
            const fill = BONE_PALETTE[row[x]];
            if (fill) rects.push(`<rect x="${x * s}" y="${y * s}" width="${s}" height="${s}" fill="${fill}"/>`);
        }
    }
    return `<svg class="treat-svg" viewBox="0 0 48 48" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">${rects.join("")}</svg>`;
}
