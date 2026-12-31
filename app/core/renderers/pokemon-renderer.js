// Renderizador 100 % PIXEL ART exacto de Pikachu (fiel a images.jpeg),
// Poké Ball pixel art abatible y Baya Aranja (Oran Berry) pixel art.
// Cuadrícula entera estricta (imageSmoothingEnabled = false), cero mixels.

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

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
            ctx.fillRect(
                Math.round(ox + dx * pxSize),
                Math.round(oy + y * pxSize),
                Math.ceil(pxSize),
                Math.ceil(pxSize)
            );
        }
    }
}

// =========================================================================
// 1. PALETAS PIXEL ART (exactas a images.jpeg + Poké Ball + Baya Aranja)
// =========================================================================
const PIKA_PAL = {
    ".": null,
    "K": "#14110f", // Contorno negro nítido
    "G": "#363634", // Gris oscuro interior en puntas de orejas
    "g": "#52524e", // Brillo sutil en punta de oreja
    "W": "#ffffff", // Brillo blanco en ojos
    "Y": "#ffe218", // Amarillo brillante principal
    "O": "#ffb80c", // Sombra naranja-amarilla cálida
    "D": "#6b3e12", // Línea de boca / brazos café oscura
    "B": "#8f4e16", // Base café de la cola y patitas
    "R": "#eb2626", // Mejillas rojas eléctricas
    "r": "#ff5454", // Brillo mejilla con chispas
    "P": "#e84a70", // Lengua rosada
    "p": "#ff88a2"  // Brillo lengua
};

const BALL_PAL = {
    ".": null,
    "K": "#181820",
    "R": "#e62c38",
    "r": "#ff626b",
    "D": "#a81824",
    "W": "#fcfcff",
    "S": "#cfd8e3",
    "G": "#7b8594",
    "C": "#8ae8ff",
    "I": "#242938",
    "B": "#2b94f0",
    "b": "#7cd8ff",
    "L": "#52c94b"
};

const BERRY_PAL = {
    ".": null,
    "K": "#162440",
    "B": "#2b94f0",
    "b": "#7cd8ff",
    "D": "#1554ad",
    "W": "#edf8ff",
    "L": "#52c94b",
    "M": "#2d8a32"
};

// =========================================================================
// 2. SPRITE 38×42 PIXEL ART EXACTO DE PIKACHU (mirando a la IZQUIERDA = ref)
// =========================================================================
const PIKA_STAND = [
    ".KK...................................",
    ".KKK..................................",
    ".KGKK.................................",
    ".KGGK.................................",
    ".KGGK................KKKKKK...........",
    ".KOOKK.............KKKGGGGK...........",
    ".KOOKK............KKGGgGGGK...........",
    ".KOOKK...........KKGGgGGGGK...........",
    ".KOOKK..KKKKK...KKOOGGGGGK............",
    ".KOOKKKKDDDDDK..KYYOOGGGK.....KKK.....",
    "..KOOKDYYYYYYODKKYYOOGGK.....KYYK.....",
    "...KOBYYYYYYYYYYYYYOOKK.....KYYYYK....",
    "...KDYYYYYYYYYYYYYYOOK.....KYYYYYK....",
    "...KYYYYYYKKKYYYYYYOOK....KYYYYYYK....",
    "...KYDYYYYKWKYYYYYYOOK...KYYYYYYYK....",
    "..KDKKYYYYKKKYYYYYYOOK..KYYYYYYYYYK...",
    "..KYYKDYYYYYYYYYYYYOOK.KYYYYYYYYYYK...",
    "..KRYYYYYYYYYYYYRRROOK.KYYYYYYYYYYYK..",
    "..RRYYDYDYYDYYYRRRRROKKYYYYYYYYYYYYK..",
    "..RRRYYKPPPPKYYRRRRROK.KOOYYYYYYYYK...",
    "..KRRYYYPPPPYYYYRRROOK.KOOOYYYYYYK....",
    "..KKYYYYKPPKYYYYOOOOK..KOOOOOYYYYK....",
    "...KYYYYYYYYYYYOOOOOK..KOOOOOOOYK.....",
    "...KYYYYYYYYYYOOOOOOK...KOOOOKKK......",
    "...KYYYYYYYYYOOOOOOOK...KOOOK.........",
    "...KYYYYYYYYYYOYYOOOK...KOOOK.........",
    "...KYYKYYYYYYKYYYOOOK..KOOOOK.........",
    "...KYYKYYYYYYKYYYOOOKKKOOOOOK.........",
    "..KYYYKYYYYYYKYYYOOKKOOOOOBK..........",
    "..KYYYYKYYYYKYYYYOOKKOOOOBK...........",
    "..KYYYYKYYYYKYYYYOOKKOOOBK............",
    "..KYYYYOYYYYOYYYYOOKKOBBBK............",
    "..KYYYOYDYYDYOYDYYOOKBBBBK............",
    ".KYYYYYYYYYYYYYYYYOOKBBBBK............",
    ".KYYYYYYYYYYYYYYYYOOKBBKK.............",
    ".KYYYYYYYYYYYYYYYYOOKKK...............",
    ".KYYYYYYYYYYYYYYYYOOOK................",
    ".KOOOYYYYYYYYOOOYYOOOK................",
    "..KOOOOOOOOOOOOOOOOOK.................",
    "..KOBOOKKKKKKKOOOBOOK.................",
    ".KOBOOOK.....KKBOOOBK.................",
    ".KKKKKK........KKKKKK................."
];

