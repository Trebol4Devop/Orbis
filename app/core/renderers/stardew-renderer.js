// Renderizador 100 % PIXEL ART (cuadrícula entera estricta, cero mixels, imageSmoothingEnabled = false)
// estilo Stardew Valley para el mundo "Valle":
// - Gallina clásica de granja de Stardew Valley (16×16 / 20×20 pixel art con sombreado hue-shifted,
//   cresta roja, barbilla, pico dorado, patitas naranjas y cola esponjosa):
//   * Walk/Fetch: caminata de 4 cuadros con aleteo y nubecitas pixel
//   * Sit: gallina acurrucada tipo panecito con patas escondidas
//   * Sleep: dormida planita con "z Z" en pixel art
//   * Eat: picoteando maíz dorado en el suelo (3 picotazos con migas pixel + burbuja de corazón!)
//   * Happy (acariciar / celebrar): saltito aleteando + icónica burbuja blanca con corazón rojo [♥] de Stardew Valley!
//   * Scratch: picoteando el pasto; Shake: sacudiendo plumas con plumitas blancas pixel
// - Maíz dorado 16×16 pixel art y Cajón de envíos (Shipping Bin) de madera 20×20 pixel art.

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

// Dibuja una matriz de píxeles con escala entera perfecta (sin suavizado ni costuras)
function blitSprite(ctx, grid, palette, ox, oy, pxSize, flipX = false) {
    const rows = grid.length;
    const cols = grid[0].length;
    for (let y = 0; y < rows; y++) {
        const row = grid[y];
        for (let x = 0; x < cols; x++) {
            const ch = row[x];
            const color = palette[ch];
            if (!color) continue;
            const dx = flipX ? (cols - 1 - x) : x;
            ctx.fillStyle = color;
            ctx.fillRect(Math.round(ox + dx * pxSize), Math.round(oy + y * pxSize), Math.ceil(pxSize), Math.ceil(pxSize));
        }
    }
}

// =========================================================================
// 1. PALETA PIXEL-EXACTA EXTRAÍDA DE images (1).jpeg (Stardew Valley Chicken)
// =========================================================================
const CHICKEN_PAL = {
    ".": null,
    "O": "#68320c", // Contorno castaño exacto, ojos verticales y línea del ala
    "R": "#f64826", // Cresta rojo-naranja brillante
    "r": "#ca2026", // Sombra carmesí de la cresta
    "Y": "#fee01c", // Pico y patitas amarillo brillante
    "B": "#e08e2a", // Talón/borde naranja de las patitas
    "W": "#ffe8c2", // Pluma crema cálida principal
    "L": "#e0ac6e", // Sombra dorada-arena y textura del pecho
    "S": "#ae6e36", // Sombra inferior cálida
    "H": "#ff8e8e"  // Rubor alegre
};

const HEART_BUBBLE_PAL = {
    ".": null,
    "O": "#4a2e1f",
    "W": "#fffbf2",
    "S": "#e8dcc8",
    "R": "#eb3b5a",
    "H": "#ff859d",
    "D": "#b81d3a"
};

const CORN_PAL = {
    ".": null,
    "O": "#3d261c",
    "Y": "#ffe252",
    "G": "#f2b824",
    "D": "#c47d16",
    "P": "#fff7b8",
    "L": "#6cc44b",
    "M": "#489636",
    "K": "#2e6926"
};

const BIN_PAL = {
    ".": null,
    "O": "#382012", // Contorno madera oscura
    "T": "#e3a664", // Madera iluminada arriba
    "W": "#c98542", // Tablón roble medio
    "S": "#a6652c", // Tablón sombra
    "D": "#7a441b", // Ranuras / interior oscuro
    "I": "#6b7380", // Herraje hierro
    "i": "#434954", // Sombra hierro
    "H": "#a2aab8", // Brillo hierro
    "Y": "#ffe252", // Maíz asomando
    "G": "#e8a820",
    "L": "#5cb846"
};

