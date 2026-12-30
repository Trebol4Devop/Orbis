let memoryTranscript = [];
let lastActiveText = "";
let dashboardTabIds = new Set();

const transcriptReady = new Promise((resolve) => {
    chrome.storage.local.get({ fullTranscript: [] }, (data) => {
        if (chrome.runtime.lastError) {
            console.warn("[Background] Error leyendo de storage:", chrome.runtime.lastError);
        }
        if (data && Array.isArray(data.fullTranscript)) {
            memoryTranscript = deduplicateList(data.fullTranscript);
        } else {
            console.log("[Background] Storage vacío o no disponible. Usando transcripción en blanco.");
            memoryTranscript = [];
        }
        resolve();
    });
});

function normalizeStr(text) {
    return (text || "")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, "")
        .replace(/\s+/g, " ")
        .trim();
}

function parseSpeakerAndText(line) {
    const colonIdx = line.indexOf(":");
    if (colonIdx !== -1) {
        return {
            speaker: line.substring(0, colonIdx).trim(),
            text: line.substring(colonIdx + 1).trim()
        };
    }
    return { speaker: "Participante", text: (line || "").trim() };
}

function addOrMergeLine(list, newLineStr) {
    if (!newLineStr || !newLineStr.trim()) return;
    const cleanLine = newLineStr.trim();
    if (list.length === 0) {
        list.push(cleanLine);
        return;
    }

    const newParsed = parseSpeakerAndText(cleanLine);
    const normNew = normalizeStr(newParsed.text);
    if (!normNew) return;
    const newWords = normNew.split(/\s+/);

    // Revisar hacia atrás en las últimas 15 líneas del historial
    const checkRange = Math.max(0, list.length - 15);
    for (let i = list.length - 1; i >= checkRange; i--) {
        const existingLine = list[i];
        if (existingLine === cleanLine) return;

        const existingParsed = parseSpeakerAndText(existingLine);
        if (existingParsed.speaker !== newParsed.speaker) continue;

        const normExisting = normalizeStr(existingParsed.text);
        if (normExisting === normNew || normExisting.includes(normNew)) {
            return; // El texto nuevo ya está contenido al 100% en una línea anterior
        }

        if (normNew.includes(normExisting)) {
            // El texto nuevo expande y contiene al 100% el texto de la línea anterior
            list[i] = cleanLine;
            return;
        }

        const existingWords = normExisting.split(/\s+/);

        // Si ambas tienen al menos 10 palabras y comparten las primeras o últimas 10 palabras normalizadas
        if (newWords.length >= 10 && existingWords.length >= 10) {
            const samePrefix = newWords.slice(0, 10).join(" ") === existingWords.slice(0, 10).join(" ");
            const sameSuffix = newWords.slice(-10).join(" ") === existingWords.slice(-10).join(" ");
            if (samePrefix || sameSuffix) {
                if (newWords.length >= existingWords.length) {
                    list[i] = cleanLine;
                }
                return;
            }
        }

        // Si son párrafos largos (>20 palabras) con alto porcentaje de coincidencia (>65%)
        if (existingWords.length > 20 && newWords.length > 20) {
            const overlapCount = newWords.filter(w => w.length > 3 && existingWords.includes(w)).length;
            if (overlapCount > Math.min(newWords.length, existingWords.length) * 0.65) {
                if (newWords.length >= existingWords.length) {
                    list[i] = cleanLine;
                }
                return;
            }
        }

        // Solapamiento de sufijo de la línea existente con prefijo de la nueva línea (de 3 a 35 palabras)
        const maxOverlap = Math.min(existingWords.length, newWords.length, 35);
        for (let k = maxOverlap; k >= 3; k--) {
            const existingSuff = existingWords.slice(-k).join(" ");
            const newPref = newWords.slice(0, k).join(" ");
            if (existingSuff === newPref) {
                const rawNewWords = newParsed.text.split(/\s+/);
                const surplus = rawNewWords.slice(k).join(" ");
                if (surplus) {
                    list[i] = `${existingParsed.speaker}: ${existingParsed.text} ${surplus}`;
                }
                return;
            }
        }
    }

    list.push(cleanLine);
}

function deduplicateList(list) {
    if (!list || !Array.isArray(list) || list.length <= 1) return list || [];
    const result = [];
    list.forEach(line => addOrMergeLine(result, line));
    return result;
}

function getCombinedTranscript() {
    memoryTranscript = deduplicateList(memoryTranscript);
    const combined = [...memoryTranscript];

    if (lastActiveText && lastActiveText.trim() !== "") {
        const activeLines = lastActiveText.split("\n").map(l => l.trim()).filter(Boolean);
        const deduplicatedActive = deduplicateList(activeLines);
        deduplicatedActive.forEach(activeLine => {
            addOrMergeLine(combined, activeLine);
        });
    }
    return combined.join('\n');
}