// Caminata paso A (pata izquierda al frente, cola levantada sutilmente)
const PIKA_WALK_A = PIKA_STAND.slice(0, 39).concat([
    ".KOBOOKK.KKKKK.KOBOOK.................",
    "KOBOOOK.......KKBOOOBK................",
    "KKKKKK.........KKKKKK................."
]);

// Caminata paso B (patas juntas + leve salto de 1px en render)
const PIKA_WALK_B = PIKA_STAND.slice(0, 39).concat([
    "...KOBOOKKKKOBOOK.....................",
    "...KOBOOOKKBOOOBK.....................",
    "...KKKKKK..KKKKKK....................."
]);

// Expresión feliz / eléctrica (ojitos ^ ^ + mejillas brillantes!)
function applyFaceOverlay(grid, mode) {
    const out = grid.slice();
    if (mode === "blink" || mode === "sleep") {
        // Ojos cerrados horizontales
        out[13] = out[13].slice(0, 10) + "YYY" + out[13].slice(13);
        out[14] = out[14].slice(0, 4) + "YY" + out[14].slice(6, 10) + "YYY" + out[14].slice(13);
        out[15] = out[15].slice(0, 4) + "KK" + out[15].slice(6, 10) + "KKK" + out[15].slice(13);
    } else if (mode === "happy") {
        // Ojos felices ^ ^ + mejillas más brillantes
        out[13] = out[13].slice(0, 10) + "YKY" + out[13].slice(13);
        out[14] = out[14].slice(0, 4) + "KY" + out[14].slice(6, 10) + "KYK" + out[14].slice(13);
        out[15] = out[15].slice(0, 4) + "YK" + out[15].slice(6, 10) + "YYY" + out[15].slice(13);
        out[17] = out[17].replace(/R/g, "r");
        out[18] = out[18].replace(/R/g, "r");
        out[19] = out[19].replace(/R/g, "r");
        out[20] = out[20].replace(/R/g, "r");
    } else if (mode === "eat") {
        // Boca abierta alegre comiendo Baya Aranja
        out[13] = out[13].slice(0, 10) + "YKY" + out[13].slice(13);
        out[14] = out[14].slice(0, 4) + "KY" + out[14].slice(6, 10) + "KYK" + out[14].slice(13);
        out[15] = out[15].slice(0, 4) + "YK" + out[15].slice(6, 10) + "YYY" + out[15].slice(13);
    }
    return out;
}

// =========================================================================
// 3. POKÉ BALL PIXEL ART (16×16 cerrada y abierta con Bayas Aranja)
// =========================================================================
const POKEBALL_CLOSED = [
    ".....KKKKKK.....",
    "...KKRRrrRRKK...",
    "..KRRRRrrRRRRK..",
    ".KRRRRRRRRRRRRK.",
    ".KRRRRRRRRRRRRK.",
    "KDDDDDDDDDDDDDDK",
    "KKKKKKKWWKKKKKKK",
    "KKKKKKWGGWKKKKKK",
    "KKKKKKWGGWKKKKKK",
    "KKKKKKKWWKKKKKKK",
    "KWWWWWWWWWWWWWWK",
    ".KWWWWWWWWWWWWK.",
    ".KSWWWWWWWWWWWK.",
    "..KSSWWWWWWSSK..",
    "...KKSSSSSSKK...",
    ".....KKKKKK....."
];

