import { customAlert } from "../core/alerts.js";
import { notify } from "../core/notifications.js";

function escapeHtml(text) {
    return String(text ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function formatInlineMarkdown(rawText) {
    let text = escapeHtml(rawText);

    // Preservar bloques de código en línea antes de aplicar otros formatos.
    const codeTokens = [];
    text = text.replace(/`([^`]+)`/g, (_, code) => {
        const token = `\u0000CODE${codeTokens.length}\u0000`;
        codeTokens.push(`<code>${code}</code>`);
        return token;
    });

    text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/__([^_]+)__/g, "<strong>$1</strong>");
    text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    text = text.replace(/(^|[^_])_([^_\n]+)_/g, "$1<em>$2</em>");

    codeTokens.forEach((html, idx) => {
        text = text.replace(`\u0000CODE${idx}\u0000`, html);
    });

    return text;
}

function renderMarkdown(markdown) {
    const source = String(markdown ?? "").replace(/\r\n/g, "\n");
    if (!source.trim()) {
        return '<p class="waiting-text">Sin apuntes guardados</p>';
    }

    const lines = source.split("\n");
    const out = [];
    let inCode = false;
    let codeLang = "";
    let codeLines = [];
    let listType = null;

    const closeList = () => {
        if (listType) {
            out.push(`</${listType}>`);
            listType = null;
        }
    };

    for (const line of lines) {
        const fenceMatch = line.match(/^```(\w*)\s*$/);
        if (fenceMatch) {
            closeList();
            if (inCode) {
                const langClass = codeLang ? ` class="language-${escapeHtml(codeLang)}"` : "";
                out.push(`<pre><code${langClass}>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
                inCode = false;
                codeLang = "";
                codeLines = [];
            } else {
                inCode = true;
                codeLang = fenceMatch[1] || "";
            }
            continue;
        }

        if (inCode) {
            codeLines.push(line);
            continue;
        }

        const trimmed = line.trim();
        if (!trimmed) {
            closeList();
            continue;
        }

        if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
            closeList();
            out.push("<hr>");
            continue;
        }

        const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
        if (headingMatch) {
            closeList();
            const level = headingMatch[1].length;
            out.push(`<h${level}>${formatInlineMarkdown(headingMatch[2])}</h${level}>`);
            continue;
        }

        const quoteMatch = trimmed.match(/^>\s?(.*)$/);
        if (quoteMatch) {
            closeList();
            out.push(`<blockquote>${formatInlineMarkdown(quoteMatch[1])}</blockquote>`);
            continue;
        }

        const ulMatch = trimmed.match(/^[-*+]\s+(.+)$/);
        if (ulMatch) {
            if (listType !== "ul") {
                closeList();
                out.push("<ul>");
                listType = "ul";
            }
            out.push(`<li>${formatInlineMarkdown(ulMatch[1])}</li>`);
            continue;
        }

        const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
        if (olMatch) {
            if (listType !== "ol") {
                closeList();
                out.push("<ol>");
                listType = "ol";
            }
            out.push(`<li>${formatInlineMarkdown(olMatch[1])}</li>`);
            continue;
        }

        closeList();
        out.push(`<p>${formatInlineMarkdown(trimmed)}</p>`);
    }

    if (inCode) {
        const langClass = codeLang ? ` class="language-${escapeHtml(codeLang)}"` : "";
        out.push(`<pre><code${langClass}>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
    }
    closeList();

    return out.join("\n");
}

function getLocalApiBase() {
    return window.location.protocol.startsWith("http") ? "" : "http://localhost:5500";
}

function setAutoStatusPill(text, stateClass = "") {
    const pill = document.getElementById("notes-auto-status");
    const label = document.getElementById("notes-auto-status-text");
    if (label && text) {
        label.textContent = text;
    }
    if (pill) {
        pill.classList.remove("is-connected", "is-working", "is-error");
        if (stateClass) {
            pill.classList.add(stateClass);
        }
    }
}

async function fetchWithRetry(url, options, maxRetries = 5) {
    for (let i = 0; i < maxRetries; i++) {
        const response = await fetch(url, options);
        const data = await response.json().catch(() => ({}));

        if (response.ok && !data.error) {
            return data;
        }

        const errorMessage = data.error?.message || "Error en la API";

        if (response.status === 401 || response.status === 403 || errorMessage.toLowerCase().includes("authentication")) {
            if (errorMessage.toLowerCase().includes("billing")) {
                throw new Error("El proyecto de Google Cloud requiere facturación habilitada: " + errorMessage);
            }
            throw new Error("Problema de autenticación. Verifica tu API Key: " + errorMessage);
        }

        const isQuotaError = response.status === 503 || response.status === 429 || errorMessage.toLowerCase().includes("quota") || errorMessage.toLowerCase().includes("exceeded");

        if (isQuotaError && i < maxRetries - 1) {
            let waitTime = Math.pow(2, i) * 1500;
            const retryMatch = errorMessage.match(/retry in ([\d\.]+)s/i);
            if (retryMatch) {
                waitTime = (parseFloat(retryMatch[1]) * 1000) + 2000;
            }
            setAutoStatusPill(`Reintentando IA en ${Math.ceil(waitTime / 1000)}s...`, "is-working");
            await new Promise(res => setTimeout(res, waitTime));
        } else {
            throw new Error(errorMessage);
        }
    }
    throw new Error("Se agotaron los reintentos automáticos.");
}

async function callAIForSummary(apiKey, promptText) {
    const geminiModels = [
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash",
        "gemini-flash-lite-latest",
        "gemini-flash-latest",
        "gemini-2.5-flash"
    ];

    if (apiKey.startsWith("AIza") || apiKey.startsWith("AQ.")) {
        let lastErr = null;

        // Intentar primero con Google AI Studio (funciona también con claves AQ. sin facturación).
        for (const model of geminiModels) {
            try {
                const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
                const data = await fetchWithRetry(url, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: promptText }] }]
                    })
                });
                const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
                if (!text.trim()) throw new Error(`${model} devolvió una respuesta vacía.`);
                return text.trim();
            } catch (err) {
                lastErr = err;
                if (err.message.includes("autenticación")) break;
            }
        }

        // Respaldo a Vertex AI únicamente para claves AQ. vinculadas a proyectos con facturación.
        if (apiKey.startsWith("AQ.")) {
            for (const model of geminiModels) {
                try {
                    const data = await fetchWithRetry(`${getLocalApiBase()}/api/ai/vertex`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            apiKey,
                            model,
                            contents: [{ role: "user", parts: [{ text: promptText }] }]
                        })
                    });
                    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
                    if (!text.trim()) throw new Error(`${model} devolvió una respuesta vacía.`);
                    return text.trim();
                } catch (err) {
                    lastErr = err;
                    if (err.message.includes("autenticación") || err.message.includes("facturación")) throw err;
                }
            }
            throw lastErr || new Error("No se pudo generar el resumen con Gemini.");
        }

        throw lastErr || new Error("No se pudo generar el resumen con Gemini.");
    }

    if (apiKey.startsWith("gsk_")) {
        const data = await fetchWithRetry("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "llama-3.3-70b-versatile",
                messages: [{ role: "user", content: promptText }]
            })
        });
        const text = data.choices?.[0]?.message?.content || "";
        if (!text.trim()) throw new Error("Groq devolvió una respuesta vacía.");
        return text.trim();
    }

    const data = await fetchWithRetry("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": window.location.href || "http://localhost:5500",
            "X-Title": "Orbis"
        },
        body: JSON.stringify({
            model: "openrouter/free",
            messages: [{ role: "user", content: promptText }]
        })
    });
    const text = data.choices?.[0]?.message?.content || "";
    if (!text.trim()) throw new Error("OpenRouter devolvió una respuesta vacía.");
    return text.trim();
}