function broadcastMessageToDashboard(msg) {
    dashboardTabIds.forEach(tabId => {
        chrome.tabs.sendMessage(tabId, msg).catch(() => {
            dashboardTabIds.delete(tabId);
        });
    });

    chrome.tabs.query({}, (tabs) => {
        tabs.forEach(tab => {
            if (tab.id && !dashboardTabIds.has(tab.id)) {
                if (tab.url && (tab.url.includes("localhost") || tab.url.includes("127.0.0.1"))) {
                    chrome.tabs.sendMessage(tab.id, msg).catch(() => {});
                } else if (!tab.url) {
                    chrome.tabs.sendMessage(tab.id, msg).catch(() => {});
                }
            }
        });
    });
}

function broadcastToDashboard() {
    const allText = getCombinedTranscript();
    broadcastMessageToDashboard({
        type: "NEW_TRANSCRIPT_LINE",
        speaker: "Transcripción",
        text: allText
    });
}

const AUTO_SCRAPE_STATE_KEY = "orbisAutoScrapeState";
const AUTO_SCRAPE_TIMEOUT_MS = 45000;
const OFFICIAL_FETCH_TIMEOUT_MS = 8000;
const SCHEDULE_URL = "https://infoestudiantes.ingenieria.usac.edu.gt/horarioCursosAsignados";
const DEFAULT_YEAR = "2026";
const DEFAULT_PERIOD_CODE = "05";
const DEFAULT_LINKS_URL = `https://dashboardacademico.ingenieria.usac.edu.gt/cursos-en-linea?anio=${DEFAULT_YEAR}&periodo=${DEFAULT_PERIOD_CODE}`;

let officialScheduleCache = {
    url: "",
    fetchedAt: 0,
    rows: []
};
let autoScrapeTimeout = null;
let autoScrapeQueue = Promise.resolve();

function runAutoScrapeOp(fn) {
    const next = autoScrapeQueue.then(fn, fn);
    autoScrapeQueue = next.catch((err) => {
        console.warn("[Background] Error en operación de sincronización:", err);
    });
    return next;
}

function loadAutoScrapeState() {
    return new Promise((resolve) => {
        chrome.storage.local.get({ [AUTO_SCRAPE_STATE_KEY]: null }, (data) => {
            if (chrome.runtime.lastError) {
                resolve(null);
                return;
            }
            resolve(data?.[AUTO_SCRAPE_STATE_KEY] || null);
        });
    });
}

function saveAutoScrapeState(state) {
    return new Promise((resolve) => {
        const op = state
            ? chrome.storage.local.set({ [AUTO_SCRAPE_STATE_KEY]: state })
            : chrome.storage.local.remove(AUTO_SCRAPE_STATE_KEY);
        Promise.resolve(op).catch(() => {}).finally(resolve);
    });
}

function clearAutoScrapeTimer() {
    if (autoScrapeTimeout) {
        clearTimeout(autoScrapeTimeout);
        autoScrapeTimeout = null;
    }
}

function scheduleAutoScrapeTimeout(tabId, delayMs = AUTO_SCRAPE_TIMEOUT_MS) {
    clearAutoScrapeTimer();
    autoScrapeTimeout = setTimeout(() => {
        runAutoScrapeOp(async () => {
            const state = await loadAutoScrapeState();
            if (!state || state.tabId !== tabId) return;
            try {
                const t = await chrome.tabs.get(tabId);
                if (t) {
                    state.debugLogs = Array.isArray(state.debugLogs) ? state.debugLogs : [];
                    state.debugLogs.push({ source: "timeout", url: t.url || "", title: t.title || "" });
                }
            } catch {}
            await cleanupAutoScrapeTab(state);
        });
    }, delayMs);
}

function isValidMeetingUrl(url) {
    if (!url) return false;
    try {
        const u = new URL(url.trim());
        if (!/^https?:$/i.test(u.protocol)) return false;
        const host = u.hostname.toLowerCase();
        if (host.includes("ingenieria.usac.edu.gt")) return false;
        const path = u.pathname.replace(/\/+$/, "");
        if (host === "meet.google.com") return path.length > 1;
        if (host === "zoom.us" || host.endsWith(".zoom.us")) return path.length > 1;
        if (host === "teams.microsoft.com" || host.endsWith(".teams.microsoft.com")) return path.length > 1;
        return false;
    } catch {
        return false;
    }
}

function sanitizeScrapedClass(cls) {
    if (!cls || typeof cls !== "object") return cls;
    const rawUrl = typeof cls.url === "string" ? cls.url.trim() : "";
    if (!rawUrl || isValidMeetingUrl(rawUrl)) {
        return cls;
    }
    return {
        ...cls,
        url: "",
        platform: "Web"
    };
}

function sanitizeScrapedClasses(list) {
    if (!Array.isArray(list)) return [];
    return list.map(sanitizeScrapedClass);
}

