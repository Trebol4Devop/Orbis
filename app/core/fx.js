// Efectos visuales: confeti doble cañón, rótulos flotantes de XP y celebración a pantalla completa con el compañero activo

import { drawCompanion, renderTreatSvg, getCompanionMessage } from "./companion.js";
import { getCompanionTheme } from "./themes-registry.js";
import { playLessonComplete, playVoice, warmCompanionAudio } from "./sfx.js";

function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const CONFETTI_COLORS = ["#4fa643", "#78c452", "#f5c542", "#e85d4a", "#5aa9f5", "#ffffff", "#d98c4a"];

export function fireConfetti(durationMs = 2400) {
    if (prefersReducedMotion()) return;

    const canvas = document.createElement("canvas");
    canvas.className = "fx-confetti-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    if (!ctx) {
        canvas.remove();
        return;
    }

    const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(window.innerWidth * dpr);
        canvas.height = Math.floor(window.innerHeight * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles = [];
    const spawnCannon = (originX, angleBase, spread, count) => {
        for (let i = 0; i < count; i++) {
            const angle = angleBase + (Math.random() - 0.5) * spread;
            const speed = 7 + Math.random() * 9;
            particles.push({
                x: originX,
                y: window.innerHeight * 0.72,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 6 + Math.random() * 6,
                rot: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 0.28,
                color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                life: 0,
                maxLife: 1300 + Math.random() * 1100
            });
        }
    };

    spawnCannon(24, -Math.PI * 0.34, 0.55, 42);
    spawnCannon(window.innerWidth - 24, -Math.PI * 0.66, 0.55, 42);

    const start = performance.now();
    let last = start;

    const step = (now) => {
        const dt = Math.min(40, now - last);
        last = now;
        const elapsed = now - start;

        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        let alive = 0;

        for (const p of particles) {
            p.life += dt;
            if (p.life >= p.maxLife) continue;
            alive++;

            const k = dt / 16.67;
            p.vy += 0.28 * k;
            p.vx *= 0.992;
            p.x += p.vx * k;
            p.y += p.vy * k;
            p.rot += p.vRot * k;

            const fade = p.life > p.maxLife * 0.72
                ? Math.max(0, 1 - (p.life - p.maxLife * 0.72) / (p.maxLife * 0.28))
                : 1;

            ctx.save();
            ctx.globalAlpha = fade;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size * 0.5, -p.size * 0.36, p.size, p.size * 0.72);
            ctx.restore();
        }

        if (alive > 0 && elapsed < durationMs + 1200) {
            requestAnimationFrame(step);
        } else {
            canvas.remove();
        }
    };

    requestAnimationFrame(step);
}

export function spawnXpFloat(targetEl, label = "+10 XP") {
    const rect = targetEl?.getBoundingClientRect?.();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top : window.innerHeight * 0.35;

    const el = document.createElement("div");
    el.className = "fx-xp-float";
    el.textContent = label;
    el.style.left = `${Math.round(Math.max(40, Math.min(window.innerWidth - 40, x)))}px`;
    el.style.top = `${Math.round(Math.max(24, y))}px`;
    document.body.appendChild(el);

    setTimeout(() => el.remove(), prefersReducedMotion() ? 700 : 1200);
}

export function showPraiseBanner(text) {
    if (!text) return;
    document.querySelector(".fx-praise-banner")?.remove();
    const banner = document.createElement("div");
    banner.className = "fx-praise-banner";
    banner.setAttribute("role", "status");
    banner.textContent = text;
    document.body.appendChild(banner);
    requestAnimationFrame(() => banner.classList.add("is-visible"));
    setTimeout(() => {
        banner.classList.remove("is-visible");
        setTimeout(() => banner.remove(), 260);
    }, 2400);
}

function buildSunburstSvg() {
    const rays = [];
    for (let i = 0; i < 8; i++) {
        const angle = i * 45;
        rays.push(`<polygon points="200,200 174,0 226,0" transform="rotate(${angle} 200 200)" />`);
    }
    return `<svg class="fx-sunburst-svg" viewBox="0 0 400 400" aria-hidden="true">${rays.join("")}</svg>`;
}