function buildSummaryPrompt(courseName, classType, dateStr, manualNotes, transcriptText) {
    return `Eres un asistente académico universitario. A partir de la siguiente transcripción de Google Meet${manualNotes ? " y los apuntes manuales del estudiante" : ""}, redacta apuntes universitarios limpios y completos en Markdown estándar.

Reglas estrictas:
- NO uses sintaxis propietaria de Obsidian (NO uses [[enlaces dobles]], NO uses bloques > [!NOTE] ni callouts). Usa únicamente Markdown estándar.
- Filtra y elimina saludos, pruebas de audio ("me escuchan", "se cortó"), interrupciones técnicas y muletillas.
- Incluye exactamente estas secciones en orden:
# ${courseName} — [Tema Principal de la Clase]
**Fecha:** ${dateStr} | **Tipo:** ${classType} | **Curso:** ${courseName}

## Resumen Ejecutivo
(3 a 5 líneas sintetizando el propósito y conceptos centrales de la sesión)

## Desarrollo Académico por Secciones
(Subtítulos numerados ### 1., ### 2., etc., con definiciones en negrita, detalles, pasos y ejemplos mencionados en clase)

## Fórmulas, Sintaxis o Puntos Clave
(Bloques de código o fórmulas relevantes si las hubo; si no hubo, omite ejemplos inventados y resume los conceptos clave)

## Conclusiones y Síntesis Final
(Ideas fuerza de cierre)

## Fechas, Tareas, Exámenes y Anuncios
(Lista de tareas, exámenes o fechas mencionadas; si no se mencionó ninguno, indica explícitamente: "No se asignaron tareas ni evaluaciones en esta sesión.")

${manualNotes ? `### Apuntes manuales del estudiante:\n${manualNotes}\n\n` : ""}### Transcripción de la clase:\n${transcriptText}`;
}