function getActiveUsacScheduleUrls() {
    const month = new Date().getMonth();
    if (month <= 5) {
        return [
            "https://usuarios.ingenieria.usac.edu.gt/horarios/semestre/1",
            "https://usuarios.ingenieria.usac.edu.gt/horarios/vacaciones/1"
        ];
    }
    return [
        "https://usuarios.ingenieria.usac.edu.gt/horarios/semestre/2",
        "https://usuarios.ingenieria.usac.edu.gt/horarios/vacaciones/2"
    ];
}

function stripHtmlTags(html) {
    return (html || "")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/\s+/g, " ")
        .trim();
}

function parseFiusacDaysCol(daysText) {
    const map = { "DO": 0, "LU": 1, "MA": 2, "MI": 3, "JU": 4, "VI": 5, "SA": 6 };
    const found = new Set();
    const tokens = (daysText || "").toUpperCase().split(/\s+/).filter(Boolean);
    tokens.forEach(tok => {
        if (Object.prototype.hasOwnProperty.call(map, tok)) {
            found.add(map[tok]);
        }
    });
    return Array.from(found).sort((a, b) => a - b);
}

function parseFiusacHorariosHtml(html) {
    const rows = [];
    const tbodyMatch = (html || "").match(/<table[^>]*id=["']tblHorarios["'][\s\S]*?<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
    if (!tbodyMatch) return rows;

    const trMatches = tbodyMatch[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
    for (const trMatch of trMatches) {
        const tdMatches = Array.from(trMatch[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)).map(m => m[1]);
        if (tdMatches.length < 6) continue;

        const nameCellHtml = tdMatches[0];
        const nameText = stripHtmlTags(nameCellHtml);
        const codeMatch = nameText.match(/^(\d{3,4})\s+(.+)$/);
        const code = codeMatch ? codeMatch[1].padStart(4, "0") : "";
        const courseName = (codeMatch ? codeMatch[2] : nameText).trim();

        const isLab = /badge-blue/i.test(nameCellHtml);
        const isPractica = /badge-danger/i.test(nameCellHtml);
        const section = stripHtmlTags(tdMatches[1]).toUpperCase();
        const modality = stripHtmlTags(tdMatches[2]).toUpperCase();
        const startTime = stripHtmlTags(tdMatches[3]);
        const endTime = stripHtmlTags(tdMatches[4]);
        const days = parseFiusacDaysCol(stripHtmlTags(tdMatches[5]));

        if (!courseName || !/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
            continue;
        }

        rows.push({
            code,
            name: courseName,
            normName: normalizeStr(courseName),
            isLab,
            isPractica,
            section,
            modality,
            startTime,
            endTime,
            days
        });
    }
    return rows;
}

async function fetchOfficialScheduleRows() {
    const urls = getActiveUsacScheduleUrls();
    const now = Date.now();
    if (urls.includes(officialScheduleCache.url) && now - officialScheduleCache.fetchedAt < 30 * 60 * 1000 && officialScheduleCache.rows.length > 0) {
        return officialScheduleCache.rows;
    }

    for (const url of urls) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), OFFICIAL_FETCH_TIMEOUT_MS);
        try {
            const res = await fetch(url, { signal: controller.signal });
            if (!res.ok) continue;
            const html = await res.text();
            const parsed = parseFiusacHorariosHtml(html);
            if (parsed.length > 0) {
                officialScheduleCache = { url, fetchedAt: now, rows: parsed };
                return parsed;
            }
        } catch (e) {
            console.warn(`[Background] Error obteniendo horarios FIUSAC (${url}):`, e);
        } finally {
            clearTimeout(timer);
        }
    }
    return [];
}

async function enrichClassesWithOfficialSchedule(scrapedClasses) {
    if (!Array.isArray(scrapedClasses) || scrapedClasses.length === 0) return [];
    const needsEnrichment = scrapedClasses.some(c => !c.hasExplicitSchedule);
    if (!needsEnrichment) return scrapedClasses;

    const scheduleRows = await fetchOfficialScheduleRows();
    if (scheduleRows.length === 0) return scrapedClasses;

    const enriched = [];
    scrapedClasses.forEach(cls => {
        if (cls.hasExplicitSchedule) {
            enriched.push(cls);
            return;
        }

        const normClass = normalizeStr(cls.name.replace(/^(lab|laboratorio|práctica|practica)\s+/i, ""));
        const clsCode = (cls.code || "").padStart(4, "0");
        const clsSection = (cls.section || "").toUpperCase();
        const clsIsLab = Boolean(cls.isLab || /\b(lab|laboratorio|práctica|practica)\b/i.test(cls.name));

        let matches = scheduleRows.filter(row => {
            const byCode = cls.code && row.code === clsCode;
            const byName = normClass && (row.normName === normClass || row.normName.includes(normClass) || normClass.includes(row.normName));
            if (!byCode && !byName) return false;
            if (clsSection && row.section && row.section !== clsSection) return false;
            const rowIsLab = row.isLab || row.isPractica;
            return clsIsLab ? rowIsLab : !rowIsLab;
        });

        if (matches.length === 0) {
            matches = scheduleRows.filter(row => {
                const byCode = cls.code && row.code === clsCode;
                const byName = normClass && (row.normName === normClass || row.normName.includes(normClass));
                if (!byCode && !byName) return false;
                if (clsSection && row.section && row.section !== clsSection) return false;
                return true;
            });
        }

        if (matches.length === 0) {
            enriched.push(cls);
            return;
        }

        const seenSlots = new Set();
        matches.forEach(m => {
            const slotKey = `${m.startTime}|${m.endTime}|${m.days.join(",")}`;
            if (seenSlots.has(slotKey)) return;
            seenSlots.add(slotKey);
            enriched.push({
                ...cls,
                startTime: m.startTime,
                endTime: m.endTime,
                days: m.days.length > 0 ? m.days : cls.days,
                hasExplicitSchedule: true
            });
        });
    });

    return enriched;
}