// =========================================================================
// 2. SPRITE 16×16 EXACTO PIXEL-POR-PIXEL DE images (1).jpeg (orientado a la IZQUIERDA)
// =========================================================================
const CHICKEN_STAND = [
    "......OOOO......",
    ".....ORRrO......",
    "....OrROO.......",
    "...OLWLLO.......",
    "..OLOWWOLO.OOOO.",
    "..OLOWWOLOOLWWWO",
    ".OYYYLWOWOLWWLLO",
    "..OSLWWWWLWWWWO.",
    ".OLLWWWLLWWWLWLO",
    "OLLWWWWWLOWLOWLO",
    "OLLLWLWWWLOOLWO.",
    "OLLWLWLWWWWWWSO.",
    ".OSLWWWWWWWWLO..",
    "..OSLWLWLWLLSO..",
    "...OOSSSOOSOO...",
    "..OYYBOBYYO....."
];

const CHICKEN_WALK_A = [
    "......OOOO......",
    ".....ORRrO......",
    "....OrROO.......",
    "...OLWLLO.......",
    "..OLOWWOLO.OOOO.",
    "..OLOWWOLOOLWWWO",
    ".OYYYLWOWOLWWLLO",
    "..OSLWWWWLWWWWO.",
    ".OLLWWWLLWWWLWLO",
    "OLLWWWWWLOWLOWLO",
    "OLLLWLWWWLOOLWO.",
    "OLLWLWLWWWWWWSO.",
    ".OSLWWWWWWWWLO..",
    "..OSLWLWLWLLSO..",
    "...OOSSSOOSOO...",
    ".OYYO...OBYYO..."
];

const CHICKEN_WALK_B = [
    "................",
    "......OOOO......",
    ".....ORRrO......",
    "....OrROO.......",
    "...OLWLLO.......",
    "..OLOWWOLO.OOOO.",
    "..OLOWWOLOOLWWWO",
    ".OYYYLWOWOLWWLLO",
    "..OSLWWWWLWWWWO.",
    ".OLLWWWLLWWWLWLO",
    "OLLWWWWWLOWLOWLO",
    "OLLLWLWWWLOOLWO.",
    "OLLWLWLWWWWWWSO.",
    ".OSLWWWWWWWWLO..",
    "..OOOSLWLWLSOO..",
    "....OYYBOYYO...."
];

// Aleteo feliz / salto (misma gallina exacta con ala levantada y rubor alegre)
const CHICKEN_FLAP_HAPPY = [
    "......OOOO......",
    ".....ORRrO......",
    "....OrROO.......",
    "...OLWLLO.......",
    "..OLOWWOLO.OOOO.",
    "..OLOWWOLOOLWWWO",
    ".OYYYLWHWOLWWLLO",
    "..OSLWWWWLWWWWOO",
    ".OLLWWWLLWWLWWWO",
    "OLLWWWWWLOOOWLOO",
    "OLLLWLWWWLOOLSO.",
    "OLLWLWLWWWWWWSO.",
    ".OSLWWWWWWWWLO..",
    "..OSLWLWLWLLSO..",
    "...OOSSSOOSOO...",
    ".OYYO...OBYYO..."
];

// Sentada (panecito acurrucado exacto, sin patitas asomando)
const CHICKEN_SIT = [
    "................",
    "................",
    "......OOOO......",
    ".....ORRrO......",
    "....OrROO.......",
    "...OLWLLO.......",
    "..OLOWWOLO.OOOO.",
    "..OLOWWOLOOLWWWO",
    ".OYYYLWOWOLWWLLO",
    "..OSLWWWWLWWWWO.",
    ".OLLWWWLLWWWLWLO",
    "OLLWWWWWLOWLOWLO",
    "OLLLWLWWWLOOLWO.",
    ".OSLWWWWWWWWLO..",
    "..OOSLWLWLWLOO..",
    "...OOOOOOOOOO..."
];

// Dormida (ojitos cerrados horizontales y cuerpo acurrucado)
const CHICKEN_SLEEP = [
    "................",
    "................",
    "......OOOO......",
    ".....ORRrO......",
    "....OrROO.......",
    "...OLWLLO.......",
    "..OLWWWLWO.OOOO.",
    "..OOOWWOOOOLWWWO",
    ".OYYYLWWWOLWWLLO",
    "..OSLWWWWLWWWWO.",
    ".OLLWWWLLWWWLWLO",
    "OLLWWWWWLOWLOWLO",
    "OLLLWLWWWLOOLWO.",
    ".OSLWWWWWWWWLO..",
    "..OOSLWLWLWLOO..",
    "...OOOOOOOOOO..."
];