function formatCleanMarkdownNote(summaryMd, manualNotes, transcriptText, courseName, classType, topicName) {
    const now = new Date();
    const dateStr = now.toISOString().split("T")[0];
    const cleanCourse = courseName || "Curso General";
    const cleanTopic = topicName || "Sesión de Clase";
    const cleanType = classType || "Clase Magistral";

    let bodySection = (summaryMd || "").trim();
    if (!bodySection) {
        const fallbackNotes = (manualNotes || "").trim() || "*No se generó resumen automático para esta sesión.*";
        bodySection = `# ${cleanCourse} — ${cleanTopic}\n\n**Fecha:** ${dateStr} | **Tipo:** ${cleanType} | **Curso:** ${cleanCourse}\n\n## Apuntes\n\n${fallbackNotes}`;
    }

    const cleanTranscript = (transcriptText || "").trim()
        || "*Sin transcripción registrada en esta sesión.*";

    return `${bodySection}

---

## Transcripción de la Clase

\`\`\`text
${cleanTranscript}
\`\`\`
`;
}

function extractMeetCode(str) {
    const match = (str || "").match(/\b([a-z]{3}-[a-z]{4}-[a-z]{3})\b/i);
    return match ? match[1].toLowerCase() : "";
}

function isRawMeetCode(str) {
    return /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/i.test((str || "").trim());
}

function resolveCourseAndType(incomingClassName, notesText, transcriptText, incomingUrl = "") {
    let cleanedTitle = (incomingClassName || "")
        .replace(/^Meet\s*[-–—]\s*/i, "")
        .replace(/\s*[-–—]\s*Google Meet$/i, "")
        .trim();

    if (/^(Google Meet|Meet|Orbis)$/i.test(cleanedTitle)) {
        cleanedTitle = "";
    }

    let savedClasses = [];
    try {
        savedClasses = JSON.parse(localStorage.getItem("devScheduleClasses") || "[]");
    } catch (e) {}

    let resolvedName = "";
    const meetCode = extractMeetCode(incomingUrl) || extractMeetCode(cleanedTitle);

    // 1. Coincidencia directa por código de Google Meet en las clases guardadas
    if (meetCode && Array.isArray(savedClasses)) {
        const byCode = savedClasses.find(c =>
            c.id !== 0 && c.url && c.url.toLowerCase().includes(meetCode)
        );
        if (byCode?.name) {
            resolvedName = byCode.name;
        }
    }

    // 2. Clase activa según horario actual
    if (!resolvedName && Array.isArray(savedClasses)) {
        const now = new Date();
        const currentDay = now.getDay();
        const currentTimeVal = now.getHours() * 60 + now.getMinutes();
        const activeClass = savedClasses.find(c => {
            if (c.id === 0 || !c.days || !c.days.includes(currentDay)) return false;
            const [sh, sm] = (c.startTime || "00:00").split(":").map(Number);
            const [eh, em] = (c.endTime || "00:00").split(":").map(Number);
            const startVal = sh * 60 + sm;
            const endVal = eh * 60 + em + (c.extraMinutes || 0);
            return currentTimeVal >= (startVal - 30) && currentTimeVal <= (endVal + 30);
        });
        if (activeClass?.name) {
            resolvedName = activeClass.name;
        }
    }

    // 3. Título entrante solo si no es un código de llamada Meet (ej. xxx-yyyy-zzz)
    if (!resolvedName && cleanedTitle && !isRawMeetCode(cleanedTitle)) {
        resolvedName = cleanedTitle;
    }

    if (!resolvedName) {
        resolvedName = "Curso General";
    }

    const isLab = /\b(lab|laboratorio|pr[aá]ctica|practica|taller)\b/i.test(resolvedName);
    const classType = isLab ? "Laboratorio" : "Clase Magistral";
    const baseCourse = resolvedName
        .replace(/^(lab\.?|laboratorio|pr[aá]ctica|practica|taller)\s+(?:de\s+)?/i, "")
        .trim() || "Curso General";

    const notebookTitle = isLab ? `Laboratorio ${baseCourse}` : baseCourse;

    return { courseName: baseCourse, classType, notebookTitle };
}

