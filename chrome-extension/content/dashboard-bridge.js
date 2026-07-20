window.addEventListener("message", (event) => {
    if (event.data?.from === "devschedule-dashboard") {
        const type = event.data?.data?.type;
        if (type === "FETCH_JIRA_TASKS") {
            console.log("[Bridge] Mensaje recibido del Dashboard (Jira), enviando al Background...", event.data.data);
            try {
                chrome.runtime.sendMessage(event.data.data, (response) => {
                    if (chrome.runtime.lastError) {
                        console.warn("[Bridge] Error en FETCH_JIRA_TASKS:", chrome.runtime.lastError);
                        return;
                    }
                    console.log("[Bridge] Respuesta recibida del Background (Jira), devolviendo al Dashboard...", response);
                    window.postMessage({ from: "devschedule-ext", data: { type: "JIRA_TASKS_RESULT", response } }, "*");
                });
            } catch (error) {
                console.error("[Bridge] Exception en FETCH_JIRA_TASKS:", error);
                alert("La conexión con la extensión se perdió (probablemente se actualizó). Por favor, recarga esta página (F5).");
            }
        } else if (type === "GET_TRANSCRIPT") {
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
                alert("La conexión con la extensión se perdió al actualizar. Por favor, recarga el Dashboard (F5).");
            }
        } else if (type === "CLEAR_TRANSCRIPT") {
            console.log("[Bridge] Enviando CLEAR_TRANSCRIPT al Background...");
            try {
                chrome.runtime.sendMessage(event.data.data);
            } catch (error) {
                console.error("[Bridge] Exception en CLEAR_TRANSCRIPT:", error);
                alert("La conexión con la extensión se perdió al actualizar. Por favor, recarga el Dashboard (F5).");
            }
        } else if (type === "ADD_EXTRA_TIME") {
            console.log("[Bridge] Enviando ADD_EXTRA_TIME al Background...", event.data.data);
            try {
                chrome.runtime.sendMessage(event.data.data);
            } catch (error) {
                console.error("[Bridge] Exception en ADD_EXTRA_TIME:", error);
            }
        }
    }
});

try {
    console.log("[Bridge] Registrando runtime.onMessage listener...");
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        console.log("[Bridge] Mensaje recibido desde Background:", message);
        if (message.type === "NEW_TRANSCRIPT_LINE" || message.type === "NEW_SCRAPED_TASKS") {
            console.log("[Bridge] Reenviando mensaje al Dashboard window via postMessage");
            window.postMessage({ from: "devschedule-ext", data: message }, "*");
        }
    });
} catch (error) {
    console.error("[Bridge] Error registrando runtime.onMessage:", error);
}