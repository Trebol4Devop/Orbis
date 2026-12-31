// Motor vóxel 3D ortográfico puro en Canvas 2D con texturas procedurales 16×16 por cara
// Cero dependencias externas: renderiza el lobo 3D articulado y el cofre de roble 3D con tapa abatible

// === Utilidades de texturas pixeladas procedurales ===
function makeTex(w, h, painter) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    painter(ctx, w, h);
    return c;
}

// Generador determinista de ruido para grano de pelaje/madera
function hash2d(x, y, seed = 1) {
    let n = Math.imul(x + 37 * seed, 374761393) + Math.imul(y + 91 * seed, 668265263);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function fillPixelNoise(ctx, w, h, palette, seed = 1) {
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const r = hash2d(x, y, seed);
            const idx = Math.min(palette.length - 1, Math.floor(r * palette.length));
            ctx.fillStyle = palette[idx];
            ctx.fillRect(x, y, 1, 1);
        }
    }
}

let cachedTextures = null;

function getTextures() {
    if (cachedTextures) return cachedTextures;

    const FUR_LIGHT = ["#e6e3dd", "#ddd9d2", "#d4cfc6", "#eceae4"];
    const FUR_BACK = ["#cdc8bf", "#bfbab0", "#b3ada2", "#d6d2ca"];
    const FUR_BELLY = ["#f0ede8", "#e8e4dd", "#dedad2"];
    const FUR_DARK = ["#9e988e", "#8f897f", "#a9a399"];
    const COLLAR_RED = ["#c82828", "#b82020", "#d63232", "#a81d1d"];

    const furLight = makeTex(8, 8, (c, w, h) => fillPixelNoise(c, w, h, FUR_LIGHT, 11));
    const furBack = makeTex(8, 8, (c, w, h) => {
        fillPixelNoise(c, w, h, FUR_BACK, 23);
        // Lomo ligeramente más oscuro estilo lobo clásico
        c.fillStyle = "#948e84";
        for (let y = 1; y < h - 1; y++) {
            for (let x = 2; x < w - 2; x++) {
                if (hash2d(x, y, 99) > 0.45) c.fillRect(x, y, 1, 1);
            }
        }
    });
    const furBelly = makeTex(8, 8, (c, w, h) => fillPixelNoise(c, w, h, FUR_BELLY, 31));
    const furMane = makeTex(8, 8, (c, w, h) => {
        fillPixelNoise(c, w, h, ["#e4e0d9", "#d8d3ca", "#ccc6bc", "#ece9e2"], 41);
        c.fillStyle = "#b5afa5";
        c.fillRect(0, 6, w, 2);
    });
    const furPaw = makeTex(4, 8, (c, w, h) => {
        fillPixelNoise(c, w, h, FUR_LIGHT, 53);
        c.fillStyle = "#bfbab0";
        c.fillRect(0, 0, w, 2);
        c.fillStyle = "#f2f0ec";
        c.fillRect(0, h - 2, w, 2);
    });
    const furEarFront = makeTex(4, 4, (c, w, h) => {
        fillPixelNoise(c, w, h, FUR_BACK, 61);
        c.fillStyle = "#8a7f78";
        c.fillRect(1, 1, 2, 3);
    });
    const furTail = makeTex(4, 8, (c, w, h) => {
        fillPixelNoise(c, w, h, FUR_BACK, 71);
        c.fillStyle = "#eae7e1";
        c.fillRect(0, h - 3, w, 3);
    });
    const collarTex = makeTex(8, 2, (c, w, h) => {
        fillPixelNoise(c, w, h, COLLAR_RED, 83);
        c.fillStyle = "#e04a42";
        c.fillRect(0, 0, w, 1);
    });

    // Hocico 3D (frente con nariz oscura + boca)
    const snoutFront = makeTex(6, 6, (c, w, h) => {
        fillPixelNoise(c, w, h, ["#d8d2c7", "#cfc8bc", "#e2ddd4"], 97);
        // Nariz clásica en la parte superior central
        c.fillStyle = "#1b1918";
        c.fillRect(1, 0, 4, 2);
        c.fillStyle = "#3a3533";
        c.fillRect(2, 0, 1, 1);
        // Línea de boca oscura
        c.fillStyle = "#3b3532";
        c.fillRect(1, 3, 4, 1);
        c.fillStyle = "#a39b90";
        c.fillRect(0, 4, 6, 2);
    });
    const snoutSide = makeTex(6, 6, (c, w, h) => {
        fillPixelNoise(c, w, h, ["#d4cec3", "#cbc4b8", "#ded8ce"], 101);
        c.fillStyle = "#b3aba0";
        c.fillRect(0, 4, w, 2);
    });

    // Caras del lobo (6×6 texels clásicos de Minecraft: ojos blancos + pupila negra)
    const makeWolfFace = (mode) => makeTex(12, 12, (c, w, h) => {
        fillPixelNoise(c, w, h, ["#dedad2", "#d4cfc6", "#e7e4de", "#c7c1b7"], 13);
        // Frente superior moteada gris
        c.fillStyle = "#b6b0a6";
        c.fillRect(0, 0, 12, 3);
        c.fillStyle = "#c9c3b9";
        c.fillRect(2, 1, 8, 2);

        if (mode === "sleep") {
            // Ojos cerrados
            c.fillStyle = "#2b2624";
            c.fillRect(1, 5, 4, 2);
            c.fillRect(7, 5, 4, 2);
        } else if (mode === "happy" || mode === "eat") {
            // Ojos alegres ^ ^
            c.fillStyle = "#231e1c";
            c.fillRect(1, 6, 1, 1);
            c.fillRect(2, 5, 2, 1);
            c.fillRect(4, 6, 1, 1);
            c.fillRect(7, 6, 1, 1);
            c.fillRect(8, 5, 2, 1);
            c.fillRect(10, 6, 1, 1);
            // Rubor suave en mejillas
            c.fillStyle = "#dfa3a3";
            c.fillRect(0, 7, 2, 1);
            c.fillRect(10, 7, 2, 1);
        } else {
            // Ojos clásicos de lobo (blanco exterior, pupila negra interior)
            c.fillStyle = "#ffffff";
            c.fillRect(1, 4, 4, 2);
            c.fillRect(7, 4, 4, 2);
            c.fillStyle = "#191716";
            const pxOffset = mode === "curious" ? 0 : 0;
            c.fillRect(3 + pxOffset, 4, 2, 2);
            c.fillRect(7 + pxOffset, 4, 2, 2);
            // Cejas suaves en encourage
            if (mode === "encourage") {
                c.fillStyle = "#7a736b";
                c.fillRect(1, 3, 3, 1);
                c.fillRect(8, 3, 3, 1);
            }
        }
    });

    // Texturas del cofre de roble 16×16 estilo Minecraft
    const drawChestPlankBase = (c, w, h) => {
        // Marco exterior oscuro de madera
        c.fillStyle = "#2b1b0e";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#6e461f";
        c.fillRect(1, 1, w - 2, h - 2);
        // Panel interior de tablones cálidos de roble
        for (let y = 2; y < h - 2; y++) {
            for (let x = 2; x < w - 2; x++) {
                const n = hash2d(x, y, 211);
                c.fillStyle = n > 0.65 ? "#c2863e" : n > 0.25 ? "#b07632" : "#9c6427";
                c.fillRect(x, y, 1, 1);
            }
        }
        // Ranuras horizontales de tablones
        c.fillStyle = "#784c20";
        for (let y = 4; y < h - 2; y += 3) {
            c.fillRect(2, y, w - 4, 1);
        }
        // Bisel claro superior interior
        c.fillStyle = "#d4994e";
        c.fillRect(2, 2, w - 4, 1);
    };

    const chestSide = makeTex(16, 12, drawChestPlankBase);
    const chestLidTop = makeTex(16, 16, drawChestPlankBase);
    const chestLidSide = makeTex(16, 6, (c, w, h) => {
        c.fillStyle = "#2b1b0e";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#6e461f";
        c.fillRect(1, 1, w - 2, h - 2);
        for (let y = 2; y < h - 1; y++) {
            for (let x = 2; x < w - 2; x++) {
                const n = hash2d(x, y, 223);
                c.fillStyle = n > 0.5 ? "#c48840" : "#ad7330";
                c.fillRect(x, y, 1, 1);
            }
        }
        c.fillStyle = "#d99e52";
        c.fillRect(2, 1, w - 4, 1);
    });
    const chestInterior = makeTex(16, 16, (c, w, h) => {
        c.fillStyle = "#2a190d";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#452b15";
        c.fillRect(2, 2, w - 4, h - 4);
    });
    const latchMetal = makeTex(4, 6, (c, w, h) => {
        c.fillStyle = "#2b2b2b";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#cfd4d8";
        c.fillRect(1, 1, w - 2, h - 2);
        c.fillStyle = "#ffffff";
        c.fillRect(1, 1, w - 2, 1);
        c.fillStyle = "#7a8086";
        c.fillRect(1, h - 2, w - 2, 1);
    });
    const boneTex = makeTex(8, 4, (c, w, h) => {
        c.fillStyle = "#f2ece1";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#ffffff";
        c.fillRect(0, 0, w, 1);
        c.fillStyle = "#d4cbb9";
        c.fillRect(0, h - 1, w, 1);
    });
    const jawInnerTex = makeTex(4, 4, (c, w, h) => {
        c.fillStyle = "#522529";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#7a383e";
        c.fillRect(1, 1, 2, 2);
    });
    const tongueTex = makeTex(4, 4, (c, w, h) => {
        c.fillStyle = "#e86478";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#f78fa0";
        c.fillRect(1, 1, 2, 2);
    });

    // === Texturas del Zorro Vóxel, Bayas Dulces y Barril de Roble ===
    const FOX_ORANGE = ["#e37922", "#d66b18", "#ec872f", "#c95f12"];
    const FOX_DARK = ["#b85110", "#a6450c", "#c65c17"];
    const FOX_WHITE = ["#f7f3ec", "#ece6dc", "#ffffff"];
    const FOX_PAW = ["#2d2522", "#3b312d", "#221b19"];

    const foxFur = makeTex(8, 8, (c, w, h) => fillPixelNoise(c, w, h, FOX_ORANGE, 301));
    const foxBack = makeTex(8, 8, (c, w, h) => {
        fillPixelNoise(c, w, h, FOX_ORANGE, 307);
        c.fillStyle = "#b54f11";
        for (let y = 1; y < h - 1; y++) {
            for (let x = 2; x < w - 2; x++) {
                if (hash2d(x, y, 311) > 0.5) c.fillRect(x, y, 1, 1);
            }
        }
    });
    const foxBelly = makeTex(8, 8, (c, w, h) => fillPixelNoise(c, w, h, FOX_WHITE, 313));
    const foxPaw = makeTex(4, 8, (c, w, h) => {
        fillPixelNoise(c, w, h, FOX_ORANGE, 317);
        fillPixelNoise(c, w, h, FOX_PAW, 319);
        c.fillStyle = "#d96e1c";
        c.fillRect(0, 0, w, 3);
    });
    const foxEar = makeTex(4, 4, (c, w, h) => {
        fillPixelNoise(c, w, h, FOX_ORANGE, 323);
        c.fillStyle = "#2b2320";
        c.fillRect(0, 0, w, 2);
        c.fillStyle = "#f2d2c4";
        c.fillRect(1, 2, 2, 2);
    });
    const foxTail = makeTex(6, 10, (c, w, h) => {
        fillPixelNoise(c, w, h, FOX_ORANGE, 331);
        // Punta blanca icónica de la cola del zorro
        for (let y = h - 4; y < h; y++) {
            for (let x = 0; x < w; x++) {
                c.fillStyle = (y === h - 4 && (x === 0 || x === w - 1)) ? "#e37922" : "#f7f4ee";
                c.fillRect(x, y, 1, 1);
            }
        }
    });
    const foxSnoutFront = makeTex(6, 4, (c, w, h) => {
        fillPixelNoise(c, w, h, FOX_WHITE, 337);
        c.fillStyle = "#e37922";
        c.fillRect(0, 0, w, 2);
        c.fillStyle = "#1c1816";
        c.fillRect(1, 0, 4, 2);
        c.fillStyle = "#3c3430";
        c.fillRect(2, 0, 1, 1);
    });
    const foxSnoutSide = makeTex(6, 4, (c, w, h) => {
        fillPixelNoise(c, w, h, FOX_ORANGE, 341);
        c.fillStyle = "#f5efe6";
        c.fillRect(0, 2, w, 2);
    });

    const makeFoxFace = (mode) => makeTex(12, 10, (c, w, h) => {
        fillPixelNoise(c, w, h, FOX_ORANGE, 347);
        // Mejillas blancas características del zorro de Minecraft
        c.fillStyle = "#f5efe6";
        c.fillRect(0, 6, 4, 4);
        c.fillRect(8, 6, 4, 4);
        c.fillStyle = "#d46a18";
        c.fillRect(0, 0, w, 2);

        if (mode === "sleep") {
            c.fillStyle = "#231c19";
            c.fillRect(1, 5, 4, 2);
            c.fillRect(7, 5, 4, 2);
        } else if (mode === "happy" || mode === "eat") {
            c.fillStyle = "#231c19";
            c.fillRect(1, 5, 1, 1);
            c.fillRect(2, 4, 2, 1);
            c.fillRect(4, 5, 1, 1);
            c.fillRect(7, 5, 1, 1);
            c.fillRect(8, 4, 2, 1);
            c.fillRect(10, 5, 1, 1);
            c.fillStyle = "#f29ca8";
            c.fillRect(0, 6, 2, 1);
            c.fillRect(10, 6, 2, 1);
        } else {
            // Ojos clásicos de zorro (blanco exterior, pupila verde-oscura/negra interior)
            c.fillStyle = "#ffffff";
            c.fillRect(1, 4, 4, 2);
            c.fillRect(7, 4, 4, 2);
            c.fillStyle = "#1d261a";
            c.fillRect(3, 4, 2, 2);
            c.fillRect(7, 4, 2, 2);
            if (mode === "encourage") {
                c.fillStyle = "#7a3910";
                c.fillRect(1, 3, 3, 1);
                c.fillRect(8, 3, 3, 1);
            }
        }
    });

    // Bayas dulces 3D (rojo rubí + hojas verde bosque)
    const berryRedTex = makeTex(4, 4, (c, w, h) => {
        c.fillStyle = "#b81d38";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#e8304f";
        c.fillRect(0, 0, 3, 3);
        c.fillStyle = "#ff9bb0";
        c.fillRect(0, 0, 1, 1);
    });
    const berryLeafTex = makeTex(4, 4, (c, w, h) => {
        c.fillStyle = "#2f7a38";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#48a14c";
        c.fillRect(0, 0, 3, 2);
    });

    // Barril de roble 3D con aros metálicos oscuros
    const barrelSide = makeTex(16, 16, (c, w, h) => {
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const n = hash2d(x, y, 401);
                c.fillStyle = n > 0.65 ? "#a97442" : n > 0.25 ? "#926134" : "#7c5028";
                c.fillRect(x, y, 1, 1);
            }
        }
        // Duelas verticales
        c.fillStyle = "#5c391b";
        for (let x = 0; x < w; x += 4) c.fillRect(x, 0, 1, h);
        // Dos aros metálicos oscuros
        c.fillStyle = "#3c3f44";
        c.fillRect(0, 3, w, 2);
        c.fillRect(0, 11, w, 2);
        c.fillStyle = "#676c75";
        c.fillRect(0, 3, w, 1);
        c.fillRect(0, 11, w, 1);
        // Borde exterior oscuro
        c.fillStyle = "#2b1b0e";
        c.fillRect(0, 0, w, 1);
        c.fillRect(0, h - 1, w, 1);
    });
    const barrelTop = makeTex(16, 16, (c, w, h) => {
        c.fillStyle = "#2b1b0e";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#7a4e26";
        c.fillRect(1, 1, w - 2, h - 2);
        for (let y = 2; y < h - 2; y++) {
            for (let x = 2; x < w - 2; x++) {
                c.fillStyle = hash2d(x, y, 409) > 0.5 ? "#ad7845" : "#966436";
                c.fillRect(x, y, 1, 1);
            }
        }
        c.fillStyle = "#5c391b";
        c.fillRect(2, 6, w - 4, 1);
        c.fillRect(2, 10, w - 4, 1);
        // Tirador metálico de la tapa
        c.fillStyle = "#2e3136";
        c.fillRect(6, 7, 4, 2);
        c.fillStyle = "#9da4ad";
        c.fillRect(7, 7, 2, 1);
    });

    cachedTextures = {
        furLight,
        furBack,
        furBelly,
        furMane,
        furPaw,
        furEarFront,
        furTail,
        collarTex,
        snoutFront,
        snoutSide,
        faceIdle: makeWolfFace("idle"),
        faceCurious: makeWolfFace("curious"),
        faceHappy: makeWolfFace("happy"),
        faceSleep: makeWolfFace("sleep"),
        faceEncourage: makeWolfFace("encourage"),
        faceEat: makeWolfFace("eat"),
        chestSide,
        chestLidTop,
        chestLidSide,
        chestInterior,
        latchMetal,
        boneTex,
        jawInnerTex,
        tongueTex,
        foxFur,
        foxBack,
        foxBelly,
        foxPaw,
        foxEar,
        foxTail,
        foxSnoutFront,
        foxSnoutSide,
        foxFaceIdle: makeFoxFace("idle"),
        foxFaceCurious: makeFoxFace("curious"),
        foxFaceHappy: makeFoxFace("happy"),
        foxFaceSleep: makeFoxFace("sleep"),
        foxFaceEncourage: makeFoxFace("encourage"),
        foxFaceEat: makeFoxFace("eat"),
        berryRedTex,
        berryLeafTex,
        barrelSide,
        barrelTop
    };
    return cachedTextures;
}

