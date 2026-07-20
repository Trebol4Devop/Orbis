let memoryTranscript = [];
let lastActiveText = "";
let dashboardTabIds = new Set();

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

function broadcastToDashboard() {
    const allText = getCombinedTranscript();
    const msg = {
        type: "NEW_TRANSCRIPT_LINE",
        speaker: "Transcripción",
        text: allText
    };
    
    // Enviar directamente a las pestañas registradas como dashboard
    dashboardTabIds.forEach(tabId => {
        chrome.tabs.sendMessage(tabId, msg).catch(() => {
            dashboardTabIds.delete(tabId);
        });
    });
    
    // Broadcast fallback a todas las pestañas por si acaso (evita problemas de permisos de URL)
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

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log("[Background] Mensaje recibido:", message, "de tab:", sender.tab ? sender.tab.id : "no-tab");
    
    // Registrar el ID de la pestaña que envía la solicitud
    if (sender.tab && sender.tab.id) {
        dashboardTabIds.add(sender.tab.id);
    }
    
    if (message.type === "NEW_FINALIZED_LINE") {
        addOrMergeLine(memoryTranscript, message.text);
        chrome.storage.local.set({ fullTranscript: memoryTranscript }, () => {
            if (chrome.runtime.lastError) {
                console.warn("[Background] Error guardando finalized line:", chrome.runtime.lastError);
            }
            console.log("[Background] NEW_FINALIZED_LINE guardado, transmitiendo...");
            broadcastToDashboard();
        });
    }

    if (message.type === "ACTIVE_TRANSCRIPT_UPDATE") {
        lastActiveText = message.text;
        broadcastToDashboard();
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
        console.log("[Background] Solicitud GET_TRANSCRIPT recibida, respondiendo directamente...");
        const allText = getCombinedTranscript();
        sendResponse({
            type: "NEW_TRANSCRIPT_LINE",
            speaker: "Transcripción",
            text: allText
        });
        return; // Retornar de inmediato ya que respondimos sincrónicamente
    }

    if (message.type === "NEW_SCRAPED_TASKS") {
        dashboardTabIds.forEach(tabId => {
            chrome.tabs.sendMessage(tabId, message).catch(() => {
                dashboardTabIds.delete(tabId);
            });
        });
        
        chrome.tabs.query({}, (tabs) => {
            tabs.forEach(tab => {
                if (tab.id && !dashboardTabIds.has(tab.id)) {
                    if (tab.url && (tab.url.includes("localhost") || tab.url.includes("127.0.0.1"))) {
                        chrome.tabs.sendMessage(tab.id, message).catch(() => {});
                    } else if (!tab.url) {
                        chrome.tabs.sendMessage(tab.id, message).catch(() => {});
                    }
                }
            });
        });
    }

    if (message.type === "FETCH_JIRA_TASKS") {
        let { domain, email, token } = message.credentials || {};
        domain = (domain || "").replace(/^https?:\/\//i, "").split("/")[0].trim();
        email = (email || "").trim();
        token = (token || "").trim();

        if (!domain || !email || !token) {
            sendResponse({ success: false, error: "Dominio, email y token de Atlassian son requeridos." });
            return true;
        }

        const auth = btoa(`${email}:${token}`);
        const endpoints = ["/rest/api/3/search/jql", "/rest/api/3/search", "/rest/api/2/search"];

        async function fetchEndpoints() {
            let lastError = null;
            for (const endpoint of endpoints) {
                const url = `https://${domain}${endpoint}`;
                try {
                    const response = await fetch(url, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Basic ${auth}`,
                            'Accept': 'application/json',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            jql: "assignee=currentUser() AND statusCategory != Done",
                            fields: ["summary", "duedate", "status"]
                        })
                    });

                    if (response.ok) {
                        try {
                            const data = await response.json();
                            return { success: true, data };
                        } catch (jsonErr) {
                            return { success: false, error: "Error al interpretar la respuesta de Jira como JSON." };
                        }
                    }

                    if (response.status === 404 || response.status === 405 || (response.status === 400 && endpoint === "/rest/api/3/search/jql")) {
                        continue;
                    }

                    let errText = await response.text();
                    let errMsg = `Error HTTP ${response.status} (${response.statusText || ""})`;
                    try {
                        const errJson = JSON.parse(errText);
                        if (errJson.errorMessages && errJson.errorMessages.length > 0) {
                            errMsg += ": " + errJson.errorMessages.join(", ");
                        } else if (errJson.message) {
                            errMsg += ": " + errJson.message;
                        }
                    } catch (e) {
                        if (errText && errText.length < 200) errMsg += ": " + errText.replace(/<[^>]+>/g, "").trim();
                    }

                    if (response.status === 401) {
                        errMsg = "Error HTTP 401: Credenciales o Token de Atlassian inválidos. Verifica tu email y token.";
                    } else if (response.status === 403) {
                        errMsg = "Error HTTP 403: Acceso denegado o permisos insuficientes en Jira.";
                    }
                    return { success: false, error: errMsg };
                } catch (err) {
                    lastError = err;
                }
            }
            const errMsgText = lastError ? lastError.message : "Desconocido";
            if (errMsgText.includes("Failed to fetch")) {
                return { 
                    success: false, 
                    error: `Error de red al conectar con Jira (${domain}). Verifica que el dominio sea correcto y que hayas recargado la extensión en chrome://extensions.` 
                };
            }
            return { success: false, error: errMsgText };
        }

        fetchEndpoints().then(res => sendResponse(res));
        return true; 
    }

});