function mergeLinksAndSchedules(linksList, schedulesList) {
    if (!schedulesList.length) return linksList;
    if (!linksList.length) return schedulesList;

    const cleanBaseName = (n) => normalizeStr((n || "").replace(/^(lab|laboratorio|práctica|practica)\s+/i, ""));
    const usedLinkIndices = new Set();
    const merged = [];

    schedulesList.forEach(sched => {
        const schedNorm = cleanBaseName(sched.name);
        const schedCode = (sched.code || "").padStart(4, "0");
        const schedSec = (sched.section || "").toUpperCase();
        const schedLab = Boolean(sched.isLab || /\b(lab|laboratorio|práctica|practica)\b/i.test(sched.name));

        const matchIdx = linksList.findIndex(lnk => {
            const lnkNorm = cleanBaseName(lnk.name);
            const lnkCode = (lnk.code || "").padStart(4, "0");
            const lnkSec = (lnk.section || "").toUpperCase();
            const lnkLab = Boolean(lnk.isLab || /\b(lab|laboratorio|práctica|practica)\b/i.test(lnk.name));

            const byCode = sched.code && lnk.code && schedCode === lnkCode;
            const byName = schedNorm && lnkNorm && (schedNorm === lnkNorm || schedNorm.includes(lnkNorm) || lnkNorm.includes(schedNorm));
            if (!byCode && !byName) return false;
            if (schedSec && lnkSec && schedSec !== lnkSec) return false;
            return schedLab === lnkLab;
        });

        if (matchIdx >= 0) {
            usedLinkIndices.add(matchIdx);
            const matchedLink = linksList[matchIdx];
            merged.push({
                ...sched,
                url: matchedLink.url || sched.url,
                platform: matchedLink.url ? matchedLink.platform : sched.platform
            });
        } else {
            merged.push(sched);
        }
    });

    linksList.forEach((lnk, idx) => {
        if (!usedLinkIndices.has(idx)) {
            merged.push(lnk);
        }
    });

    return merged;
}

function normalizeMeetingUrl(url) {
    if (!url) return "";
    try {
        const u = new URL(url.trim());
        const host = u.hostname.toLowerCase();
        if (host.includes("meet.google.com") || host.includes("zoom.us") || host.includes("teams.microsoft.com")) {
            return `${u.origin.toLowerCase()}${u.pathname.replace(/\/+$/, "").toLowerCase()}`;
        }
        return url.trim().replace(/\/+$/, "");
    } catch {
        return url.trim().replace(/\/+$/, "");
    }
}

function deduplicateFinalClasses(list) {
    if (!Array.isArray(list) || list.length === 0) return [];
    const out = [];
    const byNameSched = new Map();
    const byUrlSched = new Map();

    list.forEach(cls => {
        const normName = normalizeStr((cls.name || "").replace(/^(lab|laboratorio|práctica|practica)\s+/i, ""));
        const daysKey = Array.isArray(cls.days) ? [...cls.days].map(Number).sort((a, b) => a - b).join(",") : "";
        const schedKey = `${cls.startTime || ""}|${cls.endTime || ""}|${daysKey}`;
        const nameKey = `${normName}|${cls.isLab ? "lab" : "teo"}|${schedKey}`;
        const normUrl = normalizeMeetingUrl(cls.url);
        const urlKey = normUrl ? `${normUrl}|${schedKey}` : "";

        const existing = byNameSched.get(nameKey) || (urlKey ? byUrlSched.get(urlKey) : null);
        if (existing) {
            if (!existing.url && cls.url) {
                existing.url = cls.url;
                existing.platform = cls.platform;
                if (urlKey) byUrlSched.set(urlKey, existing);
            }
            return;
        }
        const entry = { ...cls };
        byNameSched.set(nameKey, entry);
        if (urlKey) byUrlSched.set(urlKey, entry);
        out.push(entry);
    });

    return out;
}

