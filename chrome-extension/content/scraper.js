(function () {
    const MONTHS = {
        "enero": "01", "febrero": "02", "marzo": "03", "abril": "04",
        "mayo": "05", "junio": "06", "julio": "07", "agosto": "08",
        "septiembre": "09", "octubre": "10", "noviembre": "11", "diciembre": "12"
    };

    const EXCLUDED_MOD_REGEX = /\/mod\/(forum|quiz|chat|attendance|feedback|choice|url|resource|page|folder|bigbluebuttonbn|bbb|lti|h5pactivity|glossary|wiki|workshop|survey|lesson|book|scorm)\//i;
    const EXCLUDED_TEXT_REGEX = /\b(foro|forum|discusi[oó]n|cuestionario|quiz|encuesta|asistencia|chat|videoconferencia|reuni[oó]n|enlace|recurso|carpeta)\b/i;

    function isAssignmentLink(href) {
        return /\/mod\/assign\//i.test(href || "");
    }

    function isExcludedActivityLink(href) {
        return EXCLUDED_MOD_REGEX.test(href || "");
    }

    function isExcludedText(text) {
        return EXCLUDED_TEXT_REGEX.test(text || "");
    }

    function extractAssignId(href) {
        const match = (href || "").match(/\/mod\/assign\/[^?#]*[?&]id=(\d+)/i);
        return match ? match[1] : "";
    }

    function normalizeTextKey(str) {
        return (str || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]/g, "")
            .trim();
    }

    function parseSpanishDate(rawText) {
        if (!rawText) return "";
        const match = rawText.match(/(\d{1,2})\s+de\s+([a-zA-Z]+)(?:\s+de\s+(\d{4}))?/i);
        if (!match) return "";
        const day = match[1].padStart(2, "0");
        const month = MONTHS[match[2].toLowerCase()] || "01";
        const year = match[3] || new Date().getFullYear();
        return `${year}-${month}-${day}`;
    }

    function getTodayDateStr() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }

    function extractTimeHHMM(rawText) {
        const match = (rawText || "").match(/\b(\d{1,2}):(\d{2})\b/);
        if (!match) return "";
        return `${match[1].padStart(2, "0")}:${match[2]}`;
    }

    function isDeadlineExpired(dateStr, timeStr = "") {
        if (!dateStr) return false;
        const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) return false;
        if (timeStr && /^\d{1,2}:\d{2}$/.test(timeStr)) {
            const [hh, mm] = timeStr.split(":").map(Number);
            const due = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), hh, mm, 59, 999);
            return due.getTime() < Date.now();
        }
        return dateStr < getTodayDateStr();
    }

    function cleanTaskTitle(raw) {
        return (raw || "")
            .replace(/\s+(Tarea|Asignaci[oó]n)$/i, "")
            .replace(/\s+/g, " ")
            .trim();
    }

    function extractUediTasks() {
        const tasks = [];

        const courseTitleNode = document.querySelector("h1") || document.querySelector(".page-header-headings h1");
        const defaultSubject = courseTitleNode ? courseTitleNode.innerText.trim() : "UEDi";

        // 1. Tareas de la página de curso individual (estrictamente mod/assign)
        const courseTaskNodes = document.querySelectorAll(".activity.assign, .activity.modtype_assign, .activity-item[data-activityname]");
        courseTaskNodes.forEach(node => {
            const link = node.querySelector('a[href*="/mod/assign/"]') || node.querySelector("a[href]");
            const href = link?.href || "";

            if (href && isExcludedActivityLink(href)) return;

            const isAssignNode = node.classList.contains("assign")
                || node.classList.contains("modtype_assign")
                || Boolean(node.closest(".modtype_assign"))
                || isAssignmentLink(href);

            if (!isAssignNode) return;

            const titleNode = node.querySelector(".instancename") || node.querySelector('[data-region="activity-name"]') || link;
            if (!titleNode) return;

            const text = cleanTaskTitle(titleNode.innerText);
            if (!text) return;

            const dateNode = node.querySelector(".text-date") || node.querySelector(".activity-dates") || node.querySelector('[data-region="activity-dates"]');
            const dateRaw = dateNode ? dateNode.innerText : "";
            const deadline = dateRaw ? parseSpanishDate(dateRaw) : "";
            const deadlineTime = dateRaw ? extractTimeHHMM(dateRaw) : "";
            if (isDeadlineExpired(deadline, deadlineTime)) return;

            tasks.push({
                assignId: extractAssignId(href),
                url: isAssignmentLink(href) ? href : "",
                text,
                deadline,
                subject: defaultSubject,
                priority: "alta"
            });
        });

        // 2. Tareas del bloque de Línea de Tiempo (Timeline) — excluir foros, cuestionarios y otros módulos
        const timelineItems = document.querySelectorAll('[data-region="event-list-item"], .event-list-item, .list-group-item.timeline-event-list-item');
        timelineItems.forEach(el => {
            const anchors = Array.from(el.querySelectorAll("a[href]"));
            if (anchors.some(a => isExcludedActivityLink(a.href))) return;

            const assignLink = anchors.find(a => isAssignmentLink(a.href));
            const hasAssignMarker = Boolean(
                assignLink
                || el.querySelector('img[src*="/assign/"], [data-event-component="mod_assign"], .icon[src*="assign"]')
            );
            if (!hasAssignMarker) return;

            const titleNode = assignLink
                || el.querySelector(".event-name")
                || el.querySelector(".text-truncate")
                || el.querySelector("a.text-truncate")
                || el.querySelector("h3.name a")
                || el.querySelector("a");

            if (!titleNode || !titleNode.innerText.trim()) return;

            const text = cleanTaskTitle(titleNode.innerText);
            if (!text) return;

            const anchor = assignLink || el.querySelector("a");
            const ariaLabel = anchor?.getAttribute("aria-label") || "";
            const eventSubtitle = (el.querySelector("small, .text-muted, .event-description")?.innerText || "");
            if (/\b(foro|forum|cuestionario|quiz)\b/i.test(`${ariaLabel} ${eventSubtitle}`) || isExcludedText(ariaLabel)) {
                return;
            }

            let dateText = "";
            const wrapper = el.closest('[data-region="event-list-wrapper"]') || el.closest(".event-list-wrapper");
            if (wrapper) {
                const dateHeader = wrapper.querySelector('[data-region="event-list-content-date"]') || wrapper.querySelector("h5, h4, h3, h6");
                if (dateHeader) dateText = dateHeader.textContent || "";
            }

            if (ariaLabel) {
                const ariaMatch = ariaLabel.match(/(\d{1,2})\s+de\s+([a-zA-Z]+)\s+de\s+(\d{4})/i);
                if (ariaMatch) {
                    dateText = ariaMatch[0];
                }
            }

            if (!dateText || !/\d{1,2}\s+de\s+[a-zA-Z]+/i.test(dateText)) {
                const matchExplicit = el.innerText.match(/(\d{1,2})\s+de\s+([a-zA-Z]+)(?:\s+de\s+(\d{4}))?/i);
                if (matchExplicit) dateText = matchExplicit[0];
            }

            let deadline = parseSpanishDate(dateText);
            const deadlineTime = extractTimeHHMM(el.innerText);
            if (isDeadlineExpired(deadline, deadlineTime)) return;

            if (!deadline) {
                deadline = getTodayDateStr();
            }

            let subject = defaultSubject;
            const courseAnchors = anchors.filter(a => a.href.includes("course/view.php"));
            if (courseAnchors.length > 0) {
                subject = courseAnchors[courseAnchors.length - 1].innerText.trim();
            } else {
                const smalls = Array.from(el.querySelectorAll("small"));
                let foundInSmall = false;
                for (const small of smalls) {
                    const txt = small.innerText.trim();
                    if (txt.includes("·")) {
                        const parts = txt.split("·");
                        subject = parts[parts.length - 1].trim();
                        foundInSmall = true;
                        break;
                    }
                }
                if (!foundInSmall) {
                    const courseNode = el.querySelector(".text-muted a") || el.querySelector("small.text-truncate") || el.querySelector(".course-name") || el.querySelector(".course-title");
                    if (courseNode) subject = courseNode.innerText.trim();
                }
            }

            subject = (subject || defaultSubject).replace(/^Curso:\s*/i, "").trim() || defaultSubject;

            tasks.push({
                assignId: extractAssignId(assignLink?.href || ""),
                url: assignLink?.href || "",
                text,
                deadline,
                subject,
                priority: "alta"
            });
        });

        const seen = new Set();
        return tasks.filter(task => {
            const key = task.assignId
                ? `id:${task.assignId}`
                : `${normalizeTextKey(task.text)}|${task.deadline || ""}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }

    let lastSentHash = "";
    let debounceTimer = null;

    function syncUediTasks() {
        const tasks = extractUediTasks();
        if (tasks.length === 0) return;

        const hash = JSON.stringify(tasks);
        if (hash === lastSentHash) return;
        lastSentHash = hash;

        try {
            chrome.runtime.sendMessage({
                type: "NEW_SCRAPED_TASKS",
                tasks
            });
        } catch (e) {}
    }

    function scheduleTaskSync() {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(syncUediTasks, 800);
    }

    window.addEventListener("load", () => {
        setTimeout(syncUediTasks, 2500);
        setTimeout(syncUediTasks, 6000);

        if (document.body) {
            const observer = new MutationObserver(scheduleTaskSync);
            observer.observe(document.body, { childList: true, subtree: true });
            setTimeout(() => observer.disconnect(), 15000);
        }
    });
})();
