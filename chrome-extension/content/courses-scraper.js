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

    const MEET_URL_REGEX = /(?:https?:\/\/|\/\/)?meet\.google\.com\/(?:lookup\/)?[a-z0-9][a-z0-9_-]*(?:\?[^\s"'<>(),;\\]*)?/i;
    const OTHER_MEETING_URL_REGEX = /(?:https?:\/\/|\/\/)?(?:(?:[a-z0-9-]+\.)?zoom\.us\/(?:j|my|s|wc)\/[^\s"'<>(),;\\]+|teams\.microsoft\.com\/l\/meetup-join\/[^\s"'<>(),;\\]+|teams\.microsoft\.com\/[^\s"'<>(),;\\]+)/i;

    function isExcludedPortalUrl(url) {
        try {
            const host = new URL(url).hostname.toLowerCase();
            return host.includes("ingenieria.usac.edu.gt");
        } catch {
            return /ingenieria\.usac\.edu\.gt/i.test(url || "");
        }
    }

    function normalizeUrl(url) {
        if (!url) return "";
        let trimmed = String(url).trim().replace(/&amp;/gi, "&").replace(/[.,;)\]]+$/, "");
        if (/^\/\//.test(trimmed)) trimmed = `https:${trimmed}`;
        if (!/^https?:\/\//i.test(trimmed)) {
            if (/^(?:meet\.google\.com|(?:[a-z0-9-]+\.)?zoom\.us|teams\.microsoft\.com)\//i.test(trimmed)) {
                trimmed = `https://${trimmed}`;
            } else {
                return "";
            }
        }
        try {
            const parsed = new URL(trimmed);
            if (!/^https?:$/i.test(parsed.protocol)) return "";
            if (isExcludedPortalUrl(parsed.toString())) return "";
            return parsed.toString();
        } catch {
            return "";
        }
    }

    function isValidMeetUrl(url) {
        if (!url) return false;
        try {
            const u = new URL(url);
            return u.hostname.toLowerCase() === "meet.google.com" && u.pathname.replace(/\/+$/, "").length > 1;
        } catch {
            return false;
        }
    }

    function isValidMeetingUrl(url) {
        if (!url || isExcludedPortalUrl(url)) return false;
        try {
            const u = new URL(url);
            const host = u.hostname.toLowerCase();
            const path = u.pathname.replace(/\/+$/, "");
            if (host === "meet.google.com") return path.length > 1;
            if (host === "zoom.us" || host.endsWith(".zoom.us")) return path.length > 1;
            if (host === "teams.microsoft.com" || host.endsWith(".teams.microsoft.com")) return path.length > 1;
            return false;
        } catch {
            return false;
        }
    }

    function decodeCandidate(raw) {
        let decoded = String(raw || "");
        for (let i = 0; i < 2; i += 1) {
            if (!/%[0-9a-f]{2}/i.test(decoded)) break;
            try {
                const next = decodeURIComponent(decoded);
                if (next === decoded) break;
                decoded = next;
            } catch {
                break;
            }
        }
        return decoded;
    }

    function findUrlByRegex(raw, regex, validator) {
        if (!raw) return "";
        const source = String(raw);
        const candidates = [source];
        const decoded = decodeCandidate(source);
        if (decoded !== source) candidates.push(decoded);

        for (const candidate of candidates) {
            const match = candidate.match(regex);
            if (!match) continue;
            const normalized = normalizeUrl(match[0]);
            if (normalized && validator(normalized)) return normalized;
        }
        return "";
    }

    function findMeetingLinkByRegex(container, regex, validator) {
        const anchors = Array.from(container.querySelectorAll("a[href]"));
        for (const a of anchors) {
            const direct = normalizeUrl(a.href);
            if (direct && validator(direct)) return direct;
            const fromHref = findUrlByRegex(a.getAttribute("href") || "", regex, validator);
            if (fromHref) return fromHref;
        }

        const attrNames = [
            "data-url",
            "data-href",
            "data-link",
            "data-meet",
            "data-clipboard-text",
            "onclick",
            "title",
            "aria-label",
            "value"
        ];
        const nodes = Array.from(container.querySelectorAll("*"));
        for (const node of nodes) {
            for (const attr of attrNames) {
                const val = node.getAttribute(attr);
                if (!val) continue;
                const found = findUrlByRegex(val, regex, validator);
                if (found) return found;
            }
            if (node.dataset) {
                for (const val of Object.values(node.dataset)) {
                    if (!val) continue;
                    const found = findUrlByRegex(val, regex, validator);
                    if (found) return found;
                }
            }
        }

        return findUrlByRegex(container.innerText || container.textContent || "", regex, validator);
    }

    function pickBestLink(container) {
        if (!container) return "";
        const meetUrl = findMeetingLinkByRegex(container, MEET_URL_REGEX, isValidMeetUrl);
        if (meetUrl) return meetUrl;

        return findMeetingLinkByRegex(container, OTHER_MEETING_URL_REGEX, isValidMeetingUrl);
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
            const findLinkCol = () => {
                const meetIdx = headers.findIndex(h => /meet/.test(h));
                if (meetIdx >= 0) return meetIdx;
                const otherMeetingIdx = headers.findIndex(h => /zoom|teams|sala|reuni/.test(h));
                if (otherMeetingIdx >= 0) return otherMeetingIdx;
                return headers.findIndex(h => /enlace|link|url|clase/.test(h) && !/uedi|moodle|portal|campus/.test(h));
            };
            const colIndex = {
                code: headers.findIndex(h => /c[oó]digo|cod\.?/.test(h)),
                name: headers.findIndex(h => /curso|materia|asignatura|nombre/.test(h)),
                type: headers.findIndex(h => /tipo|modalidad/.test(h)),
                section: headers.findIndex(h => /secci/.test(h)),
                days: headers.findIndex(h => /d[ií]a/.test(h)),
                start: headers.findIndex(h => /inicio|desde/.test(h)),
                end: headers.findIndex(h => /fin|hasta|salida/.test(h)),
                schedule: headers.findIndex(h => /horario|hora/.test(h)),
                link: findLinkCol()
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
                const cellLink = colIndex.link >= 0 && cells[colIndex.link] ? pickBestLink(cells[colIndex.link]) : "";
                const rowLink = pickBestLink(tr);
                const link = isValidMeetUrl(cellLink) ? cellLink : (isValidMeetUrl(rowLink) ? rowLink : (cellLink || rowLink));

                const rawName = colIndex.name >= 0 && cells[colIndex.name]
                    ? cells[colIndex.name].innerText
                    : (cells[0]?.innerText || "");
                const codeText = colIndex.code >= 0 && cells[colIndex.code] ? cells[colIndex.code].innerText : "";

                const typeText = colIndex.type >= 0 && cells[colIndex.type] ? cells[colIndex.type].innerText : "";
                const sectionText = colIndex.section >= 0 && cells[colIndex.section] ? cells[colIndex.section].innerText : "";

                const meta = formatCourseMeta(rawName, `${codeText} ${typeText} ${rowText}`, sectionText);
                if (!meta) return;
                if (codeText) {
                    const explicitCode = extractCode(codeText);
                    if (explicitCode) meta.code = explicitCode;
                }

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
        const anchors = [
            ...Array.from(document.querySelectorAll('a[href*="meet.google.com"]')),
            ...Array.from(document.querySelectorAll('a[href*="zoom.us"], a[href*="teams.microsoft.com"]'))
        ];

        anchors.forEach(anchor => {
            const url = normalizeUrl(anchor.href);
            if (!url || !isValidMeetingUrl(url)) return;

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
    const EMPTY_STATE_PATTERNS = [
        /no\s+tienes?\s+cursos/i,
        /no\s+se\s+encontraron\s+(?:cursos|resultados|registros|asignaciones|datos)/i,
        /no\s+hay\s+(?:cursos|resultados|registros|asignaciones|datos)/i,
        /sin\s+(?:cursos|resultados|registros|asignaciones|datos)/i,
        /no\s+existen\s+(?:cursos|resultados|registros|asignaciones|datos)/i,
        /ning[uú]n\s+(?:curso|resultado|registro)/i
    ];
    let lastSentHash = "";
    let debounceTimer = null;
    let hardCompleteTimer = null;
    let maxWaitTimer = null;
    let completeSent = false;
    let testTarget = null;
    let testTargetAppliedAt = 0;
    let periodSelectAttempted = false;
    let domObserver = null;
    const scraperStartedAt = Date.now();

    function armHardCompleteTimer(delayMs) {
        if (completeSent) return;
        if (hardCompleteTimer) {
            clearTimeout(hardCompleteTimer);
        }
        hardCompleteTimer = setTimeout(() => {
            if (!lastSentHash) emitComplete(0);
        }, delayMs);
    }

    function hasEmptyState(bodyText) {
        if (!bodyText || /\b(cargando|buscando|loading|espere)\b/i.test(bodyText)) {
            return false;
        }
        if (EMPTY_STATE_PATTERNS.some(re => re.test(bodyText))) {
            return true;
        }
        const elapsed = Date.now() - (testTargetAppliedAt || scraperStartedAt);
        if (elapsed >= 3000) {
            const tables = Array.from(document.querySelectorAll("table"));
            if (tables.length > 0) {
                const hasRealDataRow = tables.some(table => {
                    const bodyRows = Array.from(table.querySelectorAll("tbody tr"));
                    const rows = bodyRows.length > 0 ? bodyRows : Array.from(table.querySelectorAll("tr")).slice(1);
                    return rows.some(tr => {
                        const text = (tr.innerText || "").replace(/\s+/g, " ").trim();
                        return text.length > 0 && !/^(no\s+hay|sin\s+datos|ning[uú]n|empty)/i.test(text);
                    });
                });
                if (!hasRealDataRow) return true;
            }
        }
        return false;
    }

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
            armHardCompleteTimer(8000);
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
        if (maxWaitTimer) {
            clearTimeout(maxWaitTimer);
            maxWaitTimer = null;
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
        if (testTarget && !periodSelectAttempted) {
            const periodRegex = /segundo|2do|semestre\s*2/i;
            const justChanged = selectPeriodAndYear(testTarget.year, periodRegex, testTarget.periodCode);
            if (justChanged) {
                periodSelectAttempted = true;
                testTargetAppliedAt = Date.now();
                armHardCompleteTimer(8000);
                setTimeout(runSync, 1500);
                return;
            }
        }

        if (testTargetAppliedAt && Date.now() - testTargetAppliedAt < 1400) {
            return;
        }

        const classes = extractCoursesFromDOM();
        if (classes.length === 0) {
            const bodyText = (document.body?.innerText || "").toLowerCase();
            if (hasEmptyState(bodyText)) {
                emitComplete(0);
            }
            return;
        }

        const hash = JSON.stringify(classes);
        if (hash === lastSentHash) return;
        lastSentHash = hash;

        let fallbackCompleteTimer = null;
        try {
            fallbackCompleteTimer = setTimeout(() => emitComplete(classes.length), 3000);
            chrome.runtime.sendMessage({ type: "NEW_SCRAPED_CLASSES", classes, source: scrapeSource }, () => {
                if (fallbackCompleteTimer) {
                    clearTimeout(fallbackCompleteTimer);
                    fallbackCompleteTimer = null;
                }
                if (!chrome.runtime.lastError) {
                    showSyncToast(classes.length);
                }
                emitComplete(classes.length);
            });
        } catch (e) {
            if (fallbackCompleteTimer) {
                clearTimeout(fallbackCompleteTimer);
                fallbackCompleteTimer = null;
            }
            emitComplete(classes.length);
        }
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

        armHardCompleteTimer(testTarget ? 10000 : 7000);
        maxWaitTimer = setTimeout(() => {
            if (!lastSentHash) {
                emitComplete(0);
            }
        }, 15000);

        domObserver = new MutationObserver(scheduleSync);
        if (document.documentElement) {
            domObserver.observe(document.documentElement, { childList: true, subtree: true });
        }
        setTimeout(() => domObserver?.disconnect(), 16000);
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
