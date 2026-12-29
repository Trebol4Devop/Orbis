(function attachActions(ctx) {
    function forceClick(el) {
        if (!el) return;
        ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'click'].forEach(e => {
            el.dispatchEvent(new MouseEvent(e, { bubbles: true, cancelable: true, view: window }));
        });
    }

    function isAudioOn() {
        const btn = ctx.getMicrophoneButton();
        if (!btn) return null;
        const label = (btn.getAttribute("aria-label") || "").toLowerCase();
        if (label.includes("turn off") || label.includes("desactivar")) return true;
        if (label.includes("turn on") || label.includes("activar")) return false;
        return null;
    }

    function isVideoOn() {
        const btn = ctx.getCameraButton();
        if (!btn) return null;
        const label = (btn.getAttribute("aria-label") || "").toLowerCase();
        if (label.includes("turn off") || label.includes("desactivar")) return true;
        if (label.includes("turn on") || label.includes("activar")) return false;
        return null;
    }

    function disableMicrophone() {
        const btn = ctx.getMicrophoneButton();
        if (!btn) return;
        const isOn = isAudioOn();
        if (isOn === true || isOn === null) {
            forceClick(btn);
        }
    }

    function disableCamera() {
        const btn = ctx.getCameraButton();
        if (!btn) return;
        const isOn = isVideoOn();
        if (isOn === true || isOn === null) {
            forceClick(btn);
        }
    }

    function disableBoth() {
        disableMicrophone();
        setTimeout(disableCamera, 800);
    }

    function toggleMicrophone() {
        forceClick(ctx.getMicrophoneButton());
    }

    function toggleCamera() {
        forceClick(ctx.getCameraButton());
    }

    function autoJoinMeetingIfReady() {
        if (ctx.autoJoinExecuted) return;
        const joinBtn = ctx.getJoinButton();
        if (!joinBtn) return;
        ctx.autoJoinExecuted = true;
        forceClick(joinBtn);
    }

    function getLeaveButton() {
        const endIcon = Array.from(document.querySelectorAll('i, span')).find(el => (el.textContent || '').trim() === 'call_end');
        if (endIcon) return endIcon.closest('button');

        const labels = ["leave call", "abandonar", "salir"];
        const btns = Array.from(document.querySelectorAll("button, [role='button']"));
        return btns.find(b => {
            const lbl = (b.getAttribute("aria-label") || "").toLowerCase();
            return labels.some(l => lbl.includes(l));
        });
    }

    function setupAutoLeave(onBeforeLeave) {
        const params = new URLSearchParams(window.location.search);
        const endTimeStr = params.get("dsEnd");
        if (!endTimeStr) return;
        let endTimeVal = parseInt(endTimeStr, 10);
        let hasLeft = false;
        
        try {
            chrome.runtime.onMessage.addListener((message) => {
                if (message && message.type === "ADD_EXTRA_TIME" && typeof message.newEndTimeVal === "number") {
                    console.log(`[Meet Extension] Tiempo extra recibido del Dashboard. Nueva hora de salida del Meet (minutos desde medianoche): ${message.newEndTimeVal}`);
                    endTimeVal = message.newEndTimeVal;
                    if (hasLeft && new Date().getHours() * 60 + new Date().getMinutes() < endTimeVal) {
                        hasLeft = false; // Permitir continuar si se añadió tiempo justo en el límite
                    }
                }
            });
        } catch (e) {}

        setInterval(() => {
            if (hasLeft) return;
            const now = new Date();
            const currentVal = now.getHours() * 60 + now.getMinutes();
            
            if (currentVal >= endTimeVal) {
                hasLeft = true;
                console.log("[Meet Extension] Horario de clase agotado (incluyendo tiempo extra). Abandonando llamada...");
                onBeforeLeave?.("auto-leave");
                const leaveBtn = getLeaveButton();
                if (leaveBtn) {
                    forceClick(leaveBtn);
                    setTimeout(() => window.close(), 1500);
                } else {
                    window.close();
                }
            }
        }, 5000);
    }

    function enviarMensajeExtension(type, text) {
        try {
            if (chrome && chrome.runtime && chrome.runtime.sendMessage) {
                console.log(`[Meet Extension] Enviando mensaje al background. Tipo: ${type}`, text);
                Promise.resolve(chrome.runtime.sendMessage({
                    type: type,
                    text: text
                })).catch(() => {});
            }
        } catch (e) {}
    }

    let flushTranscriptFn = null;

    function startTranscriptionEngine() {
        console.log("[Meet Extension] Motor de transcripción iniciado (Node-Tracker).");
        let activeBlocksMap = new Map();
        let lastActiveText = "";

        flushTranscriptFn = () => {
            for (const [node, data] of activeBlocksMap.entries()) {
                const cleanText = (data.fullText || "").trim();
                if (cleanText) {
                    enviarMensajeExtension("NEW_FINALIZED_LINE", `${data.speaker}: ${cleanText}`);
                }
                activeBlocksMap.delete(node);
            }
            lastActiveText = "";
        };

        try {
            chrome.runtime.onMessage.addListener((request) => {
                if (request && request.type === "CLEAR_TRANSCRIPT") {
                    console.log("[Meet Extension] CLEAR_TRANSCRIPT recibido en content script. Limpiando buffer local...");
                    activeBlocksMap.clear();
                    lastActiveText = "";
                }
            });
        } catch (e) {}

        function mergeText(oldText, newText) {
            if (!oldText || !oldText.trim()) return newText || "";
            if (!newText || !newText.trim()) return oldText || "";
            oldText = oldText.trim();
            newText = newText.trim();
            if (oldText === newText) return oldText;
            
            const normalizeStr = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
            const oldNormStr = normalizeStr(oldText);
            const newNormStr = normalizeStr(newText);
            
            if (oldNormStr === newNormStr) return newText;
            if (newNormStr.includes(oldNormStr) || newText.startsWith(oldText)) return newText;
            if (oldNormStr.includes(newNormStr) || oldText.startsWith(newText)) return oldText;
            
            let oldWords = oldText.split(/\s+/);
            let newWords = newText.split(/\s+/);
            let oldNormWords = oldNormStr.split(/\s+/);
            let newNormWords = newNormStr.split(/\s+/);
            
            // Si ambos textos tienen 10 o más palabras y empiezan con las mismas 10 palabras o terminan con las mismas 10 palabras
            if (oldNormWords.length >= 10 && newNormWords.length >= 10) {
                const samePrefix = oldNormWords.slice(0, 10).join(" ") === newNormWords.slice(0, 10).join(" ");
                const sameSuffix = oldNormWords.slice(-10).join(" ") === newNormWords.slice(-10).join(" ");
                if (samePrefix || sameSuffix) {
                    return newWords.length >= oldWords.length ? newText : oldText;
                }
            }
            
            let maxCheck = Math.min(oldNormWords.length, newNormWords.length, 35);
            for (let i = maxCheck; i >= 2; i--) {
                let oldSuffix = oldNormWords.slice(-i).join(' ');
                let newPrefix = newNormWords.slice(0, i).join(' ');
                if (oldSuffix === newPrefix) {
                    let appended = newWords.slice(i).join(' ');
                    return appended ? oldText + " " + appended : oldText;
                }
            }
            
            if (newNormWords.length >= 2) {
                for (let i = oldNormWords.length - 2; i >= 0; i--) {
                    if (oldNormWords[i] === newNormWords[0] && oldNormWords[i+1] === newNormWords[1]) {
                        let kept = oldWords.slice(0, i).join(' ');
                        return kept ? kept + " " + newText : newText;
                    }
                }
            }
            
            // Si no se pudo solapar exactamente y el texto original ya es largo (>25 palabras), evitar duplicar con el separador " ... " si coinciden >65%
            if (oldWords.length > 25 && newWords.length > 0) {
                const overlapCount = newNormWords.filter(w => w.length > 3 && oldNormWords.includes(w)).length;
                if (overlapCount > Math.min(newNormWords.length, oldNormWords.length) * 0.65) {
                    return newWords.length >= oldWords.length ? newText : oldText;
                }
                return oldText + " ... " + newText;
            }
            
            return newText;
        }

        const observer = new MutationObserver((mutations) => {
            // 1. Limpiar y finalizar nodos que Meet eliminó de la pantalla
            for (const [node, data] of activeBlocksMap.entries()) {
                if (!document.body.contains(node)) {
                    const cleanText = (data.fullText || "").trim();
                    if (cleanText) {
                        console.log("[Meet Extension] Guardando línea finalizada (removida del DOM):", data.speaker, cleanText);
                        enviarMensajeExtension("NEW_FINALIZED_LINE", `${data.speaker}: ${cleanText}`);
                    }
                    activeBlocksMap.delete(node);
                }
            }

            let textNodes = [];
            
            // 2. Extraer nodos contenedores de texto sin duplicar ancestros/descendientes
            const cssNodes = document.querySelectorAll('.CNusmb, .iTTPOb, .VbkSUe, .ygicle');
            if (cssNodes.length > 0) {
                const allNodes = Array.from(cssNodes);
                textNodes = allNodes.filter(node => !allNodes.some(other => other !== node && node.contains(other)));
            } else {
                const captionsRegion = document.querySelector('[role="region"][aria-label*="caption" i], [role="region"][aria-label*="subtítul" i]');
                if (captionsRegion) {
                    const blocks = Array.from(captionsRegion.children);
                    blocks.forEach(block => {
                        if (block.textContent.includes('Ir al final') || block.textContent.includes('arrow_downward')) return;
                        const divs = block.querySelectorAll('div');
                        if (divs.length > 0) {
                            const validDivs = Array.from(divs).filter(d => !d.closest('button') && !d.querySelector('button') && d.textContent.trim().length > 0);
                            if (validDivs.length > 0) {
                                textNodes.push(validDivs[validDivs.length - 1]);
                            }
                        }
                    });
                }
            }

            if (textNodes.length === 0) return;

            textNodes.forEach(node => {
                let currentText = node.textContent.replace(/\n/g, ' ').trim();
                
                const blacklist = ["Tamaño de fuente", "Color del texto", "Abrir ajustes", "Tu presentación", "auriculares", "Ir al final", "arrow_downward"];
                if (!currentText || blacklist.some(w => currentText.includes(w))) return;

                let speakerName = "Participante";
                let container = node.parentElement;
                let maxDepth = 15;
                let bestCandidate = null;

                while (container && maxDepth > 0 && !container.getAttribute('role')?.includes('region')) {
                    // 1. Verificar selectores directos y modernos/clásicos de Google Meet para el nombre del hablante
                    const speakerNode = container.querySelector('.zs7s8d, .KcIKk, .gK70I, .dw88Dd, .ad8jNd, .v1jTr, .YM1eL, .bIfLue, .J2aGie, [class*="name" i], [class*="speaker" i], [data-sender-name], [data-name]');
                    if (speakerNode && speakerNode !== node && !node.contains(speakerNode) && !speakerNode.contains(node)) {
                        const sText = (speakerNode.getAttribute('data-sender-name') || speakerNode.getAttribute('data-name') || speakerNode.textContent).trim();
                        if (sText && sText.length < 60 && sText !== node.textContent.trim()) {
                            speakerName = sText;
                            break;
                        }
                    }

                    // 2. Verificar avatar / imagen de perfil en el contenedor de subtítulos
                    const avatarImg = container.querySelector('img[src*="googleusercontent.com"], img[alt*="Foto"], img[alt*="Photo"], img[alt*="de "], img[class*="avatar" i]');
                    if (avatarImg && !bestCandidate) {
                        const altText = (avatarImg.getAttribute('alt') || '').trim();
                        if (altText && altText.length < 60) {
                            const cleanedAlt = altText
                                .replace(/^foto de perfil de /i, '')
                                .replace(/^profile photo of /i, '')
                                .replace(/^imagen de /i, '')
                                .replace(/^image of /i, '')
                                .trim();
                            if (cleanedAlt && cleanedAlt !== 'avatar' && cleanedAlt !== 'image' && cleanedAlt !== 'foto') {
                                bestCandidate = cleanedAlt;
                            }
                        }

                        if (!bestCandidate) {
                            const avatarParent = avatarImg.parentElement?.parentElement;
                            if (avatarParent) {
                                const spans = Array.from(avatarParent.querySelectorAll('span, div')).filter(el => 
                                    el !== node && 
                                    !node.contains(el) && 
                                    !el.contains(node) && 
                                    el !== avatarImg && 
                                    !el.contains(avatarImg) && 
                                    el.textContent.trim().length > 0 && 
                                    el.textContent.trim().length < 60 &&
                                    el.children.length === 0
                                );
                                if (spans.length > 0) {
                                    bestCandidate = spans[0].textContent.trim();
                                }
                            }
                        }
                    }

                    // 3. Verificar si el contenedor actual o hermano anterior es el encabezado con el nombre
                    const prevSibling = container.previousElementSibling;
                    if (prevSibling && prevSibling !== node && !prevSibling.contains(node) && !bestCandidate) {
                        const prevText = prevSibling.textContent.trim();
                        if (prevText && prevText.length > 0 && prevText.length < 60 && prevSibling.children.length <= 3 && !prevText.includes('arrow_downward') && !prevText.includes('Ir al final')) {
                            bestCandidate = prevText;
                        }
                    }

                    container = container.parentElement;
                    maxDepth--;
                }

                if (speakerName === "Participante" && bestCandidate && bestCandidate !== node.textContent.trim()) {
                    speakerName = bestCandidate;
                }

                if (!activeBlocksMap.has(node)) {
                    activeBlocksMap.set(node, { speaker: speakerName, fullText: currentText });
                } else {
                    const data = activeBlocksMap.get(node);
                    data.fullText = mergeText(data.fullText, currentText);
                    if (speakerName !== "Participante") data.speaker = speakerName;
                }
            });

            // Emitir solo los textos activos únicos actuando como buffer dinámico
            let activeTextArr = [];
            for (const data of activeBlocksMap.values()) {
                if (data.fullText && data.fullText.trim()) {
                    activeTextArr.push(`${data.speaker}: ${data.fullText.trim()}`);
                }
            }

            // Deduplicar localmente por si Google Meet generó múltiples nodos DOM activos para el mismo bloque de subtítulos
            let cleanActive = [];
            activeTextArr.forEach(line => {
                const colonIdx = line.indexOf(":");
                const speaker = colonIdx !== -1 ? line.substring(0, colonIdx).trim() : "Participante";
                const text = colonIdx !== -1 ? line.substring(colonIdx + 1).trim() : line;
                const norm = text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
                const words = norm.split(/\s+/);
                
                let covered = false;
                for (let i = 0; i < cleanActive.length; i++) {
                    const cLine = cleanActive[i];
                    const cColonIdx = cLine.indexOf(":");
                    const cSpeaker = cColonIdx !== -1 ? cLine.substring(0, cColonIdx).trim() : "Participante";
                    if (cSpeaker !== speaker) continue;
                    const cText = cColonIdx !== -1 ? cLine.substring(cColonIdx + 1).trim() : cLine;
                    const cNorm = cText.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
                    if (cNorm === norm || cNorm.includes(norm)) {
                        covered = true;
                        break;
                    }
                    if (norm.includes(cNorm)) {
                        cleanActive[i] = line;
                        covered = true;
                        break;
                    }
                    const cWords = cNorm.split(/\s+/);
                    if (words.length >= 10 && cWords.length >= 10) {
                        if (words.slice(0, 10).join(" ") === cWords.slice(0, 10).join(" ") || words.slice(-10).join(" ") === cWords.slice(-10).join(" ")) {
                            if (words.length >= cWords.length) cleanActive[i] = line;
                            covered = true;
                            break;
                        }
                    }
                }
                if (!covered) cleanActive.push(line);
            });

            const currentActiveText = cleanActive.join('\n');
            if (currentActiveText !== lastActiveText) {
                lastActiveText = currentActiveText;
                enviarMensajeExtension("ACTIVE_TRANSCRIPT_UPDATE", currentActiveText);
            }
        });

        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }

    let callEndedEmitted = false;
    let loggedInCallGlobal = false;

    function notifyCallEnded(reason) {
        flushTranscriptFn?.();
        if (callEndedEmitted) return;
        callEndedEmitted = true;
        try {
            if (chrome && chrome.runtime && chrome.runtime.sendMessage) {
                Promise.resolve(chrome.runtime.sendMessage({
                    type: "MEET_CALL_ENDED",
                    reason: reason || "left-call",
                    title: document.title || "",
                    url: window.location.href || ""
                })).catch(() => {});
            }
        } catch (e) {}
    }

    function monitorCallAndSubtitles() {
        console.log("[Meet Extension] Iniciando monitorCallAndSubtitles...");
        let isTranscriptionRunning = false;
        let loggedInCall = false;
        let ccAutoActivated = false;
        
        setInterval(() => {
            const inCall = !!getLeaveButton();
            if (!inCall) {
                if (loggedInCall) {
                    console.log("[Meet Extension] No en llamada activa (botón de salir no encontrado). Reseteando estado de subtítulos.");
                    loggedInCall = false;
                    loggedInCallGlobal = false;
                    ccAutoActivated = false;
                    notifyCallEnded("left-call");
                }
                return;
            }

            if (!loggedInCall) {
                console.log("[Meet Extension] ¡Llamada activa detectada!");
                loggedInCall = true;
                loggedInCallGlobal = true;
                callEndedEmitted = false;
            }

            const modalBtns = Array.from(document.querySelectorAll('button'));
            const applyBtn = modalBtns.find(b => {
                const text = b.textContent.trim().toLowerCase();
                return (text === 'aplicar' || text === 'apply') && b.offsetWidth > 0;
            });
            if (applyBtn) {
                console.log("[Meet Extension] Clic en botón de aplicación automática.");
                forceClick(applyBtn);
            }
            
            let ccBtn = null;
            let isOff = false;

            const icons = Array.from(document.querySelectorAll('i, span'));
            const ccIcon = icons.find(icon => {
                const text = (icon.textContent || '').trim().toLowerCase();
                return text === 'closed_caption_off' || text === 'closed_caption';
            });

            if (ccIcon) {
                ccBtn = ccIcon.closest('button');
                isOff = (ccIcon.textContent || '').trim().toLowerCase() === 'closed_caption_off';
            } else {
                const btns = Array.from(document.querySelectorAll('button'));
                ccBtn = btns.find(b => {
                    const label = (b.getAttribute('aria-label') || '').toLowerCase();
                    const tooltip = (b.getAttribute('data-tooltip') || '').toLowerCase();
                    const text = label + " " + tooltip;
                    
                    if (text.includes('emoji') || text.includes('reacci') || text.includes('reaction')) {
                        return false;
                    }
                    
                    return text.includes('subtítul') || text.includes('caption') || text.includes('subtitulo');
                });

                if (ccBtn) {
                    const label = (ccBtn.getAttribute('aria-label') || '').toLowerCase();
                    const isPressed = ccBtn.getAttribute('aria-pressed');
                    isOff = isPressed === 'false' || 
                            (label.includes('activar') && !label.includes('desactivar')) || 
                            (label.includes('turn on') && !label.includes('turn off'));
                }
            }

            if (ccBtn && ccBtn.offsetWidth > 0) {
                // Solo activar subtítulos al iniciar la reunión por primera vez (ccAutoActivated == false)
                if (isOff) {
                    if (!ccAutoActivated) {
                        console.log("[Meet Extension] Los subtítulos están APAGADOS al iniciar la reunión. Activando automáticamente por única vez...");
                        forceClick(ccBtn);
                        ccAutoActivated = true;
                    }
                } else {
                    if (!ccAutoActivated) {
                        ccAutoActivated = true;
                    }
                }

                if (!isTranscriptionRunning) {
                    console.log("[Meet Extension] Arrancando motor de transcripción (Node-Tracker)...");
                    isTranscriptionRunning = true;
                    startTranscriptionEngine();
                }
            } else {
                console.debug("[Meet Extension] No se encontró el botón de subtítulos (CC) visible.");
            }
        }, 2000);
    }

    function setupMeetControls() {
        if (!ctx.extensionEnabled) return;

        setupAutoLeave(notifyCallEnded);
        monitorCallAndSubtitles();

        window.addEventListener("pagehide", () => {
            if (loggedInCallGlobal) {
                notifyCallEnded("tab-closed");
            }
        });

        setTimeout(() => {
            if (ctx.autoDisableAudio) disableMicrophone();
            setTimeout(() => {
                if (ctx.autoDisableVideo) disableCamera();
                setTimeout(() => {
                    let attempts = 0;
                    const maxAttempts = 20;
                    const retryJoin = setInterval(() => {
                        attempts += 1;
                        autoJoinMeetingIfReady();
                        if (ctx.autoJoinExecuted || attempts >= maxAttempts) {
                            clearInterval(retryJoin);
                        }
                    }, 500);
                }, ctx.AUTO_JOIN_DELAY);
            }, 800);
        }, ctx.AUTO_DISABLE_DELAY);
    }

    function waitForMeetLoaded() {
        const checkMeet = setInterval(() => {
            if (ctx.getMicrophoneButton() || ctx.getCameraButton() || ctx.getJoinButton()) {
                clearInterval(checkMeet);
                setupMeetControls();
            }
        }, 500);

        setTimeout(() => {
            clearInterval(checkMeet);
            if (!ctx.autoJoinExecuted) {
                setupMeetControls();
            }
        }, 8000);
    }

    ctx.isAudioOn = isAudioOn;
    ctx.isVideoOn = isVideoOn;
    ctx.disableMicrophone = disableMicrophone;
    ctx.disableCamera = disableCamera;
    ctx.disableBoth = disableBoth;
    ctx.toggleMicrophone = toggleMicrophone;
    ctx.toggleCamera = toggleCamera;
    ctx.autoJoinMeetingIfReady = autoJoinMeetingIfReady;
    ctx.setupMeetControls = setupMeetControls;
    ctx.waitForMeetLoaded = waitForMeetLoaded;
})(window.DevScheduleContent || {});