function deduplicateScrapedTasks(list) {
    if (!Array.isArray(list) || list.length === 0) return [];
    const out = [];
    const seen = new Set();
    list.forEach(t => {
        const dateOnly = (t.deadline || "").split("T")[0];
        const key = t.assignId
            ? `id:${t.assignId}`
            : `${normalizeStr(t.text || "")}|${dateOnly}`;
        if (!key || seen.has(key)) return;
        seen.add(key);
        out.push({ ...t, deadline: dateOnly || t.deadline || "" });
    });
    return out;
}

async function cleanupAutoScrapeTab(overrideState = null) {
    clearAutoScrapeTimer();
    const state = overrideState || await loadAutoScrapeState();
    const tabToClose = state?.tabId ?? null;
    const finalCount = state?.finalCount ?? 0;
    const debugLogs = Array.isArray(state?.debugLogs) ? state.debugLogs : [];

    // Limpiar el estado antes de cerrar la pestaña evita que onRemoved retransmita el cierre.
    await saveAutoScrapeState(null);
    await Promise.resolve(chrome.storage.local.set({ orbisTestTarget: null })).catch(() => {});

    if (tabToClose !== null) {
        try {
            await chrome.tabs.remove(tabToClose);
        } catch (err) {
            console.warn("[Background] No se pudo cerrar la pestaña de sincronización:", err);
        }
    }

    broadcastMessageToDashboard({
        type: "USAC_SYNC_STATUS",
        syncing: false,
        count: finalCount,
        debug: debugLogs
    });
}

async function advanceOrFinishAutoScrape(state) {
    if (!state || !state.tabId) return;

    if (state.step === "links") {
        state.step = "schedule";
        state.rootRedirectAttempts = 0;
        await saveAutoScrapeState(state);
        try {
            await chrome.tabs.update(state.tabId, { url: SCHEDULE_URL });
        } catch {
            await cleanupAutoScrapeTab(state);
        }
        return;
    }

    try {
        const links = sanitizeScrapedClasses(state.links);
        const schedules = sanitizeScrapedClasses(state.schedules);
        const combined = mergeLinksAndSchedules(links, schedules);
        const enrichedList = await enrichClassesWithOfficialSchedule(combined);
        const finalList = deduplicateFinalClasses(sanitizeScrapedClasses(enrichedList));
        state.finalCount = finalList.length;
        await Promise.resolve(chrome.storage.local.set({ scrapedClasses: finalList, lastUsacSyncAt: Date.now() }));
        broadcastMessageToDashboard({ type: "NEW_SCRAPED_CLASSES", classes: finalList });
    } catch (err) {
        console.warn("[Background] Error finalizando sincronización:", err);
    } finally {
        await cleanupAutoScrapeTab(state);
    }
}