// === Matemáticas 3D (matrices 4x4 afines) ===
function matIdentity() {
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

function matMul(a, b) {
    const o = new Array(16);
    for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
            o[r * 4 + c] =
                a[r * 4 + 0] * b[0 * 4 + c] +
                a[r * 4 + 1] * b[1 * 4 + c] +
                a[r * 4 + 2] * b[2 * 4 + c] +
                a[r * 4 + 3] * b[3 * 4 + c];
        }
    }
    return o;
}

function matTranslate(x, y, z) {
    return [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1];
}

function matRotX(rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1];
}

function matRotY(rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1];
}

function matRotZ(rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

function transformPoint(m, x, y, z) {
    return {
        x: m[0] * x + m[1] * y + m[2] * z + m[3],
        y: m[4] * x + m[5] * y + m[6] * z + m[7],
        z: m[8] * x + m[9] * y + m[10] * z + m[11]
    };
}

// Empuja las 6 caras de una caja 3D centrada en [ox, oy, oz] de tamaño [sx, sy, sz]
// Sistema de coordenadas: +X derecha, +Y arriba, +Z hacia el frente (cámara)
function pushBox(faces, worldMat, { x = 0, y = 0, z = 0, w = 1, h = 1, d = 1, textures = {} }) {
    const x0 = x - w / 2, x1 = x + w / 2;
    const y0 = y - h / 2, y1 = y + h / 2;
    const z0 = z - d / 2, z1 = z + d / 2;

    const verts = [
        transformPoint(worldMat, x0, y1, z1), // 0: front-top-left
        transformPoint(worldMat, x1, y1, z1), // 1: front-top-right
        transformPoint(worldMat, x1, y0, z1), // 2: front-bot-right
        transformPoint(worldMat, x0, y0, z1), // 3: front-bot-left
        transformPoint(worldMat, x0, y1, z0), // 4: back-top-left
        transformPoint(worldMat, x1, y1, z0), // 5: back-top-right
        transformPoint(worldMat, x1, y0, z0), // 6: back-bot-right
        transformPoint(worldMat, x0, y0, z0)  // 7: back-bot-left
    ];

    const fallback = textures.all || textures.side || textures.front;
    const defs = [
        { idx: [0, 1, 2, 3], tex: textures.front || fallback, shade: 0.04 },  // +Z front
        { idx: [5, 4, 7, 6], tex: textures.back || fallback, shade: 0.24 },   // -Z back
        { idx: [1, 5, 6, 2], tex: textures.right || textures.side || fallback, shade: 0.14 }, // +X right
        { idx: [4, 0, 3, 7], tex: textures.left || textures.side || fallback, shade: 0.2 },   // -X left
        { idx: [4, 5, 1, 0], tex: textures.top || fallback, shade: -0.06 },   // +Y top (iluminado)
        { idx: [3, 2, 6, 7], tex: textures.bottom || fallback, shade: 0.32 }  // -Y bottom
    ];

    for (const def of defs) {
        const p0 = verts[def.idx[0]];
        const p1 = verts[def.idx[1]];
        const p2 = verts[def.idx[2]];
        const p3 = verts[def.idx[3]];
        // Culling en espacio de pantalla (Y invertido al proyectar -> normal > 0 apunta a cámara)
        const cross = (p1.x - p0.x) * (p3.y - p0.y) - (p1.y - p0.y) * (p3.x - p0.x);
        if (cross >= 0) continue;
        const depth = (p0.z + p1.z + p2.z + p3.z) * 0.25;
        faces.push({ p0, p1, p2, p3, tex: def.tex, shade: def.shade, depth });
    }
}

// Dibuja todas las caras ordenadas por profundidad usando mapeo afín exacto (proyección ortográfica)
function drawFaces(ctx, faces, centerX, centerY, scale) {
    faces.sort((a, b) => a.depth - b.depth);

    const proj = (p) => ({
        x: centerX + p.x * scale,
        y: centerY - p.y * scale
    });

    for (const f of faces) {
        if (!f.tex) continue;
        const s0 = proj(f.p0);
        const s1 = proj(f.p1);
        const s2 = proj(f.p2);
        const s3 = proj(f.p3);

        const tw = f.tex.width;
        const th = f.tex.height;
        const a = (s1.x - s0.x) / tw;
        const b = (s1.y - s0.y) / tw;
        const c = (s3.x - s0.x) / th;
        const d = (s3.y - s0.y) / th;

        ctx.save();
        // Leve expansión de 0.35px evita micro-costuras subpíxel entre caras adyacentes
        ctx.setTransform(a, b, c, d, s0.x, s0.y);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(f.tex, 0, 0);

        if (f.shade > 0) {
            ctx.fillStyle = `rgba(14, 18, 28, ${f.shade.toFixed(2)})`;
            ctx.fillRect(0, 0, tw, th);
        } else if (f.shade < 0) {
            ctx.fillStyle = `rgba(255, 252, 238, ${Math.abs(f.shade).toFixed(2)})`;
            ctx.fillRect(0, 0, tw, th);
        }
        ctx.restore();

        // Perfil sutil de borde de bloque para lectura nítida sobre cualquier fondo
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.lineTo(s2.x, s2.y);
        ctx.lineTo(s3.x, s3.y);
        ctx.closePath();
        ctx.strokeStyle = "rgba(24, 19, 15, 0.24)";
        ctx.lineWidth = 0.85;
        ctx.stroke();
        ctx.restore();
    }
}

// Modelo 3D compartido del hueso vóxel (con 3 niveles reales de mordida)
function pushVoxelBone(faces, boneMat, tex, biteLevel = 0, scale = 1) {
    const s = scale;
    if (biteLevel >= 3) return;
    if (biteLevel === 0) {
        // Hueso completo: eje central + 4 nudillos en extremos
        pushBox(faces, boneMat, { w: 6.2 * s, h: 1.5 * s, d: 1.5 * s, textures: { all: tex.boneTex } });
        pushBox(faces, boneMat, { x: -3.2 * s, y: 0.7 * s, w: 1.7 * s, h: 1.6 * s, d: 1.7 * s, textures: { all: tex.boneTex } });
        pushBox(faces, boneMat, { x: -3.2 * s, y: -0.7 * s, w: 1.7 * s, h: 1.6 * s, d: 1.7 * s, textures: { all: tex.boneTex } });
        pushBox(faces, boneMat, { x: 3.2 * s, y: 0.7 * s, w: 1.7 * s, h: 1.6 * s, d: 1.7 * s, textures: { all: tex.boneTex } });
        pushBox(faces, boneMat, { x: 3.2 * s, y: -0.7 * s, w: 1.7 * s, h: 1.6 * s, d: 1.7 * s, textures: { all: tex.boneTex } });
    } else if (biteLevel === 1) {
        // Primera mordida: falta el extremo derecho, queda el eje medio + extremo izquierdo
        pushBox(faces, boneMat, { x: -0.8 * s, w: 4.4 * s, h: 1.5 * s, d: 1.5 * s, textures: { all: tex.boneTex } });
        pushBox(faces, boneMat, { x: -3.0 * s, y: 0.7 * s, w: 1.7 * s, h: 1.6 * s, d: 1.7 * s, textures: { all: tex.boneTex } });
        pushBox(faces, boneMat, { x: -3.0 * s, y: -0.7 * s, w: 1.7 * s, h: 1.6 * s, d: 1.7 * s, textures: { all: tex.boneTex } });
    } else {
        // Segunda mordida: solo queda el trocito final del nudillo
        pushBox(faces, boneMat, { x: -0.4 * s, w: 2.0 * s, h: 1.4 * s, d: 1.4 * s, textures: { all: tex.boneTex } });
        pushBox(faces, boneMat, { x: -1.3 * s, y: 0.55 * s, w: 1.5 * s, h: 1.4 * s, d: 1.5 * s, textures: { all: tex.boneTex } });
        pushBox(faces, boneMat, { x: -1.3 * s, y: -0.55 * s, w: 1.5 * s, h: 1.4 * s, d: 1.5 * s, textures: { all: tex.boneTex } });
    }
}

// === Renderizador del HUESO 3D vóxel independiente (arrastre, caída y rebote) ===
export function drawVoxelBone(ctx, width, height, {
    rotX = 0.42,
    rotY = -0.52,
    rotZ = -0.45,
    biteLevel = 0
} = {}) {
    const tex = getTextures();
    ctx.clearRect(0, 0, width, height);

    const mat = matMul(
        matRotX(rotX),
        matMul(matRotY(rotY), matRotZ(rotZ))
    );
    const faces = [];
    pushVoxelBone(faces, mat, tex, biteLevel, 1.0);
    const scale = Math.min(width, height) / 11.2;
    drawFaces(ctx, faces, width * 0.5, height * 0.52, scale);
}

// === Renderizador del LOBO 3D vóxel articulado ===
export function drawVoxelWolf(ctx, width, height, {
    pose = "stand",       // "stand" | "sit" | "lie"
    face = "idle",        // "idle" | "curious" | "happy" | "encourage" | "sleep" | "eat" | "pant"
    facing = 1,           // 1 derecha, -1 izquierda
    walkPhase = 0,        // radianes del ciclo de caminata
    isWalking = false,
    tailWag = 0,          // ángulo lateral cola
    tailLift = 0.25,      // elevación vertical cola (-0.3 baja .. +0.9 alta feliz)
    headYaw = 0,          // giro mirada izquierda/derecha
    headPitch = 0,        // cabeceo arriba/abajo
    headRoll = 0,         // ladeo curioso de cabeza estilo Minecraft
    shakeRoll = 0,        // sacudida axial estilo lobo saliendo del agua
    scratchPhase = 0,     // rascado pata trasera
    isScratching = false,
    chewPhase = 0,        // masticar hueso
    isEating = false,
    eatProgress = 0,      // 0..1 avance realista de las 3 mordidas
    biteLevel = 0,        // 0 | 1 | 2 | 3
    pantPhase = 0,        // jadeo lengua
    isPanting = false,
    isBlinking = false,
    breathPhase = 0
} = {}) {
    const tex = getTextures();
    ctx.clearRect(0, 0, width, height);

    // Cámara 3/4 siempre viendo el frente del lobo:
    // +0.62 rad -> cabeza hacia la derecha (+X) y frente visible
    // -0.62 rad -> cabeza hacia la izquierda (-X) y frente visible (nunca muestra la espalda)
    const yaw = facing >= 0 ? 0.62 : -0.62;
    const cam = matMul(matRotX(0.32), matRotY(yaw));
    const faces = [];

    const faceTex = isBlinking && face === "idle"
        ? tex.faceSleep
        : face === "happy" ? tex.faceHappy
        : face === "eat" ? tex.faceEat
        : face === "sleep" ? tex.faceSleep
        : face === "curious" ? tex.faceCurious
        : face === "encourage" ? tex.faceEncourage
        : tex.faceIdle;

    // Cinemática según postura real de Minecraft:
    // - stand: torso horizontal, 4 patas verticales
    // - sit: torso trasero inclinado -44° hacia atrás, patas traseras planas al frente, delanteras rectas
    // - lie: cuerpo abajo descansando plano en el suelo, patas estiradas
    const breath = Math.sin(breathPhase) * 0.14;
    const isSit = pose === "sit";
    const isLie = pose === "lie";

    const rootY = isLie ? -4.2 : isSit ? -1.4 : -0.8;
    const rootMat = matMul(cam, matTranslate(0, rootY + breath, 0));

    // Sacudida con desfase por segmento (torso -> melena -> cabeza)
    const torsoRoll = shakeRoll * 0.65;
    const maneRoll = shakeRoll * 0.9;
    const headShakeRoll = shakeRoll * 1.15;

    // --- Torso trasero (6×6×8) ---
    const torsoPitch = isSit ? -0.74 : 0;
    const torsoY = isSit ? 1.5 : 4.2;
    const torsoZ = isSit ? -2.2 : -2.6;
    const torsoMat = matMul(
        matMul(rootMat, matTranslate(0, torsoY, torsoZ)),
        matMul(matRotX(torsoPitch), matRotZ(torsoRoll))
    );
    pushBox(faces, torsoMat, {
        w: 6, h: 6, d: 8.2,
        textures: { top: tex.furBack, bottom: tex.furBelly, side: tex.furLight, front: tex.furLight, back: tex.furBack }
    });

    // --- Cola articulada (pivota en la parte trasera del torso) ---
    // Ángulo positivo proyecta la cola hacia atrás (-Z) y arriba (+Y):
    // baja/relajada si duerme (~0.9 rad), media al caminar (~1.35 rad), levantada orgullosa si está feliz (~1.95 rad)
    const baseTailPitch = isLie ? 0.95 : isSit ? 1.35 + tailLift * 0.55 : 1.15 + tailLift * 0.85;
    const tailAnchor = matMul(torsoMat, matTranslate(0, 1.8, -4.1));
    const tailMat = matMul(
        matMul(tailAnchor, matRotY(tailWag)),
        matRotX(baseTailPitch)
    );
    pushBox(faces, tailMat, {
        y: -3.5, w: 2.2, h: 7.8, d: 2.2,
        textures: { all: tex.furTail, top: tex.furBack }
    });

    // --- Cinemática realista de alimentación (agacharse al hueso en el suelo, morder y masticar) ---
    let eatDip = 0;      // 0 = erguido masticando, 1 = hocico abajo mordiendo el hueso en el suelo
    let jawOpen = 0;     // 0 = mandíbula cerrada, 1 = boca abierta al morder/masticar
    let boneNudge = 0;   // vibración del hueso al morderlo
    const showGroundBone = isEating && eatProgress < 0.94 && biteLevel < 3;
    if (isEating) {
        // 3 ciclos de mordida dentro de eatProgress (0..0.94)
        const cyclePos = (eatProgress * 3) % 1;
        if (eatProgress < 0.94) {
            if (cyclePos < 0.36) {
                // Fase de agacharse y morder el hueso en el suelo
                const t = cyclePos / 0.36;
                eatDip = Math.sin(t * Math.PI);
                jawOpen = t < 0.55 ? Math.sin((t / 0.55) * Math.PI) * 0.95 : 0.1;
                boneNudge = t > 0.4 && t < 0.72 ? Math.sin(t * 28) * 0.45 : 0;
            } else {
                // Fase de levantar un poco la cabeza y masticar rítmicamente
                const chewT = (cyclePos - 0.36) / 0.64;
                eatDip = 0.22;
                jawOpen = Math.abs(Math.sin(chewT * Math.PI * 3)) * 0.55;
            }
        }
    }

    // --- Melena / pecho peludo (8×6.4×6) ---
    const manePitch = isEating ? 0.18 + eatDip * 0.24 : isSit ? -0.32 : 0;
    const maneY = isEating ? 4.1 - eatDip * 0.6 : isSit ? 4.8 : 4.6;
    const maneZ = isEating ? 2.4 + eatDip * 0.8 : isSit ? 1.8 : 3.2;
    const maneMat = matMul(
        matMul(rootMat, matTranslate(0, maneY, maneZ)),
        matMul(matRotX(manePitch), matRotZ(maneRoll))
    );
    pushBox(faces, maneMat, {
        w: 7.8, h: 6.6, d: 5.8,
        textures: { top: tex.furBack, bottom: tex.furBelly, front: tex.furMane, back: tex.furMane, side: tex.furMane }
    });

    // --- Collar rojo domesticado alrededor del cuello ---
    const collarMat = matMul(maneMat, matTranslate(0, 0.2, 2.7));
    pushBox(faces, collarMat, {
        w: 8.1, h: 6.8, d: 1.4,
        textures: { all: tex.collarTex }
    });

    // --- Cabeza (6×6×5) + Orejas + Hocico con mandíbula animable ---
    const headBaseY = isEating ? 6.0 - eatDip * 3.1 : isLie ? 4.8 : isSit ? 7.6 : 5.4;
    const headBaseZ = isEating ? 6.0 + eatDip * 1.4 : isLie ? 6.6 : isSit ? 4.8 : 7.6;
    const eatHeadPitch = isEating ? 0.24 + eatDip * 0.58 : 0;
    const headMat = matMul(
        matMul(rootMat, matTranslate(0, headBaseY, headBaseZ)),
        matMul(
            matRotY(isEating ? 0 : headYaw),
            matMul(matRotX((isEating ? eatHeadPitch : headPitch) + (isLie ? 0.14 : 0)), matRotZ(headRoll + headShakeRoll))
        )
    );
    pushBox(faces, headMat, {
        w: 6.2, h: 6.2, d: 5.2,
        textures: { front: faceTex, top: tex.furBack, back: tex.furBack, bottom: tex.furBelly, side: tex.furLight }
    });

    // Orejas cuadradas (2×2×1)
    pushBox(faces, headMat, {
        x: -2.0, y: 4.0, z: -0.6, w: 2.0, h: 2.2, d: 1.2,
        textures: { front: tex.furEarFront, all: tex.furBack }
    });
    pushBox(faces, headMat, {
        x: 2.0, y: 4.0, z: -0.6, w: 2.0, h: 2.2, d: 1.2,
        textures: { front: tex.furEarFront, all: tex.furBack }
    });

    // Hocico superior (con nariz oscura)
    pushBox(faces, headMat, {
        x: 0, y: -1.0, z: 4.2, w: 3.2, h: 2.1, d: 3.6,
        textures: { front: tex.snoutFront, top: tex.furLight, bottom: tex.jawInnerTex, side: tex.snoutSide, back: tex.furLight }
    });

    // Mandíbula inferior articulada (se abre y cierra al masticar el hueso)
    const jawPivot = matMul(headMat, matTranslate(0, -2.0, 2.5));
    const jawMat = matMul(jawPivot, matRotX(jawOpen * 0.48));
    pushBox(faces, jawMat, {
        x: 0, y: -0.45, z: 1.6, w: 2.9, h: 1.0, d: 3.2,
        textures: { top: tex.jawInnerTex, bottom: tex.furBelly, front: tex.snoutSide, side: tex.snoutSide, back: tex.furBelly }
    });

    // Lengua jadeando o lamiéndose al terminar de comer
    if (isPanting || face === "happy" || (isEating && eatProgress >= 0.9)) {
        const tongueDrop = isPanting ? Math.abs(Math.sin(pantPhase)) * 0.7 : 0.3;
        pushBox(faces, jawMat, {
            x: 0, y: -0.4 - tongueDrop, z: 2.5, w: 1.4, h: 1.5 + tongueDrop, d: 0.7,
            textures: { all: tex.tongueTex }
        });
    }

    // Hueso 3D apoyado EN EL SUELO entre las patas delanteras (no flotando pegado a la nariz)
    if (showGroundBone) {
        const groundBoneMat = matMul(
            matMul(rootMat, matTranslate(boneNudge * 0.4, -3.1, 7.6)),
            matMul(matRotY(0.18 + boneNudge * 0.12), matRotX(Math.PI * 0.5))
        );
        pushVoxelBone(faces, groundBoneMat, tex, biteLevel, 0.95);
    }

    // --- 4 Patas independientes (2×7.5×2) ---
    const swing = isWalking ? Math.sin(walkPhase) * 0.68 : 0;

    const addLeg = (lx, ly, lz, rotX, rotZ = 0) => {
        const legMat = matMul(
            matMul(rootMat, matTranslate(lx, ly, lz)),
            matMul(matRotX(rotX), matRotZ(rotZ))
        );
        pushBox(faces, legMat, {
            y: -3.6, w: 2.1, h: 7.4, d: 2.1,
            textures: { all: tex.furPaw, top: tex.furBack }
        });
    };

    if (isLie) {
        // Patas delanteras estiradas al frente y traseras recogidas
        addLeg(-2.1, 2.2, 4.4, -1.35, -0.08);
        addLeg(2.1, 2.2, 4.4, -1.35, 0.08);
        addLeg(-2.0, 2.0, -4.6, 1.32, -0.08);
        addLeg(2.0, 2.0, -4.6, 1.32, 0.08);
    } else if (isSit) {
        // Postura sentada icónica: delanteras verticales apoyadas, traseras planas hacia adelante
        addLeg(-2.2, 3.2, 3.4, -0.18);
        addLeg(2.2, 3.2, 3.4, -0.18);
        const scratchKick = isScratching ? -1.45 - Math.sin(scratchPhase) * 0.45 : -1.42;
        addLeg(-2.1, -0.6, -2.6, scratchKick, isScratching ? 0.35 : 0);
        addLeg(2.1, -0.6, -2.6, -1.42);
    } else {
        // Caminata o espera en pie
        addLeg(-2.1, 2.2, 3.8, swing);
        addLeg(2.1, 2.2, 3.8, -swing);
        addLeg(-2.1, 2.2, -4.8, -swing);
        addLeg(2.1, 2.2, -4.8, swing);
    }

    const scale = Math.min(width / 26, height / 22);
    drawFaces(ctx, faces, width * 0.5, height * 0.64, scale);
}

// === Renderizador del COFRE DE ROBLE 3D vóxel (con tapa articulada y huesos dentro) ===
export function drawVoxelChest(ctx, width, height, {
    count = 0,
    openAmount = 0 // 0 cerrado .. 1 abierto (~42°)
} = {}) {
    const tex = getTextures();
    ctx.clearRect(0, 0, width, height);

    const cam = matMul(matRotX(0.42), matRotY(-0.56));
    const faces = [];

    // Base del cofre (14×9.5×14)
    const baseMat = matMul(cam, matTranslate(0, -1.8, 0));
    pushBox(faces, baseMat, {
        w: 14, h: 9.5, d: 14,
        textures: { top: tex.chestInterior, bottom: tex.chestSide, side: tex.chestSide, front: tex.chestSide, back: tex.chestSide }
    });

    // Huesos 3D visibles asomando del interior según la cantidad real (0, 1, 2, 3)
    const visible = Math.max(0, Math.min(3, Math.floor(count)));
    const boneOffsets = [
        { x: -3.2, y: 5.4, z: 1.0, rz: 0.35, ry: 0.3 },
        { x: 3.0, y: 5.6, z: -0.6, rz: -0.42, ry: -0.2 },
        { x: 0.0, y: 6.2, z: 1.6, rz: 0.12, ry: 0.55 }
    ];
    for (let i = 0; i < visible; i++) {
        const bo = boneOffsets[i];
        const bMat = matMul(
            matMul(baseMat, matTranslate(bo.x, bo.y, bo.z)),
            matMul(matRotY(bo.ry), matRotZ(bo.rz))
        );
        pushVoxelBone(faces, bMat, tex, 0, 0.88);
    }

    // Tapa 3D con bisagra real en el borde superior trasero (z = -7, y = +4.75)
    const lidAngle = -Math.max(0, Math.min(1, openAmount)) * 0.72;
    const hingeMat = matMul(
        matMul(baseMat, matTranslate(0, 4.75, -7)),
        matRotX(lidAngle)
    );
    const lidMat = matMul(hingeMat, matTranslate(0, 2.4, 7));
    pushBox(faces, lidMat, {
        w: 14, h: 4.8, d: 14,
        textures: { top: tex.chestLidTop, bottom: tex.chestInterior, front: tex.chestLidSide, back: tex.chestLidSide, side: tex.chestLidSide }
    });

    // Cierre metálico 3D sobresaliendo en el frente de la tapa
    pushBox(faces, lidMat, {
        x: 0, y: -2.0, z: 7.4, w: 2.4, h: 3.8, d: 1.2,
        textures: { all: tex.latchMetal }
    });

    const scale = Math.min(width, height) / 25.5;
    drawFaces(ctx, faces, width * 0.5, height * 0.56, scale);
}

// === Modelo 3D compartido de BAYAS DULCES vóxel (3 niveles de mordida) ===
function pushVoxelBerries(faces, mat, tex, biteLevel = 0, scale = 1) {
    if (biteLevel >= 3) return;
    const s = scale;
    // Ramita y hojas verdes
    pushBox(faces, mat, { x: 0, y: 1.6 * s, z: 0, w: 0.9 * s, h: 2.6 * s, d: 0.9 * s, textures: { all: tex.berryLeafTex } });
    pushBox(faces, mat, { x: -1.4 * s, y: 1.9 * s, z: 0.4 * s, w: 2.2 * s, h: 1.0 * s, d: 1.5 * s, textures: { all: tex.berryLeafTex } });
    pushBox(faces, mat, { x: 1.4 * s, y: 1.7 * s, z: -0.3 * s, w: 2.0 * s, h: 1.0 * s, d: 1.4 * s, textures: { all: tex.berryLeafTex } });
    // Bayas rubí (3 -> 2 -> 1 según mordidas)
    pushBox(faces, mat, { x: -1.1 * s, y: -0.3 * s, z: 0.7 * s, w: 2.2 * s, h: 2.2 * s, d: 2.2 * s, textures: { all: tex.berryRedTex } });
    if (biteLevel < 2) {
        pushBox(faces, mat, { x: 1.2 * s, y: -0.5 * s, z: 0.3 * s, w: 2.2 * s, h: 2.2 * s, d: 2.2 * s, textures: { all: tex.berryRedTex } });
    }
    if (biteLevel < 1) {
        pushBox(faces, mat, { x: 0.1 * s, y: -1.6 * s, z: -0.8 * s, w: 2.1 * s, h: 2.1 * s, d: 2.1 * s, textures: { all: tex.berryRedTex } });
    }
}

export function drawVoxelBerries(ctx, width, height, {
    rotX = 0.38,
    rotY = -0.45,
    rotZ = -0.15,
    biteLevel = 0
} = {}) {
    const tex = getTextures();
    ctx.clearRect(0, 0, width, height);
    const mat = matMul(matRotX(rotX), matMul(matRotY(rotY), matRotZ(rotZ)));
    const faces = [];
    pushVoxelBerries(faces, mat, tex, biteLevel, 1.08);
    const scale = Math.min(width, height) / 9.2;
    drawFaces(ctx, faces, width * 0.5, height * 0.52, scale);
}

// === Renderizador del ZORRO 3D vóxel articulado (con pose icónica acurrucada al dormir) ===
export function drawVoxelFox(ctx, width, height, {
    pose = "stand",
    face = "idle",
    facing = 1,
    walkPhase = 0,
    isWalking = false,
    tailWag = 0,
    tailLift = 0.25,
    headYaw = 0,
    headPitch = 0,
    headRoll = 0,
    shakeRoll = 0,
    scratchPhase = 0,
    isScratching = false,
    isEating = false,
    eatProgress = 0,
    biteLevel = 0,
    pantPhase = 0,
    isPanting = false,
    isBlinking = false,
    breathPhase = 0
} = {}) {
    const tex = getTextures();
    ctx.clearRect(0, 0, width, height);

    const yaw = facing >= 0 ? 0.62 : -0.62;
    const cam = matMul(matRotX(0.32), matRotY(yaw));
    const faces = [];

    const faceTex = isBlinking && face === "idle"
        ? tex.foxFaceSleep
        : face === "happy" ? tex.foxFaceHappy
        : face === "eat" ? tex.foxFaceEat
        : face === "sleep" ? tex.foxFaceSleep
        : face === "curious" ? tex.foxFaceCurious
        : face === "encourage" ? tex.foxFaceEncourage
        : tex.foxFaceIdle;

    const breath = Math.sin(breathPhase) * 0.14;
    const isSit = pose === "sit";
    const isLie = pose === "lie";

    // Pose icónica de Minecraft: zorro hecho bolita acurrucado con la cola esponjosa rodeando su hocico
    if (isLie) {
        const sleepMat = matMul(cam, matTranslate(0, -4.4 + breath, 0));
        // Cuerpo acurrucado en curva
        pushBox(faces, matMul(sleepMat, matRotY(0.35)), {
            x: -1.0, y: 2.8, z: -1.2, w: 6.2, h: 5.2, d: 9.2,
            textures: { top: tex.foxBack, bottom: tex.foxBelly, side: tex.foxFur, front: tex.foxFur, back: tex.foxBack }
        });
        // Cola esponjosa rodeando el frente
        const curledTail = matMul(matMul(sleepMat, matTranslate(1.8, 2.5, 4.2)), matRotY(-1.15));
        pushBox(faces, curledTail, {
            w: 3.6, h: 4.0, d: 8.2,
            textures: { all: tex.foxTail, top: tex.foxTail }
        });
        // Cabeza apoyada dulcemente sobre el costado con ojos cerrados
        const curledHead = matMul(matMul(sleepMat, matTranslate(2.4, 4.0, 0.2)), matMul(matRotY(-0.95), matRotX(0.18)));
        pushBox(faces, curledHead, {
            w: 6.4, h: 5.2, d: 5.4,
            textures: { front: tex.foxFaceSleep, top: tex.foxBack, back: tex.foxBack, bottom: tex.foxBelly, side: tex.foxFur }
        });
        // Orejas del zorro dormido
        pushBox(faces, curledHead, { x: -2.2, y: 3.3, z: -0.4, w: 2.0, h: 2.2, d: 1.2, textures: { front: tex.foxEar, all: tex.foxBack } });
        pushBox(faces, curledHead, { x: 2.2, y: 3.3, z: -0.4, w: 2.0, h: 2.2, d: 1.2, textures: { front: tex.foxEar, all: tex.foxBack } });
        pushBox(faces, curledHead, { x: 0, y: -1.1, z: 3.9, w: 3.2, h: 2.1, d: 3.0, textures: { front: tex.foxSnoutFront, top: tex.foxFur, bottom: tex.foxBelly, side: tex.foxSnoutSide } });

        const scale = Math.min(width / 25, height / 21);
        drawFaces(ctx, faces, width * 0.5, height * 0.66, scale);
        return;
    }

    const rootY = isSit ? -1.4 : -1.0;
    const rootMat = matMul(cam, matTranslate(0, rootY + breath, 0));
    const torsoRoll = shakeRoll * 0.65;
    const headShakeRoll = shakeRoll * 1.15;

    // Torso ágil y esbelto del zorro (5.6×5.4×10.4)
    const torsoPitch = isSit ? -0.72 : 0;
    const torsoY = isSit ? 1.8 : 4.1;
    const torsoZ = isSit ? -1.5 : -0.6;
    const torsoMat = matMul(
        matMul(rootMat, matTranslate(0, torsoY, torsoZ)),
        matMul(matRotX(torsoPitch), matRotZ(torsoRoll))
    );
    pushBox(faces, torsoMat, {
        w: 5.8, h: 5.4, d: 10.4,
        textures: { top: tex.foxBack, bottom: tex.foxBelly, side: tex.foxFur, front: tex.foxBelly, back: tex.foxBack }
    });

    // Cola grande y esponjosa con punta blanca
    const baseTailPitch = isSit ? 1.38 + tailLift * 0.42 : 1.35 + tailLift * 0.55;
    const tailAnchor = matMul(torsoMat, matTranslate(0, 0.8, -5.1));
    const tailMat = matMul(matMul(tailAnchor, matRotY(tailWag)), matRotX(baseTailPitch));
    pushBox(faces, tailMat, {
        y: -4.2, w: 3.4, h: 8.8, d: 3.4,
        textures: { all: tex.foxTail, top: tex.foxBack }
    });

    // Cinemática de alimentación con bayas dulces en el suelo
    let eatDip = 0;
    let jawOpen = 0;
    let berryNudge = 0;
    const showGroundTreat = isEating && eatProgress < 0.94 && biteLevel < 3;
    if (isEating) {
        const cyclePos = (eatProgress * 3) % 1;
        if (eatProgress < 0.94) {
            if (cyclePos < 0.36) {
                const t = cyclePos / 0.36;
                eatDip = Math.sin(t * Math.PI);
                jawOpen = t < 0.55 ? Math.sin((t / 0.55) * Math.PI) * 0.9 : 0.1;
                berryNudge = t > 0.4 && t < 0.72 ? Math.sin(t * 28) * 0.4 : 0;
            } else {
                const chewT = (cyclePos - 0.36) / 0.64;
                eatDip = 0.22;
                jawOpen = Math.abs(Math.sin(chewT * Math.PI * 3)) * 0.5;
            }
        }
    }

    // Cabeza ancha característica del zorro (6.8×5.2×5.2) + orejas puntiagudas + hocico fino
    const headBaseY = isEating ? 5.6 - eatDip * 3.0 : isSit ? 7.2 : 5.1;
    const headBaseZ = isEating ? 5.6 + eatDip * 1.3 : isSit ? 4.4 : 6.8;
    const eatHeadPitch = isEating ? 0.26 + eatDip * 0.56 : 0;
    const headMat = matMul(
        matMul(rootMat, matTranslate(0, headBaseY, headBaseZ)),
        matMul(
            matRotY(isEating ? 0 : headYaw),
            matMul(matRotX(isEating ? eatHeadPitch : headPitch), matRotZ(headRoll + headShakeRoll))
        )
    );
    pushBox(faces, headMat, {
        w: 6.8, h: 5.2, d: 5.4,
        textures: { front: faceTex, top: tex.foxBack, back: tex.foxBack, bottom: tex.foxBelly, side: tex.foxFur }
    });
    // Orejas triangulares/bloqueadas con punta negra
    pushBox(faces, headMat, { x: -2.3, y: 3.5, z: -0.4, w: 2.0, h: 2.4, d: 1.2, textures: { front: tex.foxEar, all: tex.foxBack } });
    pushBox(faces, headMat, { x: 2.3, y: 3.5, z: -0.4, w: 2.0, h: 2.4, d: 1.2, textures: { front: tex.foxEar, all: tex.foxBack } });

    // Hocico fino con nariz negra y mandíbula blanca inferior
    pushBox(faces, headMat, {
        x: 0, y: -0.8, z: 4.1, w: 3.1, h: 1.8, d: 3.4,
        textures: { front: tex.foxSnoutFront, top: tex.foxFur, bottom: tex.jawInnerTex, side: tex.foxSnoutSide, back: tex.foxFur }
    });
    const jawPivot = matMul(headMat, matTranslate(0, -1.7, 2.4));
    const jawMat = matMul(jawPivot, matRotX(jawOpen * 0.45));
    pushBox(faces, jawMat, {
        x: 0, y: -0.4, z: 1.5, w: 2.7, h: 0.9, d: 3.0,
        textures: { top: tex.jawInnerTex, bottom: tex.foxBelly, front: tex.foxBelly, side: tex.foxBelly, back: tex.foxBelly }
    });
    if (isPanting || face === "happy") {
        const tongueDrop = isPanting ? Math.abs(Math.sin(pantPhase)) * 0.55 : 0.25;
        pushBox(faces, jawMat, { x: 0, y: -0.35 - tongueDrop, z: 2.3, w: 1.2, h: 1.2 + tongueDrop, d: 0.6, textures: { all: tex.tongueTex } });
    }

    // Bayas dulces 3D en el suelo frente a las patas al comer
    if (showGroundTreat) {
        const groundTreatMat = matMul(
            matMul(rootMat, matTranslate(berryNudge * 0.35, -2.5, 7.6)),
            matRotY(0.25 + berryNudge * 0.1)
        );
        pushVoxelBerries(faces, groundTreatMat, tex, biteLevel, 0.86);
    }

    // 4 Patas oscuras ágiles
    const swing = isWalking ? Math.sin(walkPhase) * 0.72 : 0;
    const addLeg = (lx, ly, lz, rotX, rotZ = 0) => {
        const legMat = matMul(matMul(rootMat, matTranslate(lx, ly, lz)), matMul(matRotX(rotX), matRotZ(rotZ)));
        pushBox(faces, legMat, { y: -3.1, w: 1.9, h: 6.4, d: 1.9, textures: { all: tex.foxPaw, top: tex.foxFur } });
    };

    if (isSit) {
        addLeg(-2.0, 2.8, 3.2, -0.18);
        addLeg(2.0, 2.8, 3.2, -0.18);
        const scratchKick = isScratching ? -1.42 - Math.sin(scratchPhase) * 0.42 : -1.4;
        addLeg(-1.9, -0.5, -2.6, scratchKick, isScratching ? 0.32 : 0);
        addLeg(1.9, -0.5, -2.6, -1.4);
    } else {
        addLeg(-1.9, 2.0, 3.4, swing);
        addLeg(1.9, 2.0, 3.4, -swing);
        addLeg(-1.9, 2.0, -4.2, -swing);
        addLeg(1.9, 2.0, -4.2, swing);
    }

    const scale = Math.min(width / 26, height / 22);
    drawFaces(ctx, faces, width * 0.5, height * 0.65, scale);
}

// === Renderizador del BARRIL DE ROBLE 3D vóxel con bayas dulces ===
export function drawVoxelBarrel(ctx, width, height, {
    openAmount = 0
} = {}) {
    const tex = getTextures();
    ctx.clearRect(0, 0, width, height);

    const cam = matMul(matRotX(0.42), matRotY(-0.56));
    const faces = [];

    const baseMat = matMul(cam, matTranslate(0, -1.2, 0));
    pushBox(faces, baseMat, {
        w: 13.4, h: 12.6, d: 13.4,
        textures: { top: tex.chestInterior, bottom: tex.barrelTop, side: tex.barrelSide, front: tex.barrelSide, back: tex.barrelSide }
    });

    // 3 racimos de bayas dulces visibles dentro del barril
    const offsets = [
        { x: -2.6, y: 6.4, z: 1.2, ry: 0.3 },
        { x: 2.5, y: 6.6, z: -0.4, ry: -0.4 },
        { x: 0.0, y: 7.0, z: 1.6, ry: 0.8 }
    ];
    for (const o of offsets) {
        const bMat = matMul(matMul(baseMat, matTranslate(o.x, o.y, o.z)), matRotY(o.ry));
        pushVoxelBerries(faces, bMat, tex, 0, 0.82);
    }

    // Tapa superior del barril que se levanta suavemente al pasar el cursor
    const lidAngle = -Math.max(0, Math.min(1, openAmount)) * 0.72;
    const hingeMat = matMul(matMul(baseMat, matTranslate(0, 6.3, -6.7)), matRotX(lidAngle));
    const lidMat = matMul(hingeMat, matTranslate(0, 1.0, 6.7));
    pushBox(faces, lidMat, {
        w: 13.4, h: 2.0, d: 13.4,
        textures: { top: tex.barrelTop, bottom: tex.chestInterior, side: tex.barrelSide, front: tex.barrelSide, back: tex.barrelSide }
    });

    const scale = Math.min(width, height) / 26.2;
    drawFaces(ctx, faces, width * 0.5, height * 0.57, scale);
}
