window.addEventListener("message", (event) => {
    if (event.data?.from === "devschedule-dashboard") {
        const type = event.data?.data?.type;
        if (type === "GET_TRANSCRIPT") {
            console.log("[Bridge] Solicitando GET_TRANSCRIPT al Background...");
            try {
                chrome.runtime.sendMessage(event.data.data, (response) => {
                    if (chrome.runtime.lastError) {
                        console.warn("[Bridge] Error en GET_TRANSCRIPT:", chrome.runtime.lastError);
                        return;
                    }
                    if (response) {
                        console.log("[Bridge] Respuesta GET_TRANSCRIPT recibida del Background:", response);
                        window.postMessage({ from: "devschedule-ext", data: response }, "*");
                    } else {
                        console.log("[Bridge] Sin respuesta directa para GET_TRANSCRIPT");
                    }
                });
            } catch (error) {
                console.error("[Bridge] Exception en GET_TRANSCRIPT:", error);
                window.postMessage({
                    from: "devschedule-ext",
                    data: {
                        type: "EXTENSION_DISCONNECTED",
                        message: "La conexión con la extensión se perdió al actualizar. Recarga la página (F5)."
                    }
                }, "*");
            }
        } else if (type === "CLEAR_TRANSCRIPT") {
            console.log("[Bridge] Enviando CLEAR_TRANSCRIPT al Background...");
            try {
                chrome.runtime.sendMessage(event.data.data);
            } catch (error) {
                console.error("[Bridge] Exception en CLEAR_TRANSCRIPT:", error);
                window.postMessage({
                    from: "devschedule-ext",
                    data: {
                        type: "EXTENSION_DISCONNECTED",
                        message: "La conexión con la extensión se perdió al actualizar. Recarga la página (F5)."
                    }
                }, "*");
            }
        } else if (type === "ADD_EXTRA_TIME") {
            console.log("[Bridge] Enviando ADD_EXTRA_TIME al Background...", event.data.data);
            try {
                chrome.runtime.sendMessage(event.data.data);
            } catch (error) {
                console.error("[Bridge] Exception en ADD_EXTRA_TIME:", error);
            }
        } else if (type === "GET_SCRAPED_CLASSES") {
            try {
                chrome.runtime.sendMessage(event.data.data, (response) => {
                    if (chrome.runtime.lastError || !response) return;
                    window.postMessage({ from: "devschedule-ext", data: response }, "*");
                });
            } catch (error) {
                console.error("[Bridge] Exception en GET_SCRAPED_CLASSES:", error);
            }
        } else if (type === "GET_SCRAPED_TASKS") {
            try {
                chrome.runtime.sendMessage(event.data.data, (response) => {
                    if (chrome.runtime.lastError || !response) return;
                    window.postMessage({ from: "devschedule-ext", data: response }, "*");
                });
            } catch (error) {
                console.error("[Bridge] Exception en GET_SCRAPED_TASKS:", error);
            }
        } else if (type === "GET_PENDING_CALL_ENDED") {
            try {
                chrome.runtime.sendMessage(event.data.data, (response) => {
                    if (chrome.runtime.lastError || !response) return;
                    window.postMessage({ from: "devschedule-ext", data: response }, "*");
                });
            } catch (error) {
                console.error("[Bridge] Exception en GET_PENDING_CALL_ENDED:", error);
            }
        } else if (type === "ACK_PENDING_CALL_ENDED") {
            try {
                chrome.runtime.sendMessage(event.data.data);
            } catch (error) {
                console.error("[Bridge] Exception en ACK_PENDING_CALL_ENDED:", error);
            }
        } else if (type === "TRIGGER_AUTO_SCRAPE_USAC" || type === "CLEAR_SCRAPED_CLASSES" || type === "REMOVE_SCRAPED_CLASSES" || type === "SYNC_APPEARANCE") {
            try {
                chrome.runtime.sendMessage(event.data.data);
            } catch (error) {
                console.error(`[Bridge] Exception en ${type}:`, error);
            }
        }
    }
});

try {
    console.log("[Bridge] Registrando runtime.onMessage listener...");
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        console.log("[Bridge] Mensaje recibido desde Background:", message);
        if (message.type === "NEW_TRANSCRIPT_LINE" || message.type === "NEW_SCRAPED_TASKS" || message.type === "MEET_CALL_ENDED" || message.type === "NEW_SCRAPED_CLASSES" || message.type === "USAC_SYNC_STATUS") {
            console.log("[Bridge] Reenviando mensaje al Dashboard window via postMessage");
            window.postMessage({ from: "devschedule-ext", data: message }, "*");
        }
    });
} catch (error) {
    console.error("[Bridge] Error registrando runtime.onMessage:", error);
}