function initNotebookLMConfig(refreshMainStatus) {
    const apiModal = document.getElementById("api-config-modal");
    const badge = document.getElementById("notebooklm-status-badge");
    const inpProjectId = document.getElementById("notebooklm-project-id");
    const inpClientId = document.getElementById("notebooklm-client-id");
    const inpClientSecret = document.getElementById("notebooklm-client-secret");
    const redirectEl = document.getElementById("notebooklm-redirect-uri");
    const btnConnect = document.getElementById("btn-notebooklm-connect");
    const btnDisconnect = document.getElementById("btn-notebooklm-disconnect");
    const btnSaveApi = document.getElementById("btn-save-api");
    const apiBtn = document.getElementById("menu-api-btn");

    if (!apiModal || !badge) return;

    const loadStatus = async () => {
        try {
            const res = await fetch(`${getLocalApiBase()}/api/notebooklm/status`);
            if (!res.ok) return null;
            const status = await res.json();

            if (inpProjectId && !inpProjectId.value && status.projectId) {
                inpProjectId.value = status.projectId;
            }
            if (inpClientId && !inpClientId.value && status.clientId) {
                inpClientId.value = status.clientId;
            }
            if (inpClientSecret && status.hasClientSecret && !inpClientSecret.value) {
                inpClientSecret.placeholder = "•••••••• (guardado)";
            }
            if (redirectEl && status.redirectUri) {
                redirectEl.textContent = status.redirectUri;
            }

            if (status.connected) {
                badge.textContent = "Conectado";
                badge.classList.add("connected");
                if (btnConnect) btnConnect.innerHTML = '<i class="ph-bold ph-google-logo"></i> Reconectar';
                if (btnDisconnect) btnDisconnect.style.display = "inline-flex";
            } else {
                badge.textContent = status.configured ? "Listo para conectar" : "Sin conectar";
                badge.classList.remove("connected");
                if (btnConnect) btnConnect.innerHTML = '<i class="ph-bold ph-google-logo"></i> Conectar';
                if (btnDisconnect) btnDisconnect.style.display = "none";
            }

            refreshMainStatus?.(status);
            return status;
        } catch (e) {
            return null;
        }
    };

    const saveConfig = async () => {
        const projectId = (inpProjectId?.value || "").trim();
        const clientId = (inpClientId?.value || "").trim();
        const clientSecret = (inpClientSecret?.value || "").trim();

        const res = await fetch(`${getLocalApiBase()}/api/notebooklm/config`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ projectId, clientId, clientSecret })
        });
        if (!res.ok) {
            throw new Error("No se pudo guardar la configuración de NotebookLM.");
        }
        if (inpClientSecret && clientSecret) {
            inpClientSecret.value = "";
            inpClientSecret.placeholder = "•••••••• (guardado)";
        }
    };

    apiBtn?.addEventListener("click", loadStatus);

    btnSaveApi?.addEventListener("click", async () => {
        try {
            await saveConfig();
            await loadStatus();
        } catch (e) {
            customAlert(e.message);
        }
    });

    btnConnect?.addEventListener("click", async () => {
        try {
            await saveConfig();
            const status = await loadStatus();
            if (!status?.configured) {
                document.getElementById("notebooklm-config-details")?.setAttribute("open", "");
                customAlert("Completa Project ID, Client ID y Client Secret.");
                return;
            }
            window.open(
                `${getLocalApiBase()}/api/notebooklm/auth`,
                "notebooklm_oauth",
                "width=540,height=680"
            );
        } catch (e) {
            customAlert(e.message);
        }
    });

    btnDisconnect?.addEventListener("click", async () => {
        try {
            await fetch(`${getLocalApiBase()}/api/notebooklm/disconnect`, { method: "POST" });
            await loadStatus();
        } catch (e) {
            customAlert("No se pudo desconectar NotebookLM.");
        }
    });

    window.addEventListener("message", (event) => {
        if (event.data?.type === "NOTEBOOKLM_AUTH_SUCCESS") {
            loadStatus();
            notify("NotebookLM conectado", "Tus resúmenes automáticos se subirán a tu cuenta de Google.");
        }
    });

    loadStatus();
}