// Picoteando el maíz en el suelo (cabeza inclinada hacia la izquierda-abajo!)
const CHICKEN_PECK = [
    "................",
    "................",
    "................",
    ".........OOOO...",
    "...OOOO.OLWWWO..",
    "..ORRrOOLWWLLO..",
    "..OrROOWWWWWWO..",
    ".OLWLLWWWWLWLO..",
    ".OLOWWWLOWLOWLO.",
    ".OLOWWWLWOOLWO..",
    "OYYYLWWWWWWWSO..",
    ".OOSLWWWWWWLO...",
    "..OSLWLWLWLLSO..",
    "...OOSSSOOSOO...",
    "...OYYBOBYYO....",
    "................"
];

// Icónica burbuja blanca con corazón rojo [ ♥ ] al acariciar animales en Stardew Valley!
const STARDEW_HEART_BUBBLE = [
    "..OOOOOOOOO..",
    ".OWWWWWWWWWO.",
    "OWWWRRWRRRWWO",
    "OWWRHRRRRDRWO",
    "OWWRRRRRRDRWO",
    "OWWWRRRRDRWWO",
    "OWWWWRRDRWWWO",
    ".OWWWWRRWWWO.",
    ".OSSSSSSSSSO.",
    "..OOOO.OOOO..",
    ".....O.O.....",
    "......O......"
];

// Maíz dorado 12×12 en 3 niveles de mordida (entero -> medio -> granitos)
const CORN_FULL = [
    "......OOO...",
    ".....OPGYO..",
    "....OPYGYGO.",
    "...OPYGYGYO.",
    "..OOPYGYGOO.",
    ".OLLOOGYGOO.",
    "OLMLOPYGOLLO",
    "OOKLOOYOOLMO",
    "..OKLOOOKLO.",
    "...OKKKKKO..",
    "....OOOOO...",
    "............"
];

const CORN_BITE_1 = [
    "............",
    "............",
    "....OOOO....",
    "...OPYGYO...",
    "..OOPYGYGO..",
    ".OLLOOGYGOO.",
    "OLMLOPYGOLLO",
    "OOKLOOYOOLMO",
    "..OKLOOOKLO.",
    "...OKKKKKO..",
    "....OOOOO...",
    "............"
];

const CORN_BITE_2 = [
    "............",
    "............",
    "............",
    "............",
    "............",
    "....OOO.....",
    "...OPYGO....",
    "..OOGYGOO...",
    "...OOGOO....",
    "....OOO.....",
    "............",
    "............"
];

// Cajón de envíos (Shipping Bin) de Stardew Valley 18×18 pixel art (cerrado y abierto con maíz!)
const BIN_CLOSED = [
    ".................. ",
    "..OOOOOOOOOOOOOO..",
    ".OITTTTTTTTTTTTIO.",
    ".OiWWWWWWWWWWWWiO.",
    ".OOOOOOOOOOOOOOO..",
    ".OODDDDDDDDDDDDO..",
    ".OITWWWWWWWWWWITO.",
    ".OiWWWWWWWWWWWWiO.",
    ".OODDDDDDDDDDDDO..",
    ".OOWWWWWWWWWWWWOO.",
    ".OOSWWWWWWWWWWWSO.",
    ".OODDDDDDDDDDDDO..",
    ".OITWWWWWWWWWWITO.",
    ".OiSWWWWWWWWWWSiO.",
    ".OOSDDDDDDDDDDSSO.",
    "..OOOOOOOOOOOOOO..",
    "..................",
    ".................."
].map((r) => r.slice(0, 18));

const BIN_OPEN = [
    "..OOOOOOOOOOOOOO..",
    ".OITTTTTTTTTTTTIO.",
    ".OODDDDDDDDDDDDO..",
    "..OOOYGYYGGYOOO...",
    "..OOLYGYLYGYLMO...",
    ".OODDDDDDDDDDDDO..",
    ".OITWWWWWWWWWWITO.",
    ".OiWWWWWWWWWWWWiO.",
    ".OODDDDDDDDDDDDO..",
    ".OOWWWWWWWWWWWWOO.",
    ".OOSWWWWWWWWWWWSO.",
    ".OODDDDDDDDDDDDO..",
    ".OITWWWWWWWWWWITO.",
    ".OiSWWWWWWWWWWSiO.",
    ".OOSDDDDDDDDDDSSO.",
    "..OOOOOOOOOOOOOO..",
    "..................",
    ".................."
];