const POKEBALL_OPEN = [
    "...KKKKKK.......",
    ".KKRRrrRRKK.....",
    "KRRRRrrRRRRK....",
    "KDDDDDDDDDDK....",
    "KKKKKKKKKKKK....",
    "...KLLK..KLLK...",
    "..KbBBLK.KbBBLK.",
    ".KBBBBBKKBBBBBK.",
    "KIIIDBBIIIDBBIIK",
    "KKKKKKKCCKKKKKKK",
    "KWWWWWWCCWWWWWWK",
    ".KWWWWWWWWWWWWK.",
    ".KSWWWWWWWWWWWK.",
    "..KSSWWWWWWSSK..",
    "...KKSSSSSSKK...",
    ".....KKKKKK....."
];

// =========================================================================
// 4. BAYA ARANJA PIXEL ART (12×12 en 3 niveles de mordida)
// =========================================================================
const BERRY_FULL = [
    ".....KK.....",
    "..KKKLLKKK..",
    ".KLLMKLMMLK.",
    "..KKKKKKKM..",
    "..KbBBBBKK..",
    ".KbBBBBBBBK.",
    ".KWWBBBBBBK.",
    ".KBBBBBBDBK.",
    ".KBBBBBDDDK.",
    "..KDDDDDDK..",
    "...KKKKKK...",
    "............"
];

const BERRY_BITE_1 = [
    "............",
    "...KKKKKK...",
    "..KbBBBBKK..",
    ".KbBBBBBBBK.",
    ".KWWBBBBBBK.",
    ".KBBBBBBDBK.",
    ".KBBBBBDDDK.",
    "..KDDDDDDK..",
    "...KKKKKK...",
    "............",
    "............",
    "............"
];

const BERRY_BITE_2 = [
    "............",
    "............",
    "....KKKK....",
    "...KbBBBK...",
    "...KBBDBK...",
    "....KKKK....",
    "............",
    "............",
    "............",
    "............",
    "............",
    "............"
];

// Rayo eléctrico pixel art (para celebración y chispas!)
const BOLT_GRID = [
    "...KK",
    "..KYK",
    ".KYK.",
    "KYYKK",
    ".KKYK",
    "..KYK",
    ".KYK.",
    ".KK.."
];

// =========================================================================
// 5. EXPORTS (100 % crisp nearest-neighbor pixel art)
// =========================================================================
export function drawPokemonTreat(ctx, width, height, {
    biteLevel = 0
} = {}) {
    ctx.clearRect(0, 0, width, height);
    if (biteLevel >= 3) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const grid = biteLevel === 0 ? BERRY_FULL : biteLevel === 1 ? BERRY_BITE_1 : BERRY_BITE_2;
    const px = Math.max(2, Math.floor(Math.min(width, height) / 12));
    const total = px * 12;
    blitSprite(ctx, grid, BERRY_PAL, Math.floor((width - total) / 2), Math.floor((height - total) / 2), px, false);
    ctx.restore();
}