export function initNotes() {
    const notesArea = document.getElementById("class-notes");
    const notesPreview = document.getElementById("class-notes-preview");
    const btnNotesEdit = document.getElementById("btn-notes-edit");
    const btnNotesPreview = document.getElementById("btn-notes-preview");
    const btnCopyNotes = document.getElementById("btn-copy-notes");
    const btnDownloadNotes = document.getElementById("btn-download-notes");
    const btnSaveNoteHistory = document.getElementById("btn-save-note-history");
    const btnNotesHistory = document.getElementById("btn-notes-history");
    const notesHistoryModal = document.getElementById("notes-history-modal");
    const notesHistoryList = document.getElementById("notes-history-list");
    const btnDoneNotesHistory = document.getElementById("btn-done-notes-history");
    const transcriptBox = document.getElementById("live-transcript");
    const btnClearTranscript = document.getElementById("btn-clear-transcript");
    const btnClearNotes = document.getElementById("btn-clear-notes");
    const autoStatusPill = document.getElementById("notes-auto-status");
    const NOTES_HISTORY_KEY = "devschedule_notes_history";

    const loadNotesHistory = () => {
        try {
            const parsed = JSON.parse(localStorage.getItem(NOTES_HISTORY_KEY) || "[]");
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    };

    const saveNotesHistory = (items) => {
        try {
            localStorage.setItem(NOTES_HISTORY_KEY, JSON.stringify(items.slice(0, 50)));
        } catch (e) {
            console.warn("[Notes] No se pudo guardar devschedule_notes_history en localStorage.");
        }
    };

    const extractNoteMeta = (content, fallbackCourse = "", fallbackDate = "") => {
        const raw = String(content || "");
        const headingMatch = raw.match(/^#\s+(.+)$/m);
        let title = headingMatch ? headingMatch[1].trim() : "Apunte sin título";
        let course = fallbackCourse || "";
        if (title.includes("—")) {
            const parts = title.split("—").map((p) => p.trim()).filter(Boolean);
            if (!course && parts.length > 1) course = parts[0];
            if (parts.length > 1) title = parts.slice(1).join(" — ");
        }
        const dateMatch = raw.match(/\*\*Fecha:\*\*\s*(\d{4}-\d{2}-\d{2})/);
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
        const date = fallbackDate || (dateMatch ? dateMatch[1] : today);
        return { title: title.slice(0, 90), course: (course || "General").slice(0, 50), date };
    };

    const archiveNoteEntry = (content, course = "", date = "") => {
        const trimmed = String(content || "").trim();
        if (!trimmed) return false;
        const meta = extractNoteMeta(trimmed, course, date);
        const history = loadNotesHistory();
        const duplicateIdx = history.findIndex((item) => item.content === trimmed);
        if (duplicateIdx !== -1) {
            history.splice(duplicateIdx, 1);
        }
        history.unshift({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            title: meta.title,
            course: meta.course,
            date: meta.date,
            content: trimmed
        });
        saveNotesHistory(history);
        return true;
    };

    const renderNotesHistory = () => {
        if (!notesHistoryList) return;
        const history = loadNotesHistory();
        notesHistoryList.innerHTML = "";
        if (history.length === 0) {
            const empty = document.createElement("li");
            empty.className = "notes-history-empty";
            empty.textContent = "Sin apuntes guardados";
            notesHistoryList.appendChild(empty);
            return;
        }
        history.forEach((entry) => {
            const li = document.createElement("li");
            li.className = "notes-history-item";
            li.innerHTML = `
                <button class="notes-history-open" type="button">
                    <span class="notes-history-title">${escapeHtml(entry.title || "Apunte")}</span>
                    <span class="notes-history-meta">${escapeHtml(entry.course || "General")} · ${escapeHtml(entry.date || "")}</span>
                </button>
                <button class="btn-icon-ghost notes-history-del" type="button" aria-label="Eliminar apunte" title="Eliminar"><i class="ph-bold ph-trash" aria-hidden="true"></i></button>
            `;
            li.querySelector(".notes-history-open")?.addEventListener("click", () => {
                if (notesArea) {
                    notesArea.value = entry.content || "";
                    try {
                        localStorage.setItem("devschedule_notes", notesArea.value);
                    } catch (e) {}
                    setNotesMode("preview");
                }
                notesHistoryModal?.classList.remove("active");
            });
            li.querySelector(".notes-history-del")?.addEventListener("click", (e) => {
                e.stopPropagation();
                const next = loadNotesHistory().filter((item) => item.id !== entry.id);
                saveNotesHistory(next);
                renderNotesHistory();
            });
            notesHistoryList.appendChild(li);
        });
    };

    const flashIcon = (btn, iconClass = "ph-check") => {
        const icon = btn?.querySelector("i");
        if (!icon) return;
        const prev = icon.className;
        icon.className = `ph-bold ${iconClass}`;
        setTimeout(() => {
            icon.className = prev;
        }, 1400);
    };

    const renderNotesPreview = () => {
        if (!notesPreview || !notesArea) return;
        notesPreview.innerHTML = renderMarkdown(notesArea.value);
    };

    const setNotesMode = (mode) => {
        if (!notesArea || !notesPreview) return;
        const isPreview = mode === "preview";
        notesArea.hidden = isPreview;
        notesPreview.hidden = !isPreview;
        btnNotesEdit?.classList.toggle("active", !isPreview);
        btnNotesEdit?.setAttribute("aria-selected", String(!isPreview));
        btnNotesPreview?.classList.toggle("active", isPreview);
        btnNotesPreview?.setAttribute("aria-selected", String(isPreview));
        if (isPreview) {
            renderNotesPreview();
        } else {
            notesArea.focus();
        }
    };

    btnNotesEdit?.addEventListener("click", () => setNotesMode("edit"));
    btnNotesPreview?.addEventListener("click", () => setNotesMode("preview"));

    btnCopyNotes?.addEventListener("click", async () => {
        const content = (notesArea?.value || "").trim();
        if (!content) return;
        try {
            await navigator.clipboard.writeText(content);
            flashIcon(btnCopyNotes);
        } catch {
            customAlert("No se pudo copiar el texto.");
        }
    });

    btnDownloadNotes?.addEventListener("click", () => {
        const content = (notesArea?.value || "").trim();
        if (!content) return;
        const meta = extractNoteMeta(content);
        const slug = meta.title
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "")
            .slice(0, 48) || "apuntes";
        const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${meta.date}-${slug}.md`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        flashIcon(btnDownloadNotes);
    });

    btnSaveNoteHistory?.addEventListener("click", () => {
        if (archiveNoteEntry(notesArea?.value || "")) {
            flashIcon(btnSaveNoteHistory);
        }
    });

    btnNotesHistory?.addEventListener("click", () => {
        renderNotesHistory();
        notesHistoryModal?.classList.add("active");
    });

    btnDoneNotesHistory?.addEventListener("click", () => {
        notesHistoryModal?.classList.remove("active");
    });

    let lastConnectedStatus = false;
    const refreshMainStatus = (status) => {
        lastConnectedStatus = Boolean(status?.connected);
        if (lastConnectedStatus) {
            setAutoStatusPill("Conectado", "is-connected");
        } else {
            setAutoStatusPill("Sin conectar", "");
        }
    };

    initNotebookLMConfig(refreshMainStatus);

    if (notesArea) {
        try {
            notesArea.value = localStorage.getItem("devschedule_notes") || "";
        } catch (e) {}
        notesArea.addEventListener("input", () => {
            try {
                localStorage.setItem("devschedule_notes", notesArea.value);
            } catch (e) {
                console.warn("[Notes] QuotaExceededError al guardar devschedule_notes en localStorage.");
            }
            if (notesPreview && !notesPreview.hidden) {
                renderNotesPreview();
            }
        });
        if (notesArea.value.trim()) {
            setNotesMode("preview");
        }
    }

    if (transcriptBox) {
        const savedTranscript = localStorage.getItem("devschedule_transcript");
        if (savedTranscript) {
            transcriptBox.innerHTML = savedTranscript;
        }
    }

    const clearTranscriptUIAndExt = () => {
        if (!transcriptBox) return;
        if (transcriptBox._saveTimeout) clearTimeout(transcriptBox._saveTimeout);
        transcriptBox._lastRawText = "";
        transcriptBox.innerHTML = '<p class="waiting-text">Esperando llamada en Google Meet...</p>';
        localStorage.removeItem("devschedule_transcript");
        window.postMessage({ from: "devschedule-dashboard", data: { type: "CLEAR_TRANSCRIPT" } }, "*");
    };

    if (btnClearTranscript && transcriptBox) {
        btnClearTranscript.addEventListener("click", clearTranscriptUIAndExt);
    }

    if (btnClearNotes && notesArea) {
        btnClearNotes.addEventListener("click", () => {
            notesArea.value = "";
            localStorage.removeItem("devschedule_notes");
            renderNotesPreview();
            setNotesMode("edit");
        });
    }

    window.addEventListener("message", (event) => {
        if (event.data?.from === "devschedule-ext" && event.data?.data?.type === "NEW_TRANSCRIPT_LINE") {
            const data = event.data.data;
            if (!transcriptBox) return;

            if (transcriptBox._lastRawText === data.text) {
                return;
            }
            transcriptBox._lastRawText = data.text;

            if (!data.text || data.text.trim() === "") {
                if (!document.querySelector(".waiting-text")) {
                    transcriptBox.innerHTML = '<p class="waiting-text">Esperando llamada en Google Meet...</p>';
                }
                localStorage.removeItem("devschedule_transcript");
                return;
            }

            const waitingText = document.querySelector(".waiting-text");
            if (waitingText) waitingText.remove();

            const escapeHtml = (str) => {
                const div = document.createElement("div");
                div.textContent = str;
                return div.innerHTML;
            };

            const formatLineHtml = (speaker, text) => {
                return `<strong><i class="ph-fill ph-user"></i> ${escapeHtml(speaker)}:</strong> ${escapeHtml(text)}`;
            };

            const parseLineStr = (lineStr) => {
                let speaker = "Participante";
                let text = lineStr;
                const colonIdx = lineStr.indexOf(":");
                if (colonIdx !== -1) {
                    speaker = lineStr.substring(0, colonIdx).trim();
                    text = lineStr.substring(colonIdx + 1).trim();
                }
                return { speaker, text };
            };

            const rawLines = data.text.split("\n").map(l => l.trim()).filter(Boolean);
            const lines = [];
            rawLines.forEach(line => {
                const { speaker, text } = parseLineStr(line);
                const norm = text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
                const words = norm.split(/\s+/);
                let covered = false;
                const checkRange = Math.max(0, lines.length - 15);
                for (let i = lines.length - 1; i >= checkRange; i--) {
                    const cLine = lines[i];
                    if (cLine === line) { covered = true; break; }
                    const { speaker: cSpeaker, text: cText } = parseLineStr(cLine);
                    if (cSpeaker !== speaker) continue;
                    const cNorm = cText.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
                    if (cNorm === norm || cNorm.includes(norm)) { covered = true; break; }
                    if (norm.includes(cNorm)) { lines[i] = line; covered = true; break; }
                    const cWords = cNorm.split(/\s+/);
                    if (words.length >= 10 && cWords.length >= 10) {
                        if (words.slice(0, 10).join(" ") === cWords.slice(0, 10).join(" ") || words.slice(-10).join(" ") === cWords.slice(-10).join(" ")) {
                            if (words.length >= cWords.length) lines[i] = line;
                            covered = true;
                            break;
                        }
                    }
                    if (words.length > 20 && cWords.length > 20) {
                        const overlap = words.filter(w => w.length > 3 && cWords.includes(w)).length;
                        if (overlap > Math.min(words.length, cWords.length) * 0.65) {
                            if (words.length >= cWords.length) lines[i] = line;
                            covered = true;
                            break;
                        }
                    }
                }
                if (!covered) lines.push(line);
            });
            const existingDivs = Array.from(transcriptBox.querySelectorAll(".transcript-line"));

            if (lines.length < existingDivs.length || (existingDivs.length > 0 && !existingDivs[0]._raw && !existingDivs[0].hasAttribute("data-raw"))) {
                transcriptBox.innerHTML = "";
                const fragment = document.createDocumentFragment();
                lines.forEach(lineStr => {
                    const { speaker, text } = parseLineStr(lineStr);
                    const div = document.createElement("div");
                    div.className = "transcript-line";
                    div._raw = lineStr;
                    div.setAttribute("data-raw", lineStr);
                    div.innerHTML = formatLineHtml(speaker, text);
                    fragment.appendChild(div);
                });
                transcriptBox.appendChild(fragment);
            } else {
                for (let i = 0; i < lines.length; i++) {
                    const lineStr = lines[i];
                    if (i < existingDivs.length) {
                        const existing = existingDivs[i];
                        const cachedRaw = existing._raw || existing.getAttribute("data-raw");
                        if (cachedRaw !== lineStr) {
                            const { speaker, text } = parseLineStr(lineStr);
                            existing._raw = lineStr;
                            existing.setAttribute("data-raw", lineStr);
                            existing.innerHTML = formatLineHtml(speaker, text);
                        }
                    } else {
                        const { speaker, text } = parseLineStr(lineStr);
                        const div = document.createElement("div");
                        div.className = "transcript-line";
                        div._raw = lineStr;
                        div.setAttribute("data-raw", lineStr);
                        div.innerHTML = formatLineHtml(speaker, text);
                        transcriptBox.appendChild(div);
                    }
                }
            }

            const isNearBottom = (transcriptBox.scrollHeight - transcriptBox.scrollTop - transcriptBox.clientHeight) < 150;
            if (isNearBottom || lines.length <= 5) {
                transcriptBox.scrollTop = transcriptBox.scrollHeight;
            }

            if (!transcriptBox._disableLocalSave) {
                if (transcriptBox._saveTimeout) clearTimeout(transcriptBox._saveTimeout);
                transcriptBox._saveTimeout = setTimeout(() => {
                    if (transcriptBox._disableLocalSave) return;
                    try {
                        let htmlToSave = "";
                        const children = transcriptBox.children;
                        if (children.length > 250) {
                            const slice = Array.from(children).slice(-200);
                            htmlToSave = slice.map(el => el.outerHTML).join("");
                        } else {
                            htmlToSave = transcriptBox.innerHTML;
                        }
                        if (htmlToSave.length > 1.5 * 1024 * 1024) {
                            const slice = Array.from(children).slice(-100);
                            htmlToSave = slice.map(el => el.outerHTML).join("");
                        }
                        localStorage.setItem("devschedule_transcript", htmlToSave);
                    } catch (e) {
                        console.warn("[Notes] Límite de cuota en localStorage alcanzado. Se desactiva el guardado local de la transcripción.");
                        transcriptBox._disableLocalSave = true;
                        try { localStorage.removeItem("devschedule_transcript"); } catch (err) {}
                    }
                }, 1500);
            }
        }
    });

    let isAutoProcessing = false;
    const lastProcessedByCourse = {};

    async function processAutomaticClassEnd(incomingClassName = "", incomingTranscript = "", triggerReason = "AUTO", incomingUrl = "") {
        if (isAutoProcessing) return;

        const manualNotes = (notesArea?.value || "").trim();
        let transcriptText = (incomingTranscript || "").trim();
        if (!transcriptText && transcriptBox) {
            const boxText = transcriptBox.innerText.trim();
            if (boxText && !boxText.includes("Esperando llamada en Google Meet") && !boxText.includes("Esperando a que inicie")) {
                transcriptText = boxText;
            }
        }

        if (!transcriptText && !manualNotes) {
            console.log("[AutoNotes] Fin de clase detectado, pero sin transcripción ni apuntes para procesar.");
            return;
        }

        const { courseName, classType, notebookTitle } = resolveCourseAndType(incomingClassName, manualNotes, transcriptText, incomingUrl);
        const dedupeKey = notebookTitle || courseName;
        const nowTime = Date.now();
        if (lastProcessedByCourse[dedupeKey] && (nowTime - lastProcessedByCourse[dedupeKey] < 15 * 60 * 1000)) {
            console.log(`[AutoNotes] Evento duplicado ignorado para "${dedupeKey}" (ya procesado hace menos de 15 min).`);
            return;
        }

        isAutoProcessing = true;
        lastProcessedByCourse[dedupeKey] = nowTime;

        const dateStr = new Date().toISOString().split("T")[0];
        let summaryMd = "";
        let topicName = `Sesión de ${notebookTitle}`;
        let aiError = null;

        try {
            const apiKey = (localStorage.getItem("devschedule_api_key") || "").replace(/['"]/g, "").trim();

            if (!apiKey) {
                aiError = new Error("Configura tu API Key en el menú API para generar apuntes con IA.");
            } else if (transcriptText) {
                setAutoStatusPill("Generando resumen con IA...", "is-working");
                try {
                    const promptText = buildSummaryPrompt(notebookTitle, classType, dateStr, manualNotes, transcriptText);
                    summaryMd = await callAIForSummary(apiKey, promptText);
                    if (notesArea) {
                        notesArea.value = summaryMd;
                        try {
                            localStorage.setItem("devschedule_notes", summaryMd);
                        } catch (e) {}
                        archiveNoteEntry(summaryMd, notebookTitle || courseName, dateStr);
                        setNotesMode("preview");
                    }
                    const headingMatch = summaryMd.match(/^#\s+[^\n—]+—\s*(.+)$/m) || summaryMd.match(/^#\s+(.+)$/m);
                    if (headingMatch?.[1]) {
                        topicName = headingMatch[1].trim().slice(0, 75);
                    }
                } catch (err) {
                    aiError = err;
                    console.warn("[AutoNotes] Error generando resumen IA:", err.message);
                }
            }

            setAutoStatusPill("Subiendo a NotebookLM...", "is-working");
            const finalMarkdown = formatCleanMarkdownNote(summaryMd, manualNotes, transcriptText, notebookTitle, classType, topicName);

            const res = await fetch(`${getLocalApiBase()}/api/notebooklm/upload`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    course: courseName,
                    type: classType,
                    notebookTitle,
                    topic: topicName,
                    content: finalMarkdown
                })
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.notebooklm?.uploaded) {
                throw new Error(data.error || data.notebooklm?.error || "No se pudo subir a NotebookLM");
            }

            clearTranscriptUIAndExt();
            window.postMessage({ from: "devschedule-dashboard", data: { type: "ACK_PENDING_CALL_ENDED" } }, "*");

            if (aiError) {
                setAutoStatusPill(`Subido sin IA: ${aiError.message.slice(0, 55)}`, "is-error");
                customAlert(`Se subió la transcripción a NotebookLM, pero falló el resumen con IA:\n\n${aiError.message}`);
            } else {
                setAutoStatusPill("Conectado", "is-connected");
            }
            notify(
                "Enviado a NotebookLM",
                `${data.notebooklm.notebookTitle || notebookTitle}${aiError ? ` (sin resumen IA: ${aiError.message})` : ""}`
            );
        } catch (err) {
            console.error("[AutoNotes] Error en flujo automático:", err);
            setAutoStatusPill("Error guardando resumen", "is-error");
            notify("Error en resumen automático", err.message);
        } finally {
            isAutoProcessing = false;
        }
    }

    window.addEventListener("message", (event) => {
        if (event.data?.from === "devschedule-dashboard" && event.data?.data?.type === "AUTO_SAVE_NOTES_ON_END") {
            const className = event.data.data.className || "";
            processAutomaticClassEnd(className, "", event.data.data.reason || "CLASS_ENDED");
        }

        if (event.data?.from === "devschedule-ext" && event.data?.data?.type === "MEET_CALL_ENDED") {
            const { title, transcript, reason, url } = event.data.data;
            processAutomaticClassEnd(title || "", transcript || "", reason || "MEET_CALL_ENDED", url || "");
        }
    });

    setTimeout(() => {
        window.postMessage({ from: "devschedule-dashboard", data: { type: "GET_TRANSCRIPT" } }, "*");
    }, 500);

    setTimeout(() => {
        window.postMessage({ from: "devschedule-dashboard", data: { type: "GET_PENDING_CALL_ENDED" } }, "*");
    }, 1000);
}
