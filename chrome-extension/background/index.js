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

let officialScheduleCache = {
    url: "",
    fetchedAt: 0,
    rows: []
};
let autoScrapeTabId = null;
let autoScrapeTimeout = null;
let autoScrapeStep = null;
let rootRedirectAttempts = 0;
let currentLinksUrl = "https://dashboardacademico.ingenieria.usac.edu.gt/cursos-en-linea?anio=2026&periodo=05";
let sessionScrapedLinks = [];
let sessionScrapedSchedules = [];
let sessionDebugLogs = [];
let sessionFinalCount = 0;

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
        try {
            const res = await fetch(url);
            if (!res.ok) continue;
            const html = await res.text();
            const parsed = parseFiusacHorariosHtml(html);
            if (parsed.length > 0) {
                officialScheduleCache = { url, fetchedAt: now, rows: parsed };
                return parsed;
            }
        } catch (e) {
            console.warn(`[Background] Error obteniendo horarios FIUSAC (${url}):`, e);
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
    const seenNameSched = new Set();
    const seenUrlSched = new Set();

    list.forEach(cls => {
        const normName = normalizeStr((cls.name || "").replace(/^(lab|laboratorio|práctica|practica)\s+/i, ""));
        const daysKey = Array.isArray(cls.days) ? [...cls.days].map(Number).sort((a, b) => a - b).join(",") : "";
        const schedKey = `${cls.startTime || ""}|${cls.endTime || ""}|${daysKey}`;
        const nameKey = `${normName}|${cls.isLab ? "lab" : "teo"}|${schedKey}`;
        const normUrl = normalizeMeetingUrl(cls.url);
        const urlKey = normUrl ? `${normUrl}|${schedKey}` : "";

        if (seenNameSched.has(nameKey) || (urlKey && seenUrlSched.has(urlKey))) {
            return;
        }
        seenNameSched.add(nameKey);
        if (urlKey) seenUrlSched.add(urlKey);
        out.push(cls);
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

function cleanupAutoScrapeTab() {
    if (autoScrapeTimeout) {
        clearTimeout(autoScrapeTimeout);
        autoScrapeTimeout = null;
    }
    autoScrapeStep = null;
    chrome.storage.local.set({ orbisTestTarget: null });
    if (autoScrapeTabId !== null) {
        const tabToClose = autoScrapeTabId;
        autoScrapeTabId = null;
        chrome.tabs.remove(tabToClose).catch(() => {});
    }
    broadcastMessageToDashboard({
        type: "USAC_SYNC_STATUS",
        syncing: false,
        count: sessionFinalCount,
        debug: sessionDebugLogs
    });
}

function advanceOrFinishAutoScrape(senderTabId) {
    if (!senderTabId || senderTabId !== autoScrapeTabId) return;

    if (autoScrapeStep === "links") {
        autoScrapeStep = "schedule";
        rootRedirectAttempts = 0;
        chrome.tabs.update(autoScrapeTabId, {
            url: "https://infoestudiantes.ingenieria.usac.edu.gt/horarioCursosAsignados"
        }).catch(() => {
            cleanupAutoScrapeTab();
        });
        return;
    }

    const combined = mergeLinksAndSchedules(sessionScrapedLinks, sessionScrapedSchedules);
    enrichClassesWithOfficialSchedule(combined).then((enrichedList) => {
        const finalList = deduplicateFinalClasses(enrichedList);
        sessionFinalCount = finalList.length;
        chrome.storage.local.set({ scrapedClasses: finalList, lastUsacSyncAt: Date.now() }, () => {
            broadcastMessageToDashboard({ type: "NEW_SCRAPED_CLASSES", classes: finalList });
            cleanupAutoScrapeTab();
        });
    }).catch(() => {
        cleanupAutoScrapeTab();
    });
}

function triggerBackgroundUsacScrape(options = {}) {
    if (autoScrapeTabId !== null) {
        broadcastMessageToDashboard({ type: "USAC_SYNC_STATUS", syncing: true });
        return;
    }

    sessionScrapedLinks = [];
    sessionScrapedSchedules = [];
    sessionDebugLogs = [];
    sessionFinalCount = 0;
    rootRedirectAttempts = 0;
    autoScrapeStep = "links";

    const targetYear = (options && options.year) ? String(options.year) : "2026";
    const targetPeriodCode = (options && options.periodCode) ? String(options.periodCode) : "05";
    const targetPeriodLabel = (options && options.period) ? String(options.period) : "segundo semestre";
    currentLinksUrl = `https://dashboardacademico.ingenieria.usac.edu.gt/cursos-en-linea?anio=${encodeURIComponent(targetYear)}&periodo=${encodeURIComponent(targetPeriodCode)}`;

    const testTarget = {
        year: targetYear,
        period: targetPeriodLabel,
        periodCode: targetPeriodCode
    };

    chrome.storage.local.set({ orbisTestTarget: testTarget }, () => {
        broadcastMessageToDashboard({ type: "USAC_SYNC_STATUS", syncing: true });
        chrome.tabs.create({
            url: currentLinksUrl,
            active: false
        }, (tab) => {
            if (chrome.runtime.lastError || !tab?.id) {
                cleanupAutoScrapeTab();
                return;
            }
            autoScrapeTabId = tab.id;
            autoScrapeTimeout = setTimeout(() => {
                chrome.tabs.get(autoScrapeTabId, (t) => {
                    if (!chrome.runtime.lastError && t) {
                        sessionDebugLogs.push({ source: "timeout", url: t.url || "", title: t.title || "" });
                    }
                    cleanupAutoScrapeTab();
                });
            }, 45000);
        });
    });
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (tabId !== autoScrapeTabId || changeInfo.status !== "complete" || !tab?.url) return;
    try {
        const u = new URL(tab.url);
        if (u.hostname === "dashboardacademico.ingenieria.usac.edu.gt" && (u.pathname === "/" || u.pathname === "" || u.pathname === "/dashboard")) {
            if (rootRedirectAttempts < 1) {
                rootRedirectAttempts += 1;
                const nextUrl = autoScrapeStep === "schedule"
                    ? "https://infoestudiantes.ingenieria.usac.edu.gt/horarioCursosAsignados"
                    : currentLinksUrl;
                chrome.tabs.update(tabId, { url: nextUrl }).catch(() => {});
            } else if (autoScrapeStep === "schedule") {
                sessionDebugLogs.push({
                    source: "schedule-redirect",
                    url: tab.url,
                    title: tab.title || "",
                    bodySnippet: "infoestudiantes redirigió al dashboard (sin sesión activa en infoestudiantes)"
                });
                advanceOrFinishAutoScrape(tabId);
            }
        }
    } catch (e) {}
});

chrome.tabs.onRemoved.addListener((tabId) => {
    if (tabId === autoScrapeTabId) {
        if (autoScrapeTimeout) {
            clearTimeout(autoScrapeTimeout);
            autoScrapeTimeout = null;
        }
        autoScrapeTabId = null;
        autoScrapeStep = null;
        broadcastMessageToDashboard({
            type: "USAC_SYNC_STATUS",
            syncing: false,
            count: sessionFinalCount,
            debug: sessionDebugLogs
        });
    }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log("[Background] Mensaje recibido:", message, "de tab:", sender.tab ? sender.tab.id : "no-tab");
    
    // Registrar el ID de la pestaña que envía la solicitud
    if (sender.tab && sender.tab.id) {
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
        const classes = Array.isArray(message.classes) ? message.classes : [];
        const senderTabId = sender.tab?.id;
        const source = message.source || "links";

        if (senderTabId && senderTabId === autoScrapeTabId) {
            if (source === "schedule") {
                sessionScrapedSchedules = classes;
            } else {
                sessionScrapedLinks = classes;
            }
            sendResponse({ ok: true });
            return;
        }

        enrichClassesWithOfficialSchedule(classes).then((enriched) => {
            const finalList = deduplicateFinalClasses(enriched);
            chrome.storage.local.set({ scrapedClasses: finalList, lastUsacSyncAt: Date.now() }, () => {
                broadcastMessageToDashboard({ type: "NEW_SCRAPED_CLASSES", classes: finalList });
            });
        }).catch(() => {});
        sendResponse({ ok: true });
        return;
    }

    if (message.type === "TRIGGER_AUTO_SCRAPE_USAC") {
        triggerBackgroundUsacScrape(message);
    }

    if (message.type === "USAC_SCRAPE_COMPLETE") {
        if (message.debug) {
            sessionDebugLogs.push(message.debug);
        }
        if (sender.tab?.id && sender.tab.id === autoScrapeTabId) {
            advanceOrFinishAutoScrape(sender.tab.id);
        }
    }

    if (message.type === "GET_SCRAPED_CLASSES") {
        chrome.storage.local.get({ scrapedClasses: [] }, (data) => {
            sendResponse({
                type: "NEW_SCRAPED_CLASSES",
                classes: Array.isArray(data.scrapedClasses) ? data.scrapedClasses : []
            });
        });
        return true;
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

});