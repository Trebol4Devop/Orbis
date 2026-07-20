export function initNotes() {
    const notesArea = document.getElementById("class-notes");
    const transcriptBox = document.getElementById("live-transcript");
    const btnSummarize = document.getElementById("btn-summarize");
    const btnClearTranscript = document.getElementById("btn-clear-transcript");
    const btnClearNotes = document.getElementById("btn-clear-notes");

    let lastSpeaker = "";
    let lastText = "";
    let lastNode = null;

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
        });
    }

    if (transcriptBox) {
        const savedTranscript = localStorage.getItem("devschedule_transcript");
        if (savedTranscript) {
            transcriptBox.innerHTML = savedTranscript;
            const lastLine = transcriptBox.lastElementChild;
            if (lastLine) {
                lastNode = lastLine;
            }
        }
    }

    if (btnClearTranscript && transcriptBox) {
        btnClearTranscript.addEventListener("click", () => {
            if (transcriptBox._saveTimeout) clearTimeout(transcriptBox._saveTimeout);
            transcriptBox._lastRawText = "";
            transcriptBox.innerHTML = '<p class="waiting-text">Esperando a que inicie una llamada en Google Meet...</p>';
            localStorage.removeItem("devschedule_transcript");
            lastSpeaker = "";
            lastText = "";
            lastNode = null;
            window.postMessage({ from: "devschedule-dashboard", data: { type: "CLEAR_TRANSCRIPT" } }, "*");
        });
    }

    if (btnClearNotes && notesArea) {
        btnClearNotes.addEventListener("click", () => {
            notesArea.value = "";
            localStorage.removeItem("devschedule_notes");
        });
    }

    window.addEventListener("message", (event) => {
        if (event.data?.from === "devschedule-ext") {
            // Log ligero para depuración sin saturar consola
        }
        
        if (event.data?.from === "devschedule-ext" && event.data?.data?.type === "NEW_TRANSCRIPT_LINE") {
            const data = event.data.data;
            if (!transcriptBox) return;

            if (transcriptBox._lastRawText === data.text) {
                return; // Sin cambios reales en el texto transcurrido
            }
            transcriptBox._lastRawText = data.text;

            if (!data.text || data.text.trim() === "") {
                if (!document.querySelector(".waiting-text")) {
                    transcriptBox.innerHTML = '<p class="waiting-text">Esperando a que inicie una llamada en Google Meet...</p>';
                }
                localStorage.removeItem("devschedule_transcript");
                lastSpeaker = "";
                lastText = "";
                lastNode = null;
                return;
            }

            const waitingText = document.querySelector(".waiting-text");
            if (waitingText) waitingText.remove();

            const escapeHtml = (str) => {
                const div = document.createElement('div');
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

            // Si la lista es más corta (ej. limpieza parcial) o se perdió sincronización de caché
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
                // Actualización incremental O(1) ultrarrápida usando caché JS _raw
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
                            // Guardar únicamente las últimas 200 líneas para no saturar nunca el límite de 5 MB de localStorage.
                            // La extensión de Chrome mantiene de forma segura el historial y transcripción completa en chrome.storage.local.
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
                        console.warn("[Notes] Límite de cuota en localStorage alcanzado. Se desactiva el guardado local de la transcripción para proteger la memoria y evitar errores (la extensión conserva la transcripción completa).");
                        transcriptBox._disableLocalSave = true;
                        try { localStorage.removeItem("devschedule_transcript"); } catch (err) {}
                    }
                }, 1500);
            }
        }
    });

    initObsidianExport(notesArea, transcriptBox);

    async function fetchWithRetry(url, options, maxRetries = 15, btnElement) {
        for (let i = 0; i < maxRetries; i++) {
            const response = await fetch(url, options);
            const data = await response.json();

            if (response.ok && !data.error) {
                return data;
            }

            const errorMessage = data.error?.message || "Error en la API";
            
            if (response.status === 401 || response.status === 403 || errorMessage.toLowerCase().includes("authentication")) {
                 throw new Error("Problema de autenticación. Verifica tu API Key: " + errorMessage);
            }

            const isQuotaError = response.status === 503 || response.status === 429 || errorMessage.toLowerCase().includes("quota") || errorMessage.toLowerCase().includes("exceeded");

            if (isQuotaError) {
                let waitTime = Math.pow(2, i) * 1500;
                
                const retryMatch = errorMessage.match(/retry in ([\d\.]+)s/i);
                if (retryMatch) {
                    waitTime = (parseFloat(retryMatch[1]) * 1000) + 2000; 
                }

                if (btnElement) {
                    btnElement.innerHTML = `<i class="ph-bold ph-spinner ph-spin"></i> Límite de cuota. Autoreintento en ${Math.ceil(waitTime/1000)}s...`;
                }
                
                await new Promise(res => setTimeout(res, waitTime));
            } else {
                throw new Error(errorMessage);
            }
        }
        throw new Error("Se agotaron los reintentos automáticos. Por favor, intenta de nuevo en unos minutos.");
    }

    if (btnSummarize && notesArea && transcriptBox) {
        btnSummarize.addEventListener("click", async () => {
            let apiKey = (localStorage.getItem("devschedule_api_key") || "").replace(/['"]/g, '').trim();
            const transcriptText = transcriptBox.innerText.trim();

            if (!apiKey) {
                alert("Por favor, configura tu API Key de OpenRouter en el menú superior (API).");
                return;
            }

            if (!transcriptText || transcriptText.includes("Esperando a que inicie")) {
                alert("La transcripción está vacía.");
                return;
            }

            btnSummarize.disabled = true;
            btnSummarize.innerHTML = '<i class="ph-bold ph-spinner ph-spin"></i> Preparando archivo para Antigravity...';

            try {
                // 1. Guardar automáticamente la nota estructurada con transcripción completa en la Bóveda de Obsidian
                autoSaveStructuredNote(notesArea, transcriptBox, "ANTIGRAVITY_RAW");

                // 2. Preparar el comando de activación para pegar en el chat con Antigravity
                const activeCourse = localStorage.getItem("obsidian_last_course") || "Mi Clase";
                const activeTopic = localStorage.getItem("obsidian_last_topic") || "Sesión de Hoy";
                const promptCmd = `🤖 Antigravity, por favor sigue rigurosamente las instrucciones de PROMPT_ANTIGRAVITY_RESUMEN.md en mi espacio de trabajo y genera los apuntes universitarios definitivos para el archivo .md de mi última clase: [${activeCourse}] - [${activeTopic}].`;

                // 3. Copiar al portapapeles y avisar al usuario
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(promptCmd);
                    alert("✅ ¡Archivo .md exportado a tu Bóveda de Obsidian y Comando Maestro copiado al portapapeles!\n\nAhora ve a tu chat de Antigravity, presiona Ctrl + V y presiona Enter.");
                } else {
                    prompt("✅ ¡Archivo .md exportado a tu Bóveda! Copia este comando para pegar en tu chat de Antigravity:", promptCmd);
                }
            } catch (error) {
                alert("Error al preparar archivo: " + error.message);
            } finally {
                btnSummarize.disabled = false;
                btnSummarize.innerHTML = '<i class="ph-fill ph-robot"></i> Exportar & Copiar para Antigravity';
            }
        });
    }

    // Escuchar eventos de fin de clase del dashboard para guardado automático (con protección anti-bucle / duplicados)
    const lastClassEndedTimestamps = {};
    window.addEventListener("message", (event) => {
        if (event.data?.from === "devschedule-dashboard" && event.data?.data?.type === "AUTO_SAVE_NOTES_ON_END") {
            const className = event.data.data.className || "Clase General";
            const nowTime = Date.now();
            if (lastClassEndedTimestamps[className] && (nowTime - lastClassEndedTimestamps[className] < 45 * 60 * 1000)) {
                console.log(`[Notes] Ignorando evento AUTO_SAVE_NOTES_ON_END duplicado para "${className}" (ya guardado hace menos de 45 minutos).`);
                return;
            }
            lastClassEndedTimestamps[className] = nowTime;
            console.log("[Notes] Recibido evento de término de clase, guardando apunte y transcripción automáticamente...");
            autoSaveStructuredNote(notesArea, transcriptBox, "CLASS_ENDED");
        }
    });

    // Solicitar la transcripción actual de forma proactiva al cargar
    setTimeout(() => {
        window.postMessage({ from: "devschedule-dashboard", data: { type: "GET_TRANSCRIPT" } }, "*");
    }, 500);
}