export function showCelebrationScreen({
    title = "Meta completada",
    subtitle = "",
    xpEarned = 25,
    totalXp = 0,
    dailyGoalXp = 100,
    dailyXp = 0,
    treatEarned = 1,
    stats = []
} = {}) {
    document.getElementById("fx-celebration-screen")?.remove();

    const modal = document.createElement("div");
    modal.id = "fx-celebration-screen";
    modal.className = "modal fx-celebration-screen active";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "fx-celeb-title");

    let seed = Math.floor(Math.random() * 10);
    const activePalette = document.documentElement?.getAttribute("data-palette") || "voxel";
    const activeTheme = getCompanionTheme(activePalette);
    const initialSub = subtitle || getCompanionMessage("done", seed, activeTheme.id);
    const goalPct = Math.min(100, Math.round((Math.max(0, dailyXp) / Math.max(1, dailyGoalXp)) * 100));

    const statsHtml = stats.map((item, idx) => `
        <div class="fx-celeb-stat" style="--delay: ${idx * 70}ms">
            <span class="fx-celeb-stat-value">${item.value}</span>
            <span class="fx-celeb-stat-label">${item.label}</span>
        </div>
    `).join("");

    modal.innerHTML = `
        <div class="fx-celeb-inner">
            <div class="fx-celeb-stage">
                ${buildSunburstSvg()}
                <button type="button" class="fx-celeb-companion" aria-label="Acariciar a ${activeTheme.companionName}">
                    <canvas class="fx-celeb-canvas" width="240" height="200"></canvas>
                </button>
            </div>
            <h2 id="fx-celeb-title" class="fx-celeb-title">${title}</h2>
            <p class="fx-celeb-subtitle" id="fx-celeb-msg">${initialSub}</p>

            <div class="fx-celeb-rewards">
                <div class="fx-celeb-xp-pill">
                    <span>+${xpEarned} XP</span>
                    <small id="fx-celeb-xp-total">Total: ${Math.max(0, totalXp - xpEarned)} XP</small>
                </div>
                ${treatEarned > 0 ? `
                    <div class="fx-celeb-treat-pill">
                        <span class="fx-celeb-treat-icon">${renderTreatSvg(26)}</span>
                        <span>+${treatEarned} ${treatEarned === 1 ? "hueso" : "huesos"}</span>
                    </div>
                ` : ""}
            </div>

            <div class="fx-celeb-goal">
                <div class="fx-celeb-goal-row">
                    <span>Meta diaria</span>
                    <span>${Math.min(dailyXp, dailyGoalXp)} / ${dailyGoalXp} XP</span>
                </div>
                <div class="fx-celeb-goal-track">
                    <div class="fx-celeb-goal-fill" style="width: ${goalPct}%"></div>
                </div>
            </div>

            ${statsHtml ? `<div class="fx-celeb-stats">${statsHtml}</div>` : ""}

            <div class="fx-celeb-actions">
                <button type="button" class="btn-secondary" id="fx-celeb-more">Celebrar más</button>
                <button type="button" class="btn-action-primary" id="fx-celeb-close">Continuar</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    warmCompanionAudio();
    playLessonComplete();
    fireConfetti(2600);

    // Animar el lobo 3D feliz moviendo la cola en el canvas de celebración
    const celebCanvas = modal.querySelector(".fx-celeb-canvas");
    const celebCtx = celebCanvas?.getContext("2d");
    let celebRaf = null;
    if (celebCanvas && celebCtx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        celebCanvas.width = Math.round(240 * dpr);
        celebCanvas.height = Math.round(200 * dpr);
        const renderWolf = (now) => {
            if (!modal.isConnected) return;
            celebCtx.save();
            celebCtx.scale(dpr, dpr);
            drawCompanion(activeTheme.id, celebCtx, 240, 200, {
                pose: "sit",
                face: "happy",
                facing: 1,
                tailLift: 0.9,
                tailWag: prefersReducedMotion() ? 0 : Math.sin(now * 0.015) * 0.55,
                headRoll: prefersReducedMotion() ? 0 : Math.sin(now * 0.005) * 0.14,
                breathPhase: now * 0.005
            });
            celebCtx.restore();
            if (!prefersReducedMotion()) {
                celebRaf = requestAnimationFrame(renderWolf);
            }
        };
        celebRaf = requestAnimationFrame(renderWolf);
    }

    const totalEl = modal.querySelector("#fx-celeb-xp-total");
    if (totalEl && !prefersReducedMotion()) {
        const fromXp = Math.max(0, totalXp - xpEarned);
        const startTime = performance.now();
        const anim = (now) => {
            const p = Math.min(1, (now - startTime) / 720);
            const eased = 1 - Math.pow(1 - p, 3);
            const current = Math.round(fromXp + (totalXp - fromXp) * eased);
            totalEl.textContent = `Total: ${current} XP`;
            if (p < 1 && modal.isConnected) requestAnimationFrame(anim);
        };
        requestAnimationFrame(anim);
    } else if (totalEl) {
        totalEl.textContent = `Total: ${totalXp} XP`;
    }

    const triggerHop = () => {
        const actor = modal.querySelector(".fx-celeb-companion");
        if (!actor) return;
        actor.classList.remove("is-hopping");
        void actor.offsetWidth;
        actor.classList.add("is-hopping");
        playVoice("happy");
    };

    const close = () => {
        if (celebRaf) cancelAnimationFrame(celebRaf);
        modal.classList.remove("active");
        setTimeout(() => modal.remove(), 160);
    };

    modal.querySelector(".fx-celeb-companion")?.addEventListener("click", triggerHop);
    modal.querySelector("#fx-celeb-more")?.addEventListener("click", () => {
        seed += 1;
        const msgEl = modal.querySelector("#fx-celeb-msg");
        if (msgEl) msgEl.textContent = getCompanionMessage("done", seed);
        fireConfetti(2200);
        triggerHop();
    });
    modal.querySelector("#fx-celeb-close")?.addEventListener("click", close);

    const onKey = (e) => {
        if (e.key === "Escape") {
            document.removeEventListener("keydown", onKey);
            close();
        }
    };
    document.addEventListener("keydown", onKey);
}