export function drawPokemonContainer(ctx, width, height, { openAmount = 0.45 } = {}) {
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const grid = openAmount > 0.52 ? POKEBALL_OPEN : POKEBALL_CLOSED;
    const px = Math.max(2, Math.floor(Math.min(width, height) / 17));
    const total = px * 16;
    blitSprite(ctx, grid, BALL_PAL, Math.floor((width - total) / 2), Math.floor((height - total) / 2) + 1, px, false);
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
    biteLevel = 0,
    isBlinking = false,
    breathPhase = 0
} = {}) {
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // El sprite base mira a la IZQUIERDA (tal cual images.jpeg) -> voltear para facing >= 0 (derecha)
    const flipX = facing >= 0;
    const cols = 38;
    const rows = 42;
    const px = Math.max(2, Math.floor(Math.min(width / (cols + 10), height / (rows + 8))));
    const spriteW = cols * px;
    const spriteH = rows * px;

    const isLie = pose === "lie";
    const isSit = pose === "sit";

    let baseGrid = PIKA_STAND;
    let bobPx = 0;
    let showBolts = false;
    let showSpeedTrail = false;
    let showSleepZ = false;
    let faceMode = "idle";

    if (isEating) {
        faceMode = eatProgress > 0.88 ? "happy" : "eat";
        const cycle = (eatProgress * 3) % 1;
        bobPx = eatProgress > 0.88 ? -3 : (cycle < 0.45 ? 1 : -1);
        showBolts = eatProgress > 0.88;
    } else if (face === "happy") {
        faceMode = "happy";
        const hop = Math.sin((stateElapsed / 240) * Math.PI);
        bobPx = stateElapsed < 900 ? -Math.round(Math.abs(hop) * 4) : 0;
        showBolts = stateElapsed < 1400;
    } else if (isWalking) {
        const frame = Math.floor((walkPhase / Math.PI) * 2) % 2;
        baseGrid = frame === 0 ? PIKA_WALK_A : PIKA_WALK_B;
        bobPx = frame === 1 ? -2 : 0;
        showSpeedTrail = isSprinting;
    } else if (isScratching || fsmState === "shake") {
        faceMode = "happy";
        showBolts = stateElapsed % 240 < 140;
    } else if (isLie) {
        faceMode = "sleep";
        bobPx = 3;
        showSleepZ = face === "sleep";
    } else if (isSit) {
        baseGrid = PIKA_WALK_B;
        bobPx = 1;
    } else {
        if (isBlinking) faceMode = "blink";
        bobPx = Math.sin(breathPhase) > 0.65 ? -1 : 0;
    }

    const finalGrid = applyFaceOverlay(baseGrid, faceMode);
    const baseOx = Math.floor((width - spriteW) / 2);
    const baseOy = Math.floor(height - spriteH - px * 2) + bobPx * px;

    // 1. Silueta fantasma de Ataque Rápido al correr por la Baya Aranja
    if (showSpeedTrail) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        const gx = baseOx + (flipX ? -7 * px : 7 * px);
        blitSprite(ctx, finalGrid, { ...PIKA_PAL, K: "#fff8a8", Y: "#ffffff", O: "#fff090", R: "#ffaaaa", B: "#ffe890" }, gx, baseOy, px, flipX);
        ctx.restore();
    }

    // 2. Baya Aranja pixel art en el suelo al comer
    if (isEating && eatProgress < 0.90 && biteLevel < 3) {
        const bGrid = biteLevel === 0 ? BERRY_FULL : biteLevel === 1 ? BERRY_BITE_1 : BERRY_BITE_2;
        const bPx = Math.max(2, px);
        const bx = flipX ? baseOx + (cols + 1) * px : baseOx - 12 * bPx;
        const by = baseOy + (rows - 11) * px;
        blitSprite(ctx, bGrid, BERRY_PAL, bx, by, bPx, false);
    }

    // 3. Pikachu pixel art exacto a images.jpeg
    blitSprite(ctx, finalGrid, PIKA_PAL, baseOx, baseOy, px, flipX);

    // 4. Rayos eléctricos pixel art saliendo de las mejillas al celebrar / cargar chispas
    if (showBolts) {
        const boltPal = { ".": null, "K": "#ff9e00", "Y": "#fff86b" };
        const bPx = Math.max(2, px);
        blitSprite(ctx, BOLT_GRID, boltPal, baseOx - 6 * px, baseOy + 12 * px, bPx, false);
        blitSprite(ctx, BOLT_GRID, boltPal, baseOx + (cols + 1) * px, baseOy + 10 * px, bPx, true);
    }

    // 5. "z" pixel art al dormir
    if (showSleepZ) {
        const zp = (breathPhase * 0.35) % 1;
        const Z_GRID = ["OOOO", "..O.", ".O..", "OOOO"];
        const zPx = Math.max(2, Math.floor(px * 0.9));
        const zx = baseOx + (flipX ? cols - 6 : 2) * px + Math.round(zp * 2 * px);
        const zy = Math.max(2, baseOy - 3 * px - Math.round(zp * 4 * px));
        blitSprite(ctx, Z_GRID, { ".": null, "O": "#ffffff" }, zx, zy, zPx, false);
    }

    ctx.restore();
}