function initObsidianExport(notesArea, transcriptBox) {
    const btnExport = document.getElementById("btn-export-notes");
    const modal = document.getElementById("obsidian-export-modal");
    const btnClose = document.getElementById("btn-close-obsidian-modal");
    const courseSelect = document.getElementById("obsidian-course-select");
    const customCourseInput = document.getElementById("obsidian-custom-course");
    const topicInput = document.getElementById("obsidian-topic-input");
    const vaultStatus = document.getElementById("obsidian-vault-status");
    const btnChangeVault = document.getElementById("btn-change-obsidian-vault");
    const btnConfirmExport = document.getElementById("btn-confirm-obsidian-export");
    const btnFallbackDownload = document.getElementById("btn-download-obsidian-fallback");

    if (!btnExport || !modal) return;

    let vaultDirHandle = null;

    const openDB = () => {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open("devschedule_obsidian_db", 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains("handles")) {
                    db.createObjectStore("handles");
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    };

    const getSavedVaultHandle = async () => {
        try {
            const db = await openDB();
            return new Promise((resolve) => {
                const tx = db.transaction("handles", "readonly");
                const store = tx.objectStore("handles");
                const getReq = store.get("vaultDir");
                getReq.onsuccess = () => resolve(getReq.result || null);
                getReq.onerror = () => resolve(null);
            });
        } catch (e) {
            return null;
        }
    };

    const saveVaultHandleToDB = async (handle) => {
        try {
            const db = await openDB();
            const tx = db.transaction("handles", "readwrite");
            const store = tx.objectStore("handles");
            store.put(handle, "vaultDir");
        } catch (e) {
            console.error("Error guardando handle en DB:", e);
        }
    };

    const updateVaultStatusUI = async () => {
        try {
            const res = await fetch("http://localhost:5500/api/obsidian/status");
            if (res.ok) {
                const data = await res.json();
                if (data.connected && data.vaultPath) {
                    vaultStatus.textContent = `Conectada (Servidor Automático): ${data.vaultPath}`;
                    vaultStatus.style.color = "var(--accent-green)";
                    return;
                }
            }
        } catch (e) {}

        if (vaultDirHandle) {
            vaultStatus.textContent = `Conectada: ${vaultDirHandle.name} (Bóveda activa)`;
            vaultStatus.style.color = "var(--accent-green)";
        } else {
            const saved = await getSavedVaultHandle();
            if (saved) {
                vaultDirHandle = saved;
                vaultStatus.textContent = `Conectada: ${vaultDirHandle.name} (Bóveda guardada)`;
                vaultStatus.style.color = "var(--accent-green)";
            } else {
                vaultStatus.textContent = "Servidor Local / Escritorio/USAC/Bóveda USAC";
                vaultStatus.style.color = "var(--text-secondary)";
            }
        }
    };

    const populateCourses = () => {
        if (!courseSelect) return;
        courseSelect.innerHTML = '<option value="">Selecciona una clase...</option>';
        try {
            const savedClasses = JSON.parse(localStorage.getItem("devScheduleClasses") || "[]");
            const uniqueNames = [...new Set(savedClasses.map(c => c.name).filter(Boolean))];
            uniqueNames.forEach(name => {
                const opt = document.createElement("option");
                opt.value = name;
                opt.textContent = name;
                courseSelect.appendChild(opt);
            });
        } catch (e) {}
        const optCustom = document.createElement("option");
        optCustom.value = "__custom__";
        optCustom.textContent = "➕ Otro / Nuevo Curso...";
        courseSelect.appendChild(optCustom);
    };

    if (courseSelect) {
        courseSelect.addEventListener("change", () => {
            if (courseSelect.value === "__custom__") {
                customCourseInput.style.display = "block";
                customCourseInput.focus();
            } else {
                customCourseInput.style.display = "none";
            }
        });
    }

    btnExport.addEventListener("click", () => {
        populateCourses();
        updateVaultStatusUI();

        // 1. Detectar clase activa o actual transcribiéndose para auto-seleccionar curso y tipo
        const now = new Date();
        const currentDay = now.getDay();
        const currentTimeVal = now.getHours() * 60 + now.getMinutes();
        let activeClass = null;

        try {
            const savedClasses = JSON.parse(localStorage.getItem("devScheduleClasses") || "[]");
            activeClass = savedClasses.find(c => {
                if (c.id === 0 || !c.days || !c.days.includes(currentDay)) return false;
                const [sh, sm] = (c.startTime || "00:00").split(":").map(Number);
                const [eh, em] = (c.endTime || "00:00").split(":").map(Number);
                const startVal = sh * 60 + sm;
                const endVal = eh * 60 + em + (c.extraMinutes || 0);
                return currentTimeVal >= (startVal - 15) && currentTimeVal <= (endVal + 15);
            });
            if (!activeClass && savedClasses.length > 0) {
                const todayClasses = savedClasses.filter(c => c.id !== 0 && c.days && c.days.includes(currentDay));
                if (todayClasses.length > 0) {
                    activeClass = todayClasses[todayClasses.length - 1];
                }
            }
        } catch (e) {}

        const activeTitle = (activeClass ? activeClass.name : "") || (document.title !== "DevSchedule" ? document.title : "");

        if (activeClass && activeClass.name && courseSelect) {
            courseSelect.value = activeClass.name;
        } else if (activeTitle && courseSelect) {
            Array.from(courseSelect.options).forEach(opt => {
                if (opt.value && opt.value !== "__custom__" && activeTitle.toLowerCase().includes(opt.value.toLowerCase())) {
                    courseSelect.value = opt.value;
                }
            });
        }

        if (courseSelect && !courseSelect.value && activeTitle) {
            courseSelect.value = "__custom__";
            if (customCourseInput) {
                customCourseInput.value = activeTitle;
                customCourseInput.style.display = "block";
            }
        } else if (courseSelect && courseSelect.value === "__custom__") {
            if (customCourseInput) customCourseInput.style.display = "block";
        } else if (customCourseInput) {
            customCourseInput.style.display = "none";
        }

        // 2. Determinar automáticamente si es Clase Magistral o Laboratorio según el título o texto transcribiéndose
        const isLab = /\b(lab|laboratorio|práctica|practica|taller)\b/i.test(activeTitle) ||
                      /\blaboratorio\b/i.test((notesArea.value || "").slice(0, 300)) ||
                      /\blaboratorio\b/i.test((transcriptBox.innerText || "").slice(0, 500));

        if (isLab) {
            const labRadio = document.querySelector('input[name="obsidian-class-type"][value="Laboratorio"]');
            if (labRadio) labRadio.checked = true;
        } else {
            const magRadio = document.querySelector('input[name="obsidian-class-type"][value="Clase Magistral"]');
            if (magRadio) magRadio.checked = true;
        }

        const notesText = (notesArea.value || "").trim();
        let suggestedTopic = "";
        if (notesText) {
            const firstLine = notesText.split("\n")[0].replace(/^#+\s*/, "").replace(/[\*\_\>]/g, "").trim();
            if (firstLine && firstLine.length > 3 && firstLine.length < 60) {
                suggestedTopic = firstLine;
            }
        }
        if (!suggestedTopic) {
            const cleanTitle = activeTitle ? activeTitle.replace(/\s*[-\(\[]?\s*\b(lab|laboratorio|práctica|practica)\b\s*[\)\]]?.*$/i, "").trim() : "";
            suggestedTopic = cleanTitle ? `Sesión de ${cleanTitle}` : `Sesión del ${new Date().toLocaleDateString()}`;
        }
        if (topicInput) topicInput.value = suggestedTopic;

        modal.classList.add("active");
    });

    if (btnClose) {
        btnClose.addEventListener("click", () => modal.classList.remove("active"));
    }

    if (btnChangeVault) {
        btnChangeVault.addEventListener("click", async () => {
            if (!window.showDirectoryPicker) {
                // Si el navegador no soporta carpetas nativas, ejecutamos la descarga del .md directamente sin alerta.
                if (btnFallbackDownload) btnFallbackDownload.click();
                return;
            }
            try {
                const handle = await window.showDirectoryPicker({ id: "obsidian_vault_usac", startIn: "desktop" });
                vaultDirHandle = handle;
                await saveVaultHandleToDB(handle);
                updateVaultStatusUI();
            } catch (e) {
                if (e.name !== "AbortError") {
                    console.error("Error al seleccionar bóveda:", e);
                    if (btnFallbackDownload) btnFallbackDownload.click();
                }
            }
        });
    }

    const formatLocalObsidianContent = (courseName, classType, topicName) => {
        return formatObsidianContent(notesArea, transcriptBox, courseName, classType, topicName);
    };

    const getSelectedCourse = () => {
        let course = "Curso General";
        if (!courseSelect) return course;
        if (courseSelect.value === "__custom__") {
            course = (customCourseInput.value || "").trim() || "Curso General";
        } else {
            course = courseSelect.value || "Curso General";
        }
        return course.replace(/^(Lab|Laboratorio|Práctica|Practica)\s+/i, "").trim();
    };

    const getSelectedType = () => {
        const checkedRadio = document.querySelector('input[name="obsidian-class-type"]:checked');
        return checkedRadio ? checkedRadio.value : "Clase Magistral";
    };

    if (btnConfirmExport) {
        btnConfirmExport.addEventListener("click", async () => {
            const courseName = getSelectedCourse();
            const classType = getSelectedType();
            const topicName = (topicInput.value || "").trim() || `Sesión ${new Date().toLocaleDateString("es-GT")}`;

            // 1. Guardado automático estructurado en carpetas exactas via Servidor Local (0 prompts, no descarga suelta)
            const savedViaServer = await autoSaveStructuredNote(notesArea, transcriptBox, "MANUAL_EXPORT", courseName, classType, topicName);
            if (savedViaServer) {
                modal.classList.remove("active");
                return;
            }

            if (!vaultDirHandle) {
                const saved = await getSavedVaultHandle();
                if (saved) vaultDirHandle = saved;
            }

            if (!vaultDirHandle && window.showDirectoryPicker) {
                try {
                    vaultDirHandle = await window.showDirectoryPicker({ id: "obsidian_vault_usac", startIn: "desktop" });
                    await saveVaultHandleToDB(vaultDirHandle);
                    updateVaultStatusUI();
                } catch (e) {
                    if (e.name === "AbortError") return;
                }
            }

            // Si no hay soporte para showDirectoryPicker o no se seleccionó carpeta, ejecutamos inmediatamente la descarga .md sin mostrar alerta del navegador
            if (!vaultDirHandle || !window.showDirectoryPicker) {
                if (btnFallbackDownload) btnFallbackDownload.click();
                return;
            }

            try {
                if ((await vaultDirHandle.queryPermission({ mode: "readwrite" })) !== "granted") {
                    const perm = await vaultDirHandle.requestPermission({ mode: "readwrite" });
                    if (perm !== "granted") {
                        if (btnFallbackDownload) btnFallbackDownload.click();
                        return;
                    }
                }
            } catch (e) {
                console.warn("No se pudo verificar permiso en carpeta nativa, procediendo con descarga .md inmediata:", e);
                if (btnFallbackDownload) btnFallbackDownload.click();
                return;
            }

            try {
                const safeCourseName = courseName.replace(/[<>:"/\\|?*]+/g, "_").trim();
                const courseDir = await vaultDirHandle.getDirectoryHandle(safeCourseName, { create: true });

                const safeType = classType.replace(/[<>:"/\\|?*]+/g, "_").trim();
                const typeDir = await courseDir.getDirectoryHandle(safeType, { create: true });

                const datePrefix = new Date().toISOString().split("T")[0];
                const safeTopic = topicName.replace(/[<>:"/\\|?*]+/g, "_").trim();
                const fileName = `${datePrefix} - ${safeTopic}.md`;

                const fileHandle = await typeDir.getFileHandle(fileName, { create: true });
                const writable = await fileHandle.createWritable();
                const markdownText = formatLocalObsidianContent(courseName, classType, topicName);
                await writable.write(markdownText);
                await writable.close();

                await updateNativeCourseIndex(courseDir, safeCourseName);

                modal.classList.remove("active");
                const alertModal = document.getElementById("custom-alert-modal");
                const alertText = document.getElementById("custom-alert-text");
                if (alertModal && alertText) {
                    alertText.innerHTML = `¡Archivo e Índice de Curso guardados con éxito en tu Bóveda de Obsidian!<br><br><strong>Ruta en Bóveda:</strong><br><code style="color:var(--accent-purple);">${safeCourseName}/${safeType}/${fileName}</code>`;
                    alertModal.classList.add("active");
                } else {
                    alert(`¡Guardado en Bóveda! ${safeCourseName}/${safeType}/${fileName}`);
                }
            } catch (err) {
                console.warn("Fallo en escritura nativa del archivo, realizando descarga automática .md:", err);
                if (btnFallbackDownload) btnFallbackDownload.click();
            }
        });
    }

    if (btnFallbackDownload) {
        btnFallbackDownload.addEventListener("click", () => {
            const courseName = getSelectedCourse();
            const classType = getSelectedType();
            const topicName = (topicInput.value || "").trim() || `Sesión ${new Date().toLocaleDateString()}`;

            const markdownText = formatLocalObsidianContent(courseName, classType, topicName);
            const datePrefix = new Date().toISOString().split("T")[0];
            const safeTopic = topicName.replace(/[<>:"/\\|?*]+/g, "_").trim();
            const fileName = `${datePrefix} - ${safeTopic}.md`;

            const blob = new Blob([markdownText], { type: "text/markdown;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = fileName;
            a.click();

            modal.classList.remove("active");
        });
    }

    async function updateNativeCourseIndex(courseDirHandle, courseName) {
        try {
            let notes = [];
            for await (const [name, handle] of courseDirHandle.entries()) {
                if (handle.kind === "directory") {
                    for await (const [subName, subHandle] of handle.entries()) {
                        if (subHandle.kind === "file" && subName.endsWith(".md") && !subName.startsWith("_Índice") && !subName.startsWith("Índice")) {
                            try {
                                const file = await subHandle.getFile();
                                const content = await file.text();
                                const relPath = `${name}/${subName}`;
                                parseAndPushNote(notes, content, subName, relPath, name, file);
                            } catch (e) {}
                        }
                    }
                } else if (handle.kind === "file" && name.endsWith(".md") && !name.startsWith("_Índice") && !name.startsWith("Índice")) {
                    try {
                        const file = await handle.getFile();
                        const content = await file.text();
                        parseAndPushNote(notes, content, name, name, "Clase Magistral", file);
                    } catch (e) {}
                }
            }

            function parseAndPushNote(notesArr, content, fileName, relPath, parentName, fileObj) {
                let fecha = "";
                const dateYaml = content.match(/^[ \t]*fecha:\s*["']?(\d{4}[-/]\d{1,2}[-/]\d{1,2})["']?/im);
                if (dateYaml && dateYaml[1]) {
                    fecha = dateYaml[1].replace(/\//g, "-");
                } else {
                    const dateYamlAny = content.match(/^[ \t]*fecha:\s*["']?([^\r\n"']+)["']?/im);
                    if (dateYamlAny && dateYamlAny[1] && /\d{4}/.test(dateYamlAny[1])) {
                        fecha = dateYamlAny[1].trim();
                    } else {
                        const dateBody = content.match(/(?:📅|🗓️)?\s*\*?\*?\bFecha:\s*\*?\*?\s*["']?(\d{4}[-/]\d{1,2}[-/]\d{1,2})/i);
                        if (dateBody && dateBody[1]) {
                            fecha = dateBody[1].replace(/\//g, "-");
                        } else {
                            const dateFile = fileName.match(/(\d{4}[-/]\d{1,2}[-/]\d{1,2})/);
                            if (dateFile && dateFile[1]) {
                                fecha = dateFile[1].replace(/\//g, "-");
                            } else {
                                const dateBlock = content.slice(0, 800).match(/\b(\d{4}[-/]\d{1,2}[-/]\d{1,2})\b/);
                                if (dateBlock && dateBlock[1]) {
                                    fecha = dateBlock[1].replace(/\//g, "-");
                                } else if (fileObj && fileObj.lastModified) {
                                    const d = new Date(fileObj.lastModified);
                                    if (!isNaN(d) && d.getFullYear() >= 2020) {
                                        fecha = d.toISOString().split("T")[0];
                                    } else {
                                        fecha = new Date().toISOString().split("T")[0];
                                    }
                                } else {
                                    fecha = new Date().toISOString().split("T")[0];
                                }
                            }
                        }
                    }
                }

                let tipo = "";
                const typeYaml = content.match(/^tipo:\s*"([^"]+)"/m) || content.match(/^tipo:\s*([^\r\n]+)/m);
                if (typeYaml && typeYaml[1]) tipo = typeYaml[1].replace(/["']/g, "").trim();
                else if (relPath.toLowerCase().includes("laboratorio") || parentName.toLowerCase().includes("laboratorio")) tipo = "Laboratorio";
                else tipo = "Clase Magistral";

                let topic = "";
                const headingMatch = content.match(/^#\s*[^—\n]+—\s*([^\r\n]+)/m) || content.match(/^#\s*([^\r\n]+)/m);
                if (headingMatch && headingMatch[1]) topic = headingMatch[1].replace(/^[^\w\d—]+—\s*/, "").trim();
                else topic = fileName.replace(/^\d{4}-\d{2}-\d{2}\s*-\s*/, "").replace(/\.md$/i, "").trim();

                const hasAI = !content.includes("*No se generaron apuntes para esta sesión.*") && content.includes("## Apuntes y Resumen (IA)");
                const linkPath = relPath.replace(/\.md$/i, "");

                notesArr.push({ fecha, tipo, topic, hasAI, linkPath });
            }

            notes.sort((a, b) => b.fecha.localeCompare(a.fecha));

            const total = notes.length;
            const magistrales = notes.filter(n => n.tipo.toLowerCase().includes("magistral")).length;
            const laboratorios = notes.filter(n => n.tipo.toLowerCase().includes("laboratorio")).length;
            const lastLink = notes.length > 0 ? `[[${notes[0].linkPath}|${notes[0].topic} (${notes[0].fecha})]]` : "Ninguno";

            const nowStr = new Date().toISOString().split("T")[0];
            const nowTimeStr = new Date().toTimeString().split(" ")[0];

            let creadoStr = nowStr;
            try {
                const oldIndexHandle = await courseDirHandle.getFileHandle(`_Índice - ${courseName}.md`);
                if (oldIndexHandle) {
                    const oldFile = await oldIndexHandle.getFile();
                    const oldContent = await oldFile.text();
                    const matchCreado = oldContent.match(/^[ \t]*creado:\s*["']?([^\r\n"']+)["']?/im);
                    if (matchCreado && matchCreado[1]) {
                        creadoStr = matchCreado[1].trim();
                    }
                }
            } catch (e) {}

            const markdown = `---
curso: "${courseName}"
tags:
  - USAC
  - devschedule
  - indice_curso
creado: ${creadoStr}
actualizado: ${nowStr}T${nowTimeStr}
---

# Índice General de Apuntes: ${courseName}

> [!TIP] Organización y Control de Apuntes
> Este archivo es la **tabla de contenidos e índice dinámico** de la materia **${courseName}**, actualizado automáticamente en tiempo real por **DevSchedule AI**. Todas tus sesiones (clases magistrales y laboratorios) se organizan aquí para que puedas consultar su historial en orden y navegar con un solo clic desde tu Bóveda de Obsidian.

---

## Resumen Estadístico del Curso
- **Total de Sesiones Registradas:** **${total}**
- **Clases Magistrales:** ${magistrales}
- **Laboratorios / Prácticas:** ${laboratorios}
- **Última Sesión Registrada:** ${lastLink}

---

## Tabla General de Sesiones y Apuntes

| # | Fecha | Tipo de Sesión | Tema o Título de la Sesión | Resumen AI | Enlace al Apunte |
|---|---|---|---|---|---|
${notes.map((n, idx) => `| **${notes.length - idx}** | ${n.fecha} | \`#${n.tipo.replace(/\s+/g, "_")}\` | **${n.topic}** | ${n.hasAI ? "Sí" : "—"} | [[${n.linkPath}\\|Ver Apunte]] |`).join("\n")}

---

### Notas de Navegación
- Haz clic en cualquier enlace de la columna **Enlace al Apunte** (\`[[...]]\`) para abrir el documento completo.
- Cada vez que generes o guardes un nuevo apunte mediante **DevSchedule AI**, esta tabla se regenera y ordena automáticamente.
`;

            const indexFileHandle = await courseDirHandle.getFileHandle(`_Índice - ${courseName}.md`, { create: true });
            const writable = await indexFileHandle.createWritable();
            await writable.write(markdown);
            await writable.close();
        } catch (e) {
            console.warn("[Native Index] No se pudo escribir índice nativo:", e);
        }
    }
}

export function formatObsidianContent(notesArea, transcriptBox, courseName, classType, topicName) {
    const now = new Date();
    const dateStr = now.toISOString().split("T")[0];
    const timeStr = now.toTimeString().split(" ")[0];
    const datetimeStr = `${dateStr}T${timeStr}`;

    const cleanCourse = courseName || "Curso General";
    const cleanTopic = topicName || "Sesión de Clase";
    const cleanType = classType || "Clase Magistral";

    const courseTag = cleanCourse.toLowerCase().replace(/[^a-z0-9]/g, "_");
    const typeTag = cleanType.toLowerCase().replace(/[^a-z0-9]/g, "_");

    let notesContent = (notesArea && notesArea.value ? notesArea.value : "").trim();
    if (!notesContent) {
        notesContent = "*No se generaron apuntes para esta sesión.*";
    }

    let transcriptContent = (transcriptBox && transcriptBox.innerText ? transcriptBox.innerText : "").trim();
    if (transcriptContent.includes("Esperando a que inicie una llamada en Google Meet")) {
        transcriptContent = "*Sin transcripción registrada en esta sesión.*";
    }

    return `---
tags:
  - USAC
  - devschedule
  - apuntes
  - ${courseTag}
  - ${typeTag}
curso: "${cleanCourse}"
tipo: "${cleanType}"
fecha: ${dateStr}
creado: ${datetimeStr}
---

# ${cleanCourse} — ${cleanTopic}

> [!INFO] Detalles de la Sesión
> - **Fecha:** ${dateStr}
> - **Curso:** [[${cleanCourse}]]
> - **Tipo:** #${typeTag}
> - **Resumen:** Generado por DevSchedule AI

---

## Apuntes y Resumen (IA)

${notesContent}

---

## Transcripción Completa de la Clase

> [!NOTE]- Ver Transcripción de Google Meet (Desplegable)
> \`\`\`text
> ${transcriptContent}
> \`\`\`

---
*Exportado automáticamente hacia **Bóveda Obsidian USAC***
`;
}

export async function autoSaveStructuredNote(notesArea, transcriptBox, triggerReason = "AUTO", customCourse = null, customType = null, customTopic = null) {
    let courseName = customCourse;
    if (!courseName) {
        try {
            const savedClasses = JSON.parse(localStorage.getItem("devScheduleClasses") || "[]");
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
            if (activeClass && activeClass.name) courseName = activeClass.name;
        } catch (e) {}
    }
    if (!courseName && document.title && document.title !== "DevSchedule") {
        courseName = document.title.replace(/\s*-\s*DevSchedule.*/i, "").trim();
    }
    if (!courseName) {
        const courseSelect = document.getElementById("obsidian-course-select");
        if (courseSelect && courseSelect.value && courseSelect.value !== "__custom__") {
            courseName = courseSelect.value;
        } else {
            const customCourseInput = document.getElementById("obsidian-custom-course");
            if (customCourseInput && customCourseInput.value.trim()) {
                courseName = customCourseInput.value.trim();
            }
        }
    }
    if (!courseName) courseName = "Curso General";

    let classType = customType;
    if (!classType) {
        const isLab = /\b(lab|laboratorio|práctica|practica|taller)\b/i.test(courseName) ||
                      /\blaboratorio\b/i.test((notesArea?.value || "").slice(0, 300)) ||
                      /\blaboratorio\b/i.test((transcriptBox?.innerText || "").slice(0, 500));
        classType = isLab ? "Laboratorio" : "Clase Magistral";
    }

    courseName = courseName.replace(/^(Lab|Laboratorio|Práctica|Practica)\s+/i, "").trim();

    let topicName = customTopic;
    if (!topicName) {
        const notesText = (notesArea?.value || "").trim();
        if (notesText) {
            const firstLine = notesText.split("\n")[0].replace(/^#+\s*/, "").replace(/[\*\_\>]/g, "").trim();
            if (firstLine && firstLine.length > 3 && firstLine.length < 65) {
                topicName = firstLine;
            }
        }
    }
    if (!topicName) {
        const cleanCourse = courseName.replace(/\s*[-\(\[]?\s*\b(lab|laboratorio|práctica|practica)\b\s*[\)\]]?.*$/i, "").trim();
        topicName = cleanCourse ? `Sesión de ${cleanCourse}` : `Sesión del ${new Date().toLocaleDateString("es-GT")}`;
    }

    const markdownText = formatObsidianContent(notesArea, transcriptBox, courseName, classType, topicName);

    try {
        const response = await fetch("http://localhost:5500/api/obsidian/save", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                course: courseName,
                type: classType,
                topic: topicName,
                content: markdownText
            })
        });
        if (response.ok) {
            const data = await response.json();
            if (data.success) {
                console.log("[AutoSave] Apunte guardado estructuradamente por servidor local:", data.relativePath);
                const vaultStatus = document.getElementById("obsidian-vault-status");
                if (vaultStatus) {
                    vaultStatus.textContent = `Conectada (Servidor Automático): ${data.relativePath}`;
                    vaultStatus.style.color = "var(--accent-green)";
                }
                if (triggerReason === "IA_SUMMARY") {
                    import("../core/notifications.js").then(({ notify }) => {
                        notify("📚 Apunte Guardado Automáticamente", `${courseName} (${classType}) ➔ ${data.relativePath}`);
                    }).catch(() => {});
                } else if (triggerReason === "CLASS_ENDED") {
                    import("../core/notifications.js").then(({ notify }) => {
                        notify("✅ Clase Finalizada - Apunte Guardado", `Se guardó el historial de ${courseName} en Bóveda USAC.`);
                    }).catch(() => {});
                } else if (triggerReason === "MANUAL_EXPORT") {
                    const alertModal = document.getElementById("custom-alert-modal");
                    const alertText = document.getElementById("custom-alert-text");
                    if (alertModal && alertText) {
                        alertText.innerHTML = `¡Archivo guardado con éxito y estructurado automáticamente por carpetas!<br><br><strong>Ruta exacta en tu Bóveda:</strong><br><code style="color:var(--accent-purple);">${data.relativePath}</code>`;
                        alertModal.classList.add("active");
                    } else {
                        alert(`¡Guardado en Bóveda! ${data.relativePath}`);
                    }
                }
                return true;
            }
        }
    } catch (err) {
        console.warn("[AutoSave] Servidor local no disponible para guardado directo:", err);
    }
    return false;
}