function triggerBackgroundUsacScrape(options = {}) {
    runAutoScrapeOp(async () => {
        const existing = await loadAutoScrapeState();
        if (existing?.tabId) {
            const isRecent = Date.now() - (existing.startedAt || 0) < AUTO_SCRAPE_TIMEOUT_MS;
            let tabAlive = false;
            try {
                tabAlive = Boolean(await chrome.tabs.get(existing.tabId));
            } catch {}
            if (tabAlive && isRecent) {
                broadcastMessageToDashboard({ type: "USAC_SYNC_STATUS", syncing: true });
                return;
            }
            await cleanupAutoScrapeTab(existing);
        }

        const targetYear = (options && options.year) ? String(options.year) : DEFAULT_YEAR;
        const targetPeriodCode = (options && options.periodCode) ? String(options.periodCode) : DEFAULT_PERIOD_CODE;
        const targetPeriodLabel = (options && options.period) ? String(options.period) : "segundo semestre";
        const linksUrl = `https://dashboardacademico.ingenieria.usac.edu.gt/cursos-en-linea?anio=${encodeURIComponent(targetYear)}&periodo=${encodeURIComponent(targetPeriodCode)}`;

        const testTarget = {
            year: targetYear,
            period: targetPeriodLabel,
            periodCode: targetPeriodCode
        };

        await Promise.resolve(chrome.storage.local.set({ orbisTestTarget: testTarget })).catch(() => {});
        broadcastMessageToDashboard({ type: "USAC_SYNC_STATUS", syncing: true });

        try {
            const tab = await chrome.tabs.create({
                url: linksUrl,
                active: false
            });
            if (!tab?.id) {
                await cleanupAutoScrapeTab(null);
                return;
            }
            const nextState = {
                tabId: tab.id,
                step: "links",
                rootRedirectAttempts: 0,
                linksUrl,
                links: [],
                schedules: [],
                debugLogs: [],
                finalCount: 0,
                startedAt: Date.now()
            };
            await saveAutoScrapeState(nextState);
            scheduleAutoScrapeTimeout(tab.id);
        } catch {
            await cleanupAutoScrapeTab(null);
        }
    });
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status !== "complete" || !tab?.url) return;
    runAutoScrapeOp(async () => {
        const state = await loadAutoScrapeState();
        if (!state || tabId !== state.tabId) return;

        // Reprogramar el cierre automático si el service worker se reinició.
        const remainingMs = Math.max(1000, AUTO_SCRAPE_TIMEOUT_MS - (Date.now() - (state.startedAt || 0)));
        if (Date.now() - (state.startedAt || 0) >= AUTO_SCRAPE_TIMEOUT_MS) {
            state.debugLogs = Array.isArray(state.debugLogs) ? state.debugLogs : [];
            state.debugLogs.push({ source: "timeout", url: tab.url, title: tab.title || "" });
            await cleanupAutoScrapeTab(state);
            return;
        }
        if (!autoScrapeTimeout) {
            scheduleAutoScrapeTimeout(tabId, remainingMs);
        }

        try {
            const u = new URL(tab.url);
            const host = u.hostname.toLowerCase();
            const path = u.pathname || "/";

            if (host === "auth.ingenieria.usac.edu.gt") {
                const creds = await new Promise((resolve) => {
                    chrome.storage.sync.get({ autoLoginUEDI: false, uediUsername: "", uediPassword: "" }, (data) => {
                        resolve(data || {});
                    });
                });
                const hasAutoLogin = Boolean(creds.autoLoginUEDI && creds.uediUsername && creds.uediPassword);
                if (!hasAutoLogin) {
                    state.debugLogs = Array.isArray(state.debugLogs) ? state.debugLogs : [];
                    state.debugLogs.push({
                        source: "auth-redirect",
                        url: tab.url,
                        title: tab.title || "",
                        bodySnippet: "Redirigido a inicio de sesión sin autologin configurado"
                    });
                    await cleanupAutoScrapeTab(state);
                } else {
                    scheduleAutoScrapeTimeout(tabId, Math.min(remainingMs, 15000));
                }
                return;
            }

            if (host === "dashboardacademico.ingenieria.usac.edu.gt" && (path === "/" || path === "" || path === "/dashboard")) {
                if ((state.rootRedirectAttempts || 0) < 1) {
                    state.rootRedirectAttempts = (state.rootRedirectAttempts || 0) + 1;
                    await saveAutoScrapeState(state);
                    const nextUrl = state.step === "schedule" ? SCHEDULE_URL : (state.linksUrl || DEFAULT_LINKS_URL);
                    chrome.tabs.update(tabId, { url: nextUrl }).catch(() => {});
                } else {
                    state.debugLogs = Array.isArray(state.debugLogs) ? state.debugLogs : [];
                    state.debugLogs.push({
                        source: state.step === "schedule" ? "schedule-redirect" : "links-redirect",
                        url: tab.url,
                        title: tab.title || "",
                        bodySnippet: "El portal redirigió al dashboard sin sesión activa"
                    });
                    await advanceOrFinishAutoScrape(state);
                }
                return;
            }

            // Cerrar o avanzar si el portal redirigió a una ruta donde no corre el scraper.
            const isExpectedLinksPage = host === "dashboardacademico.ingenieria.usac.edu.gt" && path.startsWith("/cursos-en-linea");
            const isExpectedSchedulePage = host === "infoestudiantes.ingenieria.usac.edu.gt" && path.startsWith("/horarioCursosAsignados");
            const isAuthCallback = /callback|oauth|oidc|sso/i.test(path);
            if (!isExpectedLinksPage && !isExpectedSchedulePage && !isAuthCallback) {
                state.debugLogs = Array.isArray(state.debugLogs) ? state.debugLogs : [];
                state.debugLogs.push({
                    source: "unexpected-redirect",
                    url: tab.url,
                    title: tab.title || "",
                    bodySnippet: "La pestaña redirigió a una ruta no soportada por el scraper"
                });
                await advanceOrFinishAutoScrape(state);
            } else if (isAuthCallback) {
                scheduleAutoScrapeTimeout(tabId, Math.min(remainingMs, 10000));
            }
        } catch {}
    });
});

