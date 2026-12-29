(function () {
    const DAY_TOKENS = [
        { regex: /\b(domingo|dom)\b/i, day: 0 },
        { regex: /\b(lunes|lun)\b/i, day: 1 },
        { regex: /\b(martes|mar)\b/i, day: 2 },
        { regex: /\b(mi[eé]rcoles|mi[eé])\b/i, day: 3 },
        { regex: /\b(jueves|jue)\b/i, day: 4 },
        { regex: /\b(viernes|vie)\b/i, day: 5 },
        { regex: /\b(s[aá]bado|s[aá]b)\b/i, day: 6 }
    ];

    function parseDays(text) {
        if (!text) return [];
        const days = new Set();

        DAY_TOKENS.forEach(({ regex, day }) => {
            if (regex.test(text)) {
                days.add(day);
            }
        });

        if (days.size === 0) {
            const cleaned = text
                .replace(/\d{1,2}:\d{2}(?:\s*[ap]\.?m\.?)?/gi, " ")
                .replace(/[^\p{L}\s,/-]/gu, " ");
            const tokens = cleaned.split(/[\s,/-]+/).map(t => t.trim().toLowerCase()).filter(Boolean);
            const shortMap = {
                "d": 0, "do": 0,
                "l": 1, "lu": 1,
                "m": 2, "ma": 2,
                "mi": 3, "x": 3,
                "j": 4, "ju": 4,
                "v": 5, "vi": 5,
                "s": 6, "sa": 6
            };
            tokens.forEach(tok => {
                if (Object.prototype.hasOwnProperty.call(shortMap, tok)) {
                    days.add(shortMap[tok]);
                }
            });
        }

        return Array.from(days).sort((a, b) => a - b);
    }

    function to24Hour(hourStr, minStr, meridiem) {
        let h = parseInt(hourStr, 10);
        const m = parseInt(minStr, 10);
        if (Number.isNaN(h) || Number.isNaN(m)) return null;

        if (meridiem) {
            const mer = meridiem.toLowerCase().replace(/\./g, "");
            if (mer === "pm" && h < 12) h += 12;
            if (mer === "am" && h === 12) h = 0;
        }
        if (h < 0 || h > 23 || m < 0 || m > 59) return null;
        return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }

    function parseTimeRange(text) {
        if (!text) return null;
        const rangeMatch = text.match(/(\d{1,2}):(\d{2})\s*([ap]\.?m\.?)?\s*(?:-|–|—|a|al|hasta)\s*(\d{1,2}):(\d{2})\s*([ap]\.?m\.?)?/i);
        if (rangeMatch) {
            const startTime = to24Hour(rangeMatch[1], rangeMatch[2], rangeMatch[3]);
            const endTime = to24Hour(rangeMatch[4], rangeMatch[5], rangeMatch[6]);
            if (startTime && endTime) {
                return { startTime, endTime };
            }
        }

        const singleTimes = Array.from(text.matchAll(/(\d{1,2}):(\d{2})\s*([ap]\.?m\.?)?/gi));
        if (singleTimes.length >= 2) {
            const startTime = to24Hour(singleTimes[0][1], singleTimes[0][2], singleTimes[0][3]);
            const endTime = to24Hour(singleTimes[1][1], singleTimes[1][2], singleTimes[1][3]);
            if (startTime && endTime) {
                return { startTime, endTime };
            }
        }
        return null;
    }

    function detectPlatform(url) {
        const low = (url || "").toLowerCase();
        if (low.includes("meet.google.com")) return "Google Meet";
        if (low.includes("zoom.us")) return "Zoom";
        if (low.includes("teams.microsoft.com")) return "Microsoft Teams";
        return "Web";
    }

    function normalizeUrl(url) {
        if (!url) return "";
        const trimmed = url.trim();
        if (/^https?:\/\//i.test(trimmed)) return trimmed;
        return "";
    }

    function pickBestLink(container) {
        const anchors = Array.from(container.querySelectorAll("a[href]"));
        const priority = [
            a => a.href.includes("meet.google.com"),
            a => a.href.includes("zoom.us"),
            a => a.href.includes("teams.microsoft.com"),
            a => /^https?:\/\//i.test(a.href) && !a.href.includes("dashboardacademico.ingenieria.usac.edu.gt")
        ];
        for (const predicate of priority) {
            const match = anchors.find(predicate);
            if (match) return normalizeUrl(match.href);
        }

        const meetingUrlRegex = /https?:\/\/(?:meet\.google\.com|zoom\.us|teams\.microsoft\.com)[^\s"'<>]+/i;
        const attrNodes = Array.from(container.querySelectorAll("[onclick], [data-url], [data-href], [data-link]"));
        for (const node of attrNodes) {
            for (const attr of ["data-url", "data-href", "data-link", "onclick"]) {
                const val = node.getAttribute(attr) || "";
                const match = val.match(meetingUrlRegex);
                if (match) return normalizeUrl(match[0]);
            }
        }

        const textMatch = (container.innerText || "").match(meetingUrlRegex);
        if (textMatch) return normalizeUrl(textMatch[0]);

        return "";
    }

    function extractCode(text) {
        const match = (text || "").match(/\b(\d{3,4})\b/);
        return match ? match[1].padStart(4, "0") : "";
    }

    function extractSection(text) {
        const explicit = (text || "").match(/(?:secci[oó]n|sec\.?)\s*[:#-]?\s*([a-z0-9]{1,2})\b/i);
        if (explicit) return explicit[1].toUpperCase();
        const trimmed = (text || "").trim();
        if (/^[a-z0-9]{1,2}[+-]?$/i.test(trimmed)) return trimmed.toUpperCase();
        return "";
    }

    function formatCourseMeta(rawName, rowText, sectionText) {
        const cleanedRaw = (rawName || "").replace(/\s+/g, " ").trim();
        const code = extractCode(cleanedRaw) || extractCode(rowText);
        let name = cleanedRaw.replace(/^\d{3,5}\s*[-–—]?\s*/, "").trim();
        if (!name) return null;

        const isLab = /\b(lab|laboratorio|pr[aá]ctica|practica)\b/i.test(`${rowText} ${name}`);
        if (isLab && !/\b(lab|laboratorio|pr[aá]ctica|practica)\b/i.test(name)) {
            name = `Lab ${name}`;
        }

        const section = extractSection(sectionText) || extractSection(rowText);
        return { name, code, section, isLab };
    }

    function extractFromTables() {
        const results = [];
        const tables = Array.from(document.querySelectorAll("table"));

        tables.forEach(table => {
            const headerCells = Array.from(table.querySelectorAll("thead th, thead td"));
            const firstRowCells = headerCells.length > 0
                ? headerCells
                : Array.from(table.querySelector("tr")?.children || []);

            const headers = firstRowCells.map(c => (c.innerText || "").toLowerCase().trim());
            const colIndex = {
                name: headers.findIndex(h => /curso|materia|asignatura|nombre/.test(h)),
                type: headers.findIndex(h => /tipo|modalidad/.test(h)),
                section: headers.findIndex(h => /secci/.test(h)),
                days: headers.findIndex(h => /d[ií]a/.test(h)),
                start: headers.findIndex(h => /inicio|desde/.test(h)),
                end: headers.findIndex(h => /fin|hasta|salida/.test(h)),
                schedule: headers.findIndex(h => /horario|hora/.test(h)),
                link: headers.findIndex(h => /enlace|link|url|meet|clase|sala|reuni/.test(h))
            };

            const dayColPatterns = [
                { day: 0, regex: /^(do|dom|domingo)$/ },
                { day: 1, regex: /^(lu|lun|lunes)$/ },
                { day: 2, regex: /^(ma|mar|martes)$/ },
                { day: 3, regex: /^(mi|mie|mié|miercoles|miércoles)$/ },
                { day: 4, regex: /^(ju|jue|jueves)$/ },
                { day: 5, regex: /^(vi|vie|viernes)$/ },
                { day: 6, regex: /^(sa|sab|sáb|sabado|sábado)$/ }
            ];
            const perDayCols = [];
            headers.forEach((h, idx) => {
                const cleanH = h.replace(/\.+$/, "").trim();
                const found = dayColPatterns.find(p => p.regex.test(cleanH));
                if (found) perDayCols.push({ idx, day: found.day });
            });

            const rows = Array.from(table.querySelectorAll("tbody tr"));
            const bodyRows = rows.length > 0 ? rows : Array.from(table.querySelectorAll("tr")).slice(1);

            bodyRows.forEach(tr => {
                const cells = Array.from(tr.children);
                if (cells.length === 0) return;

                const rowText = (tr.innerText || "").replace(/\s+/g, " ").trim();
                const link = colIndex.link >= 0 && cells[colIndex.link]
                    ? (pickBestLink(cells[colIndex.link]) || pickBestLink(tr))
                    : pickBestLink(tr);

                const rawName = colIndex.name >= 0 && cells[colIndex.name]
                    ? cells[colIndex.name].innerText
                    : (cells[0]?.innerText || "");

                const typeText = colIndex.type >= 0 && cells[colIndex.type] ? cells[colIndex.type].innerText : "";
                const sectionText = colIndex.section >= 0 && cells[colIndex.section] ? cells[colIndex.section].innerText : "";

                const meta = formatCourseMeta(rawName, `${typeText} ${rowText}`, sectionText);
                if (!meta) return;

                let days = [];
                if (perDayCols.length >= 3) {
                    const daySet = new Set();
                    perDayCols.forEach(({ idx, day }) => {
                        const cellText = (cells[idx]?.innerText || "").trim().toLowerCase();
                        if (cellText && !/^(-+|0|no|false|n\/a)$/.test(cellText)) {
                            daySet.add(day);
                        }
                    });
                    days = Array.from(daySet).sort((a, b) => a - b);
                } else {
                    const daysSource = colIndex.days >= 0 && cells[colIndex.days]
                        ? cells[colIndex.days].innerText
                        : rowText;
                    days = parseDays(daysSource);
                }

                let timeRange = null;
                if (colIndex.start >= 0 && colIndex.end >= 0 && cells[colIndex.start] && cells[colIndex.end]) {
                    timeRange = parseTimeRange(`${cells[colIndex.start].innerText} - ${cells[colIndex.end].innerText}`);
                }
                if (!timeRange && colIndex.schedule >= 0 && cells[colIndex.schedule]) {
                    timeRange = parseTimeRange(cells[colIndex.schedule].innerText);
                }
                if (!timeRange) {
                    timeRange = parseTimeRange(rowText);
                }

                const hasIdentity = Boolean(meta.code || meta.section);
                if (!link && !timeRange && !(hasIdentity && days.length > 0)) return;

                results.push({
                    name: meta.name,
                    code: meta.code,
                    section: meta.section,
                    isLab: meta.isLab,
                    platform: detectPlatform(link),
                    url: link,
                    days: days.length > 0 ? days : [1, 2, 3, 4, 5],
                    startTime: timeRange ? timeRange.startTime : "07:00",
                    endTime: timeRange ? timeRange.endTime : "08:00",
                    hasExplicitSchedule: Boolean(timeRange && days.length > 0)
                });
            });
        });

        return results;
    }

    function extractFromCards() {
        const results = [];
        const anchors = Array.from(document.querySelectorAll(
            'a[href*="meet.google.com"], a[href*="zoom.us"], a[href*="teams.microsoft.com"]'
        ));

        anchors.forEach(anchor => {
            const url = normalizeUrl(anchor.href);
            if (!url) return;

            const card = anchor.closest('[class*="card"], article, li, [class*="curso"], [class*="course"], .row, tr') || anchor.parentElement?.parentElement;
            if (!card) return;

            const cardText = (card.innerText || "").replace(/\s+/g, " ").trim();
            const heading = card.querySelector("h1, h2, h3, h4, h5, strong, [class*='title'], [class*='name'], [class*='curso']");
            const rawName = heading ? heading.innerText : cardText.split(/[-|\n]/)[0];

            const meta = formatCourseMeta(rawName, cardText, "");
            if (!meta) return;

            const days = parseDays(cardText);
            const timeRange = parseTimeRange(cardText);

            results.push({
                name: meta.name,
                code: meta.code,
                section: meta.section,
                isLab: meta.isLab,
                platform: detectPlatform(url),
                url,
                days: days.length > 0 ? days : [1, 2, 3, 4, 5],
                startTime: timeRange ? timeRange.startTime : "07:00",
                endTime: timeRange ? timeRange.endTime : "08:00",
                hasExplicitSchedule: Boolean(timeRange && days.length > 0)
            });
        });

        return results;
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

    function deduplicateClasses(list) {
        const byKey = new Map();
        const seenUrls = new Set();

        list.forEach(item => {
            const normName = item.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
            const daysKey = (item.days || []).slice().sort((a, b) => a - b).join(",");
            const schedKey = `${item.startTime}|${item.endTime}|${daysKey}`;
            const key = `${normName}|${item.code}|${item.section}|${schedKey}`;
            const normUrl = normalizeMeetingUrl(item.url);
            const urlKey = normUrl ? `${normUrl}|${schedKey}` : "";

            const existing = byKey.get(key);
            if (existing) {
                if (!existing.url && item.url) {
                    existing.url = item.url;
                    existing.platform = item.platform;
                }
                if (!existing.code && item.code) existing.code = item.code;
                if (!existing.section && item.section) existing.section = item.section;
                return;
            }

            if (urlKey && seenUrls.has(urlKey)) return;
            if (urlKey) seenUrls.add(urlKey);
            byKey.set(key, { ...item });
        });

        return Array.from(byKey.values());
    }

    function extractCoursesFromDOM() {
        const fromTables = extractFromTables();
        const raw = fromTables.length > 0 ? fromTables : extractFromCards();
        return deduplicateClasses(raw);
    }

    function showSyncToast(count) {
        const existing = document.getElementById("orbis-sync-toast");
        if (existing) existing.remove();

        const toast = document.createElement("div");
        toast.id = "orbis-sync-toast";
        toast.textContent = `Orbis: ${count} ${count === 1 ? "clase sincronizada" : "clases sincronizadas"}`;
        Object.assign(toast.style, {
            position: "fixed",
            bottom: "18px",
            right: "18px",
            background: "#181818",
            color: "#f5f5f5",
            padding: "12px 16px",
            borderRadius: "12px",
            fontSize: "13px",
            fontWeight: "600",
            fontFamily: '"Google Sans Flex", "Google Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            boxShadow: "0 12px 32px rgba(0, 0, 0, 0.35)",
            zIndex: "999999"
        });
        document.body?.appendChild(toast);
        setTimeout(() => toast.remove(), 4000);
    }

    const scrapeSource = window.location.hostname.includes("infoestudiantes") ? "schedule" : "links";
    let lastSentHash = "";
    let debounceTimer = null;
    let hardCompleteTimer = null;
    let completeExtended = false;
    let completeSent = false;
    let testTarget = null;
    let testTargetAppliedAt = 0;
    let domObserver = null;

    function selectPeriodAndYear(targetYear, targetPeriodRegex, targetPeriodCode) {
        const selects = Array.from(document.querySelectorAll("select"));
        let changed = false;
        let changedForm = null;

        selects.forEach(sel => {
            const opts = Array.from(sel.options || []);
            const selName = (sel.name || sel.id || "").toLowerCase();
            const isYearSelect = selName === "anio" || opts.some(o => /\b20\d{2}\b/.test((o.textContent || "").trim()) || /^20\d{2}$/.test((o.value || "").trim()));
            const isPeriodSelect = selName === "periodo" || opts.some(o => /semestre|vacaci/i.test(o.textContent || ""));

            if (isYearSelect && targetYear) {
                const matchOpt = opts.find(o => (o.value || "").trim() === targetYear || (o.textContent || "").includes(targetYear));
                if (matchOpt && sel.value !== matchOpt.value) {
                    sel.value = matchOpt.value;
                    sel.dispatchEvent(new Event("input", { bubbles: true }));
                    sel.dispatchEvent(new Event("change", { bubbles: true }));
                    changed = true;
                    changedForm = changedForm || sel.closest("form");
                }
            } else if (isPeriodSelect && (targetPeriodCode || targetPeriodRegex)) {
                const matchOpt = (targetPeriodCode && opts.find(o => (o.value || "").trim() === targetPeriodCode))
                    || (targetPeriodRegex && opts.find(o => targetPeriodRegex.test((o.textContent || "").trim())));
                if (matchOpt && sel.value !== matchOpt.value) {
                    sel.value = matchOpt.value;
                    sel.dispatchEvent(new Event("input", { bubbles: true }));
                    sel.dispatchEvent(new Event("change", { bubbles: true }));
                    changed = true;
                    changedForm = changedForm || sel.closest("form");
                }
            }
        });

        if (changed) {
            if (hardCompleteTimer) {
                clearTimeout(hardCompleteTimer);
                hardCompleteTimer = null;
            }
            setTimeout(() => {
                const scope = changedForm || document;
                const btn = Array.from(scope.querySelectorAll("button, input[type='submit']")).find(b => {
                    if (!b.offsetWidth && !b.offsetHeight) return false;
                    const txt = (b.textContent || b.value || "").toLowerCase().trim();
                    return /\b(buscar|consultar|ver|filtrar|mostrar|cargar|aceptar)\b/.test(txt);
                });
                if (btn) {
                    btn.click();
                } else if (changedForm) {
                    changedForm.submit();
                }
            }, 250);
        }

        return changed;
    }

    function collectDebugInfo() {
        return {
            source: scrapeSource,
            url: window.location.href,
            title: document.title,
            selects: Array.from(document.querySelectorAll("select")).map(s => ({
                id: s.id,
                name: s.name,
                value: s.value,
                options: Array.from(s.options).slice(0, 12).map(o => ({ v: o.value, t: (o.textContent || "").trim() }))
            })),
            tables: document.querySelectorAll("table").length,
            rows: document.querySelectorAll("table tr").length,
            tableHeaders: Array.from(document.querySelectorAll("table")).slice(0, 2).map(t =>
                Array.from(t.querySelectorAll("thead th, thead td, tr:first-child th, tr:first-child td"))
                    .map(c => (c.innerText || "").replace(/\s+/g, " ").trim())
                    .filter(Boolean)
            ),
            meetLinks: document.querySelectorAll('a[href*="meet.google.com"]').length,
            bodySnippet: (document.body?.innerText || "").replace(/\s+/g, " ").trim().slice(0, 350)
        };
    }

    function emitComplete(count) {
        if (completeSent) return;
        completeSent = true;
        if (hardCompleteTimer) {
            clearTimeout(hardCompleteTimer);
            hardCompleteTimer = null;
        }
        if (debounceTimer) {
            clearTimeout(debounceTimer);
            debounceTimer = null;
        }
        if (domObserver) {
            domObserver.disconnect();
        }
        try {
            Promise.resolve(chrome.runtime.sendMessage({
                type: "USAC_SCRAPE_COMPLETE",
                count,
                source: scrapeSource,
                debug: collectDebugInfo()
            })).catch(() => {});
        } catch (e) {}
    }

    function runSync() {
        if (testTarget) {
            const periodRegex = /segundo|2do|semestre\s*2/i;
            const justChanged = selectPeriodAndYear(testTarget.year, periodRegex, testTarget.periodCode);
            if (justChanged) {
                testTargetAppliedAt = Date.now();
                if (!completeExtended && !completeSent) {
                    completeExtended = true;
                    hardCompleteTimer = setTimeout(() => {
                        if (!lastSentHash) emitComplete(0);
                    }, 8000);
                }
                setTimeout(runSync, 1200);
                return;
            }
            if (testTargetAppliedAt && Date.now() - testTargetAppliedAt < 1100) {
                return;
            }
        }

        const classes = extractCoursesFromDOM();
        if (classes.length === 0) {
            const bodyText = (document.body?.innerText || "").toLowerCase();
            if (bodyText.includes("no tienes cursos asignados")) {
                emitComplete(0);
            }
            return;
        }

        const hash = JSON.stringify(classes);
        if (hash === lastSentHash) return;
        lastSentHash = hash;

        try {
            chrome.runtime.sendMessage({ type: "NEW_SCRAPED_CLASSES", classes, source: scrapeSource }, () => {
                if (!chrome.runtime.lastError) {
                    showSyncToast(classes.length);
                }
                emitComplete(classes.length);
            });
        } catch (e) {}
    }

    function scheduleSync() {
        if (completeSent) return;
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(runSync, 500);
    }

    function startScraper() {
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", scheduleSync);
        } else {
            scheduleSync();
        }

        hardCompleteTimer = setTimeout(() => {
            if (!lastSentHash) {
                emitComplete(0);
            }
        }, testTarget ? 12000 : 8000);

        domObserver = new MutationObserver(scheduleSync);
        if (document.documentElement) {
            domObserver.observe(document.documentElement, { childList: true, subtree: true });
        }
        setTimeout(() => domObserver?.disconnect(), 20000);
    }

    try {
        chrome.storage.local.get({ orbisTestTarget: null }, (data) => {
            testTarget = data?.orbisTestTarget || null;
            startScraper();
        });
    } catch (e) {
        startScraper();
    }
})();