// =========================================================================
// 3. EXPORTS (100 % crisp pixel art)
// =========================================================================
export function drawStardewTreat(ctx, width, height, {
    biteLevel = 0
} = {}) {
    ctx.clearRect(0, 0, width, height);
    if (biteLevel >= 3) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const grid = biteLevel === 0 ? CORN_FULL : biteLevel === 1 ? CORN_BITE_1 : CORN_BITE_2;
    const px = Math.max(2, Math.floor(Math.min(width, height) / 13));
    const total = px * 12;
    const ox = Math.floor((width - total) / 2);
    const oy = Math.floor((height - total) / 2);
    blitSprite(ctx, grid, CORN_PAL, ox, oy, px, false);
    ctx.restore();
}

export function drawStardewContainer(ctx, width, height, { openAmount = 0.45 } = {}) {
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const grid = openAmount > 0.52 ? BIN_OPEN : BIN_CLOSED;
    const px = Math.max(2, Math.floor(Math.min(width, height) / 18));
    const total = px * 18;
    const ox = Math.floor((width - total) / 2);
    const oy = Math.floor((height - total) / 2) + 2;
    blitSprite(ctx, grid, BIN_PAL, ox, oy, px, false);
    ctx.restore();
}

export function drawStardewCompanion(ctx, width, height, {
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
    biteLevel = 0,
    isBlinking = false,
    breathPhase = 0
} = {}) {
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Los sprites base miran a la IZQUIERDA (tal cual images (1).jpeg), así que volteamos cuando facing >= 0 (derecha)
    const flipX = facing >= 0;
    const px = Math.max(3, Math.floor(Math.min(width / 26, height / 22)));
    const spriteW = 16 * px;
    const spriteH = 16 * px;

    const isLie = pose === "lie";
    const isSit = pose === "sit";

    // Selección estricta de cuadro pixel-art (como sprite sheet real de Stardew Valley!)
    let grid = CHICKEN_STAND;
    let bobPx = 0;
    let showHeartBubble = false;
    let heartFloatPx = 0;
    let showSleepZ = false;
    let showDust = false;
    let showFeathers = false;

    if (isEating) {
        // 3 picotazos rítmicos hacia el maíz dorado en el suelo!
        const cycle = (eatProgress * 3) % 1;
        if (eatProgress < 0.90) {
            if (cycle < 0.44) {
                grid = CHICKEN_PECK;
            } else {
                grid = CHICKEN_STAND;
                bobPx = cycle < 0.65 ? -1 : 0;
            }
        } else {
            // Al terminar de comer, saltito alegre + burbuja de corazón Stardew!
            grid = CHICKEN_FLAP_HAPPY;
            bobPx = -2;
            showHeartBubble = true;
            heartFloatPx = Math.round(((eatProgress - 0.90) / 0.10) * 3);
        }
    } else if (face === "happy") {
        // Acariciar a la gallina: saltos aleteando + icónica burbuja [ ♥ ] de Stardew Valley!
        const beat = Math.floor(stateElapsed / 140) % 2;
        grid = beat === 0 ? CHICKEN_FLAP_HAPPY : CHICKEN_STAND;
        bobPx = stateElapsed < 900 ? (beat === 0 ? -3 : -1) : 0;
        showHeartBubble = true;
        heartFloatPx = Math.round(Math.sin(stateElapsed * 0.008) * 1.5);
    } else if (isWalking) {
        // Ciclo de 4 pasos de Stardew Valley
        const frame = Math.floor((walkPhase / Math.PI) * 2) % 4;
        if (isSprinting) {
            grid = frame % 2 === 0 ? CHICKEN_FLAP_HAPPY : CHICKEN_WALK_A;
            bobPx = frame % 2 === 0 ? -2 : 0;
            showDust = true;
        } else {
            grid = frame === 0 ? CHICKEN_WALK_A : frame === 1 ? CHICKEN_STAND : frame === 2 ? CHICKEN_WALK_B : CHICKEN_STAND;
            bobPx = frame % 2 === 1 ? -1 : 0;
            showDust = frame === 0 || frame === 2;
        }
    } else if (isScratching) {
        // Picoteo rápido buscando semillas en el pasto
        const step = Math.floor(stateElapsed / 220) % 2;
        grid = step === 0 ? CHICKEN_PECK : CHICKEN_STAND;
    } else if (fsmState === "shake") {
        // Aleteo sacudiendo plumitas blancas
        const step = Math.floor(stateElapsed / 110) % 2;
        grid = step === 0 ? CHICKEN_FLAP_HAPPY : CHICKEN_STAND;
        bobPx = step === 0 ? -1 : 0;
        showFeathers = true;
    } else if (isLie) {
        grid = CHICKEN_SLEEP;
        showSleepZ = face === "sleep";
    } else if (isSit) {
        grid = CHICKEN_SIT;
    } else {
        grid = CHICKEN_STAND;
        bobPx = Math.sin(breathPhase) > 0.65 ? -1 : 0;
    }

    const baseOx = Math.floor((width - spriteW) / 2);
    const baseOy = Math.floor(height - spriteH - px * 1.5) + bobPx * px;

    // 1. Maíz dorado en el suelo frente al pico al comer (misma cuadrícula entera px!)
    if (isEating && eatProgress < 0.90 && biteLevel < 3) {
        const cornGrid = biteLevel === 0 ? CORN_FULL : biteLevel === 1 ? CORN_BITE_1 : CORN_BITE_2;
        const cornOx = facing < 0 ? baseOx - 8 * px : baseOx + 13 * px;
        const cornOy = baseOy + 7 * px;
        blitSprite(ctx, cornGrid, CORN_PAL, cornOx, cornOy, Math.max(2, Math.floor(px * 0.78)), false);
    }

    // 2. Nubecitas pixel de polvo al caminar/correr
    if (showDust) {
        const dustX = facing < 0 ? baseOx + 15 * px : baseOx - 2 * px;
        const dustY = baseOy + 13 * px;
        ctx.fillStyle = "#e8dfc5";
        ctx.fillRect(dustX, dustY, px, px);
        ctx.fillRect(dustX + (facing < 0 ? px : -px), dustY - px, px, px);
    }

    // 3. Gallina pixel art principal (100 % exacta a images (1).jpeg)
    blitSprite(ctx, grid, CHICKEN_PAL, baseOx, baseOy, px, flipX);

    // Parpadeo pixel sutil en stand/sit (cubre temporalmente los 2 ojitos verticales)
    if (isBlinking && (grid === CHICKEN_STAND || grid === CHICKEN_SIT)) {
        const rowShift = grid === CHICKEN_SIT ? 2 : 0;
        for (const col of [4, 7]) {
            const c = flipX ? (15 - col) : col;
            ctx.fillStyle = CHICKEN_PAL.W;
            ctx.fillRect(baseOx + c * px, baseOy + (4 + rowShift) * px, px, 2 * px);
        }
    }

    // 4. Plumitas blancas pixel al sacudirse
    if (showFeathers) {
        const t = (stateElapsed % 600) / 600;
        const fx = baseOx + (facing < 0 ? 13 : 2) * px + Math.round(Math.sin(t * 6) * px);
        const fy = baseOy + (3 + Math.round(t * 7)) * px;
        ctx.fillStyle = "#ffe8c2";
        ctx.fillRect(fx, fy, px, px);
        ctx.fillStyle = "#e0ac6e";
        ctx.fillRect(fx + px, fy + px, px, px);
    }

    // 5. Icónica burbuja de corazón [ ♥ ] de Stardew Valley sobre la cabeza!
    if (showHeartBubble) {
        const bPx = Math.max(2, Math.floor(px * 0.68));
        const bw = 13 * bPx;
        const bh = 12 * bPx;
        const bx = Math.floor((width - bw) / 2);
        const by = Math.max(2, baseOy - bh - bPx + heartFloatPx * bPx);
        blitSprite(ctx, STARDEW_HEART_BUBBLE, HEART_BUBBLE_PAL, bx, by, bPx, false);
    }

    // 6. Letras "z" en pixel art puro al dormir
    if (showSleepZ) {
        const zp = (breathPhase * 0.35) % 1;
        const zx = baseOx + (flipX ? 2 : 12) * px + Math.round(zp * 2 * px);
        const zy = baseOy + (2 - Math.round(zp * 4)) * px;
        const zPx = Math.max(2, Math.floor(px * 0.55));
        const Z_GRID = [
            "OOOO",
            "..O.",
            ".O..",
            "OOOO"
        ];
        blitSprite(ctx, Z_GRID, { ".": null, "O": "#ffffff" }, zx, zy, zPx, false);
    }

    ctx.restore();
}