chrome.tabs.onRemoved.addListener((tabId) => {
    runAutoScrapeOp(async () => {
        const state = await loadAutoScrapeState();
        if (!state || tabId !== state.tabId) return;
        clearAutoScrapeTimer();
        await saveAutoScrapeState(null);
        await Promise.resolve(chrome.storage.local.set({ orbisTestTarget: null })).catch(() => {});
        broadcastMessageToDashboard({
            type: "USAC_SYNC_STATUS",
            syncing: false,
            count: state.finalCount || 0,
            debug: Array.isArray(state.debugLogs) ? state.debugLogs : []
        });
    });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log("[Background] Mensaje recibido:", message, "de tab:", sender.tab ? sender.tab.id : "no-tab");
    
    // Registrar únicamente pestañas del dashboard para retransmitir actualizaciones.
    const nonDashboardMessages = new Set([
        "NEW_SCRAPED_CLASSES",
        "USAC_SCRAPE_COMPLETE",
        "NEW_SCRAPED_TASKS",
        "MEET_CALL_ENDED",
        "NEW_FINALIZED_LINE",
        "ACTIVE_TRANSCRIPT_UPDATE"
    ]);
    if (sender.tab && sender.tab.id && !nonDashboardMessages.has(message.type)) {
        dashboardTabIds.add(sender.tab.id);
    }
    
    if (message.type === "NEW_FINALIZED_LINE") {
        transcriptReady.then(() => {
            addOrMergeLine(memoryTranscript, message.text);
            chrome.storage.local.set({ fullTranscript: memoryTranscript }, () => {
                if (chrome.runtime.lastError) {
                    console.warn("[Background] Error guardando finalized line:", chrome.runtime.lastError);
                }
                console.log("[Background] NEW_FINALIZED_LINE guardado, transmitiendo...");
                broadcastToDashboard();
            });
        });
    }

    if (message.type === "ACTIVE_TRANSCRIPT_UPDATE") {
        transcriptReady.then(() => {
            lastActiveText = message.text;
            broadcastToDashboard();
        });
    }

    if (message.type === "CLEAR_TRANSCRIPT") {
        console.log("[Background] Limpiando memoria y storage de la transcripción...");
        memoryTranscript = [];
        lastActiveText = "";
        chrome.storage.local.set({ fullTranscript: [] }, () => {
            if (chrome.runtime.lastError) {
                console.warn("[Background] Error limpiando storage:", chrome.runtime.lastError);
            }
            broadcastToDashboard();
        });
        chrome.tabs.query({ url: "*://meet.google.com/*" }, (tabs) => {
            tabs.forEach(tab => {
                if (tab.id) {
                    chrome.tabs.sendMessage(tab.id, { type: "CLEAR_TRANSCRIPT" }).catch(() => {});
                }
            });
        });
    }

    if (message.type === "ADD_EXTRA_TIME") {
        console.log("[Background] Retransmitiendo ADD_EXTRA_TIME a pestañas de Google Meet...", message);
        chrome.tabs.query({ url: "*://meet.google.com/*" }, (tabs) => {
            tabs.forEach(tab => {
                if (tab.id) {
                    chrome.tabs.sendMessage(tab.id, message).catch(() => {});
                }
            });
        });
    }

    if (message.type === "GET_TRANSCRIPT") {
        console.log("[Background] Solicitud GET_TRANSCRIPT recibida...");
        transcriptReady.then(() => {
            const allText = getCombinedTranscript();
            sendResponse({
                type: "NEW_TRANSCRIPT_LINE",
                speaker: "Transcripción",
                text: allText
            });
        });
        return true;
    }

    if (message.type === "MEET_CALL_ENDED") {
        transcriptReady.then(() => {
            setTimeout(() => {
                const transcript = getCombinedTranscript();
                const payload = {
                    type: "MEET_CALL_ENDED",
                    reason: message.reason || "left-call",
                    title: message.title || "",
                    url: message.url || sender.tab?.url || "",
                    transcript,
                    timestamp: Date.now()
                };
                if (transcript.trim()) {
                    chrome.storage.local.set({ pendingCallEnded: payload }, () => {
                        broadcastMessageToDashboard(payload);
                    });
                } else {
                    broadcastMessageToDashboard(payload);
                }
            }, 400);
        });
    }

    if (message.type === "GET_PENDING_CALL_ENDED") {
        chrome.storage.local.get({ pendingCallEnded: null }, (data) => {
            sendResponse(data.pendingCallEnded || null);
        });
        return true;
    }

    if (message.type === "ACK_PENDING_CALL_ENDED") {
        chrome.storage.local.set({ pendingCallEnded: null });
    }

    if (message.type === "NEW_SCRAPED_CLASSES") {
        const classes = sanitizeScrapedClasses(Array.isArray(message.classes) ? message.classes : []);
        const senderTabId = sender.tab?.id;
        const source = message.source || "links";

        runAutoScrapeOp(async () => {
            const state = await loadAutoScrapeState();
            if (senderTabId && state && senderTabId === state.tabId) {
                if (source === "schedule") {
                    state.schedules = classes;
                } else {
                    state.links = classes;
                }
                await saveAutoScrapeState(state);
                sendResponse({ ok: true });
                return true;
            }
            return false;
        }).then(async (handled) => {
            if (handled) return;
            try {
                const enriched = await enrichClassesWithOfficialSchedule(classes);
                const finalList = deduplicateFinalClasses(sanitizeScrapedClasses(enriched));
                await Promise.resolve(chrome.storage.local.set({ scrapedClasses: finalList, lastUsacSyncAt: Date.now() }));
                broadcastMessageToDashboard({ type: "NEW_SCRAPED_CLASSES", classes: finalList });
            } catch {}
            sendResponse({ ok: true });
        });
        return true;
    }

    if (message.type === "TRIGGER_AUTO_SCRAPE_USAC") {
        triggerBackgroundUsacScrape(message);
    }

    if (message.type === "USAC_SCRAPE_COMPLETE") {
        const senderTabId = sender.tab?.id;
        runAutoScrapeOp(async () => {
            const state = await loadAutoScrapeState();
            if (!state || !senderTabId || senderTabId !== state.tabId) return;
            if (message.debug) {
                state.debugLogs = Array.isArray(state.debugLogs) ? state.debugLogs : [];
                state.debugLogs.push(message.debug);
                await saveAutoScrapeState(state);
            }
            await advanceOrFinishAutoScrape(state);
        });
    }

    if (message.type === "GET_SCRAPED_CLASSES") {
        chrome.storage.local.get({ scrapedClasses: [] }, (data) => {
            sendResponse({
                type: "NEW_SCRAPED_CLASSES",
                classes: sanitizeScrapedClasses(Array.isArray(data.scrapedClasses) ? data.scrapedClasses : [])
            });
        });
        return true;
    }

    if (message.type === "CLEAR_SCRAPED_CLASSES") {
        chrome.storage.local.set({ scrapedClasses: [] });
    }

    if (message.type === "REMOVE_SCRAPED_CLASSES") {
        const targets = Array.isArray(message.classes) ? message.classes : [];
        if (targets.length === 0) return;
        const makeClassKeys = (cls) => {
            const normName = normalizeStr(cls?.name || "");
            const daysKey = Array.isArray(cls?.days) ? [...cls.days].map(Number).sort((a, b) => a - b).join(",") : "";
            const schedKey = `${cls?.startTime || ""}|${cls?.endTime || ""}|${daysKey}`;
            const normUrl = normalizeMeetingUrl(cls?.url || "");
            return {
                nameSched: normName ? `${normName}|${schedKey}` : "",
                urlSched: normUrl ? `${normUrl}|${schedKey}` : "",
                normUrl,
                normName
            };
        };
        const targetKeys = targets.map(makeClassKeys);
        chrome.storage.local.get({ scrapedClasses: [] }, (data) => {
            const current = Array.isArray(data.scrapedClasses) ? data.scrapedClasses : [];
            const filtered = current.filter((cls) => {
                const k = makeClassKeys(cls);
                return !targetKeys.some((t) =>
                    (t.nameSched && k.nameSched && t.nameSched === k.nameSched)
                    || (t.urlSched && k.urlSched && t.urlSched === k.urlSched)
                    || (t.normUrl && k.normUrl && t.normUrl === k.normUrl && (!t.normName || !k.normName || t.normName === k.normName))
                );
            });
            chrome.storage.local.set({ scrapedClasses: filtered });
        });
    }

    if (message.type === "NEW_SCRAPED_TASKS") {
        const tasks = deduplicateScrapedTasks(Array.isArray(message.tasks) ? message.tasks : []);
        if (tasks.length === 0) return;
        chrome.storage.local.get({ scrapedTasks: [] }, (data) => {
            const merged = deduplicateScrapedTasks([...(Array.isArray(data.scrapedTasks) ? data.scrapedTasks : []), ...tasks]);
            chrome.storage.local.set({ scrapedTasks: merged }, () => {
                broadcastMessageToDashboard({ type: "NEW_SCRAPED_TASKS", tasks });
            });
        });
    }

    if (message.type === "GET_SCRAPED_TASKS") {
        chrome.storage.local.get({ scrapedTasks: [] }, (data) => {
            sendResponse({
                type: "NEW_SCRAPED_TASKS",
                tasks: Array.isArray(data.scrapedTasks) ? data.scrapedTasks : []
            });
        });
        return true;
    }

    if (message.type === "SYNC_APPEARANCE") {
        const themeMode = message.themeMode === "light" || message.themeMode === "dark" || message.themeMode === "system"
            ? message.themeMode
            : "system";
        const resolvedTheme = message.resolvedTheme === "light" || message.resolvedTheme === "dark"
            ? message.resolvedTheme
            : null;
        const allowedPalettes = new Set([
            "neutral", "ocean", "forest", "amber", "lavender", "rose",
            "nord", "sunset", "matcha", "cyber", "espresso", "sakura",
            "indigo", "copper", "mint", "crimson", "solar", "graphite"
        ]);
        const palette = allowedPalettes.has(message.palette) ? message.palette : "neutral";
        const customAccent = /^#[0-9a-f]{6}$/i.test(message.customAccent || "")
            ? message.customAccent.toLowerCase()
            : "";
        chrome.storage.local.set({
            popupThemeMode: themeMode,
            popupTheme: themeMode === "system" ? (resolvedTheme || null) : themeMode,
            popupPalette: palette,
            popupCustomAccent: customAccent
        });
    }

});