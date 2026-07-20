import { state, saveClasses } from "../core/state.js";
import { customAlert, customConfirm } from "../core/alerts.js";
import { notify, requestNotificationPermission } from "../core/notifications.js";

const dayNames = ["D", "L", "M", "M", "J", "V", "S"];

const grid = document.getElementById("grid");
const clock = document.getElementById("clock");
const subtitle = document.querySelector(".subtitle");

const modal = document.getElementById("class-modal");
const modalTitle = document.getElementById("modal-title");
const inpName = document.getElementById("inp-name");
const inpPlatform = document.getElementById("inp-platform");
const inpUrl = document.getElementById("inp-url");
const inpStart = document.getElementById("inp-start");
const inpEnd = document.getElementById("inp-end");
const dayCheckboxes = document.querySelectorAll(".day-cb");

let currentEditId = null;

function clearModal() {
    inpName.value = "";
    inpPlatform.value = "";
    inpUrl.value = "";
    inpStart.value = "";
    inpEnd.value = "";
    dayCheckboxes.forEach((cb) => {
        cb.checked = false;
    });
    currentEditId = null;
}

function renderDayDots(classDays) {
    return [1, 2, 3, 4, 5, 6]
        .map((d) => `<div class="day-dot ${classDays.includes(d) ? "active-day" : ""}">${dayNames[d]}</div>`)
        .join("");
}

// Inyecta la hora de finalización y credenciales de cuenta en la URL para que la extensión la lea
function getMeetUrlWithEnd(url, endTime, extraMinutes = 0) {
    try {
        if (!url || !url.includes("meet.google.com")) return url;
        const [eh, em] = endTime.split(":").map(Number);
        const endTimeVal = eh * 60 + em + extraMinutes; // Minutos totales desde medianoche
        const u = new URL(url);
        u.searchParams.delete("dsEnd");
        u.searchParams.delete("pli");
        u.searchParams.delete("authuser");
        u.searchParams.set("dsEnd", endTimeVal);
        u.searchParams.set("pli", "1");
        u.searchParams.set("authuser", "1");
        return u.toString();
    } catch(e) {
        return url;
    }
}

export function renderClasses() {
    if (!grid) return;

    grid.innerHTML = state.classes
        .map((cls) => {
            const extra = cls.extraMinutes || 0;
            const finalUrl = cls.id === 0 ? cls.url : getMeetUrlWithEnd(cls.url, cls.endTime, extra);
            
            let timeDisplay = `${cls.startTime} - ${cls.endTime}`;
            if (extra > 0) {
                const [eh, em] = cls.endTime.split(":").map(Number);
                const totalMins = eh * 60 + em + extra;
                const endH = Math.floor(totalMins / 60) % 24;
                const endM = totalMins % 60;
                const endStr = `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
                timeDisplay += ` <span style="color: var(--accent-green); font-weight: 600;">(+${extra}m ➔ ${endStr})</span>`;
            }

            return `
            <div class="card" 
                data-id="${cls.id}"
                data-start="${cls.startTime}" 
                data-end="${cls.endTime}" 
                data-extra="${extra}"
                data-days="[${cls.days}]"
                data-url="${finalUrl}">
                <div class="card-header">
                    <div>
                        <div class="subject">${cls.name}</div>
                        <div class="time-badge">${timeDisplay}</div>
                        <div class="days-row">
                            ${
                                cls.id === 0
                                    ? '<span style="font-size:0.75rem; color:var(--text-secondary); font-weight: 500;">Diario</span>'
                                    : renderDayDots(cls.days)
                            }
                        </div>
                    </div>
                    <div class="platform-icon">
                        ${
                            cls.id === 0
                                ? '<i class="ph ph-globe" style="font-size: 1.5rem; color: var(--accent-blue);"></i>'
                                : '<i class="ph ph-video-camera" style="font-size: 1.5rem; color: var(--text-primary);"></i>'
                        }
                    </div>
                </div>

                <div>
                    <small class="status-text" style="display:block; margin-bottom:15px; font-weight:500; font-size: 0.85rem;"></small>
                    <div class="card-actions">
                        <a href="${finalUrl}" target="_blank" class="btn-launch">Abrir</a>
                        ${cls.id !== 0 ? `
                        <button class="btn-action" onclick="window.DevScheduleApp.openExtraTimeModal(${cls.id})" title="Añadir tiempo extra a la clase">
                            <i class="ph ph-plus-circle" style="color: var(--accent-green); font-size: 1.15rem;"></i>
                        </button>` : ''}
                        <button class="btn-action" onclick="window.DevScheduleApp.copyLink('${finalUrl}')" title="Copiar enlace">
                            <i class="ph ph-copy"></i>
                        </button>
                        <button class="btn-action" onclick="window.DevScheduleApp.openEditModal(${cls.id})" title="Editar clase">
                            <i class="ph ph-pencil-simple"></i>
                        </button>
                        <button class="btn-action btn-delete" onclick="window.DevScheduleApp.deleteClass(${cls.id})" title="Eliminar clase">
                            <i class="ph ph-trash"></i>
                        </button>
                    </div>
                </div>

                <div class="progress-container">
                    <div class="progress-bar"></div>
                </div>
            </div>
        `;
        })
        .join("");
}

function closeAutoJoinedMeet(classId, className, reason = "class-ended") {
    const session = state.autoJoinState[classId];
    if (!session) return;

    const meetWindow = session.meetWindow;
    if (meetWindow && !meetWindow.closed) {
        try {
            meetWindow.close();
        } catch (e) {
            console.error("No se pudo cerrar la ventana desde JS", e);
        }
    }
    
    if (reason === "class-ended") {
        notify("Clase finalizada", `${className} terminada automáticamente.`);
        window.postMessage({ from: "devschedule-dashboard", data: { type: "AUTO_SAVE_NOTES_ON_END", className, reason } }, "*");
    }

    delete state.autoJoinState[classId];
}

export function autoJoinCall(url, classId, className) {
    if (state.autoJoinState[classId]) return;

    state.autoJoinState[classId] = {
        className,
        url,
        openedAt: Date.now(),
        meetWindow: null
    };

    notify("Clase iniciada", `${className} - uniéndose automáticamente...`);

    setTimeout(() => {
        if (window.parent !== window) {
            window.parent.postMessage({ from: "devschedule", action: "openingGoogleMeet", className }, "*");
        }
        
        const meetWindow = window.open(url, "_blank");
        if (!meetWindow) {
            customAlert(`⛔ El navegador bloqueó la apertura de ${className}. 
                Por favor, da clic en el ícono rojo de "Ventanas emergentes" en la barra de direcciones y selecciona "Permitir siempre".`);
        }
        
        if (state.autoJoinState[classId]) {
            state.autoJoinState[classId].meetWindow = meetWindow || null;
        }
    }, 2000);
}

const classEndedTracker = {};

function checkActiveClasses(now) {
    const currentDay = now.getDay();
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();
    const currentTimeVal = currentHour * 60 + currentMin;

    let activeClassFound = false;

    document.querySelectorAll(".card").forEach((card) => {
        const start = card.dataset.start;
        const end = card.dataset.end;
        const days = JSON.parse(card.dataset.days);
        const id = parseInt(card.dataset.id, 10);
        const url = card.dataset.url;
        const className = card.querySelector(".subject")?.textContent || "Clase";

        const [sh, sm] = start.split(":").map(Number);
        const [eh, em] = end.split(":").map(Number);

        const extraMins = card.dataset.extra ? parseInt(card.dataset.extra, 10) : 0;
        const startTimeVal = sh * 60 + sm;
        const endTimeVal = eh * 60 + em + extraMins;

        const statusEl = card.querySelector(".status-text");
        const progressEl = card.querySelector(".progress-bar");
        const btnEl = card.querySelector(".btn-launch");

        card.classList.remove("active", "upcoming");
        if (progressEl) progressEl.style.width = "0%";
        if (statusEl) statusEl.style.color = "";

        if (id !== 0 && btnEl) {
            btnEl.innerHTML = 'Abrir';
        }

        if (days.includes(currentDay)) {
            if (currentTimeVal >= startTimeVal && currentTimeVal < endTimeVal) {
                if (id === 0) {
                    if (statusEl) statusEl.textContent = "En línea";
                    if (btnEl) btnEl.textContent = "Conectar";
                } else {
                    card.classList.add("active");
                    card.dataset.running = "true";
                    card.dataset.wasRunning = "true";
                    delete classEndedTracker[`${id}_${currentDay}_${endTimeVal}`];

                    const totalDuration = endTimeVal - startTimeVal;
                    const elapsed = currentTimeVal - startTimeVal;
                    const percentage = Math.min(100, (elapsed / totalDuration) * 100);

                    if (progressEl) progressEl.style.width = `${percentage}%`;
                    if (statusEl) {
                        if (extraMins > 0 && currentTimeVal >= (eh * 60 + em)) {
                            statusEl.textContent = `⏳ En Tiempo Extra (+${extraMins}m)`;
                            statusEl.style.color = "var(--accent-green)";
                        } else {
                            statusEl.textContent = `En progreso (${Math.floor(percentage)}%)`;
                        }
                    }
                    if (btnEl) btnEl.textContent = "Acceder";

                    document.title = className;
                    activeClassFound = true;

                    if (!state.autoJoinState[id]) {
                        autoJoinCall(url, id, className);
                    }
                }
            } else if (currentTimeVal < startTimeVal && startTimeVal - currentTimeVal <= 15) {
                const minutesLeft = startTimeVal - currentTimeVal;
                card.classList.add("upcoming");
                if (statusEl) statusEl.textContent = `Inicia en ${minutesLeft}m`;
            } else {
                const endedKey = `${id}_${currentDay}_${endTimeVal}`;
                const wasRunning = card.dataset.running === "true" || card.dataset.wasRunning === "true";
                if (card.dataset.running === "true") {
                    card.dataset.running = "false";
                }
                if (wasRunning && currentTimeVal >= endTimeVal && !classEndedTracker[endedKey]) {
                    classEndedTracker[endedKey] = true;
                    if (!state.autoJoinState[id]) {
                        window.postMessage({ from: "devschedule-dashboard", data: { type: "AUTO_SAVE_NOTES_ON_END", className, reason: "schedule-ended" } }, "*");
                    }
                }
                if (statusEl) {
                    statusEl.textContent = "Inactivo";
                    statusEl.style.color = "var(--text-secondary)";
                }
                if (state.autoJoinState[id]) {
                    classEndedTracker[endedKey] = true;
                    closeAutoJoinedMeet(id, className, "class-ended");
                }
            }
        } else {
            if (statusEl) {
                statusEl.textContent = "Fuera de horario";
                statusEl.style.color = "var(--text-secondary)";
            }
            if (state.autoJoinState[id]) {
                closeAutoJoinedMeet(id, className, "day-offline");
            }
        }
    });

    if (!activeClassFound) {
        document.title = "DevSchedule";
    }
}

export function updateClock() {
    const now = new Date();
    if (clock) {
        clock.textContent = now.toLocaleTimeString("es-GT", { hour12: false });
    }

    const menubarTime = document.getElementById("menubar-time");
    if (menubarTime) {
        menubarTime.textContent = now.toLocaleTimeString("es-GT", { hour: "2-digit", minute: "2-digit" });
    }

    const dateOptions = { weekday: "long", year: "numeric", month: "long", day: "numeric" };
    const dateString = now.toLocaleDateString("es-GT", dateOptions);
    if (subtitle) {
        subtitle.textContent = dateString.charAt(0).toUpperCase() + dateString.slice(1);
    }

    checkActiveClasses(now);
}

export function copyLink(url) {
    if (!url) return;
    navigator.clipboard.writeText(url).catch(() => {});
}

export function openEditModal(id) {
    const cls = state.classes.find((c) => c.id === id);
    if (!cls) return;

    currentEditId = id;
    modalTitle.textContent = "Editar Clase";
    inpName.value = cls.name;
    inpPlatform.value = cls.platform;
    inpUrl.value = cls.url;
    inpStart.value = cls.startTime;
    inpEnd.value = cls.endTime;

    dayCheckboxes.forEach((cb) => {
        cb.checked = cls.days.includes(parseInt(cb.value, 10));
    });

    modal.classList.add("active");
}

export function deleteClass(id) {
    customConfirm("¿Confirmas la eliminación?", () => {
        state.classes = state.classes.filter((c) => c.id !== id);
        saveClasses();
        renderClasses();
        updateClock();
    });
}

function setupClassModalControls() {
    document.getElementById("btn-add-class")?.addEventListener("click", () => {
        clearModal();
        modalTitle.textContent = "Nueva Clase";
        modal.classList.add("active");
    });

    document.getElementById("btn-cancel-class")?.addEventListener("click", () => {
        modal.classList.remove("active");
    });

    document.getElementById("btn-save-class")?.addEventListener("click", () => {
        const name = inpName.value.trim();
        const platform = inpPlatform.value.trim();
        let url = inpUrl.value.trim();
        if (url.includes("meet.google.com")) {
            try {
                const u = new URL(url);
                u.searchParams.delete("dsEnd");
                u.searchParams.delete("pli");
                u.searchParams.delete("authuser");
                url = u.search ? u.toString() : u.origin + u.pathname;
            } catch (e) {}
        }
        const start = inpStart.value;
        const end = inpEnd.value;

        const days = Array.from(dayCheckboxes)
            .filter((cb) => cb.checked)
            .map((cb) => parseInt(cb.value, 10));

        if (!name || !start || !end || days.length === 0) {
            customAlert("Error: Se requiere Nombre, Horas de Inicio/Fin y mínimo un día.");
            return;
        }

        if (currentEditId !== null) {
            const cls = state.classes.find((c) => c.id === currentEditId);
            if (cls) {
                cls.name = name;
                cls.platform = platform;
                cls.url = url;
                cls.startTime = start;
                cls.endTime = end;
                cls.days = days;
            }
        } else {
            state.classes.push({
                id: Date.now(),
                name,
                platform,
                url,
                startTime: start,
                endTime: end,
                days
            });
        }

        saveClasses();
        renderClasses();
        updateClock();
        modal.classList.remove("active");
    });
}

function setupBackupControls() {
    const fileImport = document.getElementById("file-import");

    document.getElementById("btn-export-json")?.addEventListener("click", () => {
        const dataStr = JSON.stringify(state.classes, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "backup_devschedule.json";
        a.click();
        URL.revokeObjectURL(url);
    });

    document.getElementById("btn-import-json")?.addEventListener("click", () => {
        fileImport?.click();
    });

    fileImport?.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function onLoad(event) {
            try {
                const importedData = JSON.parse(event.target.result);
                if (Array.isArray(importedData)) {
                    state.classes = importedData;
                    saveClasses();
                    renderClasses();
                    updateClock();
                    customAlert("Copia de seguridad restaurada.");
                } else {
                    customAlert("Error: formato de datos inválido.");
                }
            } catch {
                customAlert("Error: no se pudo leer el archivo JSON.");
            }
            fileImport.value = "";
        };
        reader.readAsText(file);
    });
}

export function initClasses() {
    requestNotificationPermission();
    setupClassModalControls();
    setupBackupControls();
    setupExtraTimeModalControls();
    renderClasses();
    updateClock();
}

let currentExtraClassId = null;

export function openExtraTimeModal(classId) {
    const cls = state.classes.find(c => c.id === classId);
    if (!cls) return;
    currentExtraClassId = classId;

    const modal = document.getElementById("extra-time-modal");
    const desc = document.getElementById("extra-time-desc");
    const statusBox = document.getElementById("extra-time-status");
    const btnReset = document.getElementById("btn-reset-extra");
    const inpCustom = document.getElementById("inp-custom-extra");

    if (desc) {
        desc.innerHTML = `Agrega minutos adicionales a <strong>${cls.name}</strong>. La llamada de Google Meet no se cerrará automáticamente hasta que se agote este tiempo extra.`;
    }
    if (inpCustom) inpCustom.value = "";

    const extra = cls.extraMinutes || 0;
    if (statusBox) {
        if (extra > 0) {
            const [eh, em] = cls.endTime.split(":").map(Number);
            const totalMins = eh * 60 + em + extra;
            const endH = Math.floor(totalMins / 60) % 24;
            const endM = totalMins % 60;
            const endStr = `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;

            statusBox.innerHTML = `⏳ <strong>Tiempo extra acumulado actual:</strong> +${extra} min.<br>Nueva hora programada de salida del Meet: <strong style="color: var(--accent-green);">${endStr}</strong>`;
            statusBox.style.display = "block";
            if (btnReset) btnReset.style.display = "inline-block";
        } else {
            statusBox.style.display = "none";
            if (btnReset) btnReset.style.display = "none";
        }
    }

    if (modal) modal.classList.add("active");
}

function setupExtraTimeModalControls() {
    const modal = document.getElementById("extra-time-modal");
    const btnClose = document.getElementById("btn-close-extra-modal");
    const btnDone = document.getElementById("btn-done-extra");
    const btnReset = document.getElementById("btn-reset-extra");
    const btnAddCustom = document.getElementById("btn-add-custom-extra");
    const inpCustom = document.getElementById("inp-custom-extra");

    if (!modal) return;

    const closeModal = () => modal.classList.remove("active");
    if (btnClose) btnClose.addEventListener("click", closeModal);
    if (btnDone) btnDone.addEventListener("click", closeModal);

    const addExtraToClass = (minutesToAdd) => {
        if (currentExtraClassId === null) return;
        const cls = state.classes.find(c => c.id === currentExtraClassId);
        if (!cls) return;

        cls.extraMinutes = (cls.extraMinutes || 0) + minutesToAdd;
        saveClasses();
        renderClasses();
        updateClock();

        const [eh, em] = cls.endTime.split(":").map(Number);
        const newEndTimeVal = eh * 60 + em + cls.extraMinutes;

        window.postMessage({
            from: "devschedule-dashboard",
            data: {
                type: "ADD_EXTRA_TIME",
                classId: cls.id,
                extraMinutes: cls.extraMinutes,
                newEndTimeVal: newEndTimeVal
            }
        }, "*");

        openExtraTimeModal(cls.id);
        notify("⏳ Tiempo Extra Añadido", `+${minutesToAdd}m a ${cls.name}. El Meet cerrará a las ${Math.floor(newEndTimeVal/60)%24}:${String(newEndTimeVal%60).padStart(2, "0")}`);
    };

    document.querySelectorAll(".btn-extra-pill").forEach(pill => {
        pill.addEventListener("click", () => {
            const min = parseInt(pill.getAttribute("data-min"), 10);
            if (!isNaN(min) && min > 0) {
                addExtraToClass(min);
            }
        });
    });

    if (btnAddCustom && inpCustom) {
        btnAddCustom.addEventListener("click", () => {
            const min = parseInt(inpCustom.value, 10);
            if (!isNaN(min) && min > 0) {
                addExtraToClass(min);
                inpCustom.value = "";
            } else {
                customAlert("Por favor ingresa un número de minutos mayor a 0.");
            }
        });
    }

    if (btnReset) {
        btnReset.addEventListener("click", () => {
            if (currentExtraClassId === null) return;
            const cls = state.classes.find(c => c.id === currentExtraClassId);
            if (!cls) return;

            cls.extraMinutes = 0;
            saveClasses();
            renderClasses();
            updateClock();

            const [eh, em] = cls.endTime.split(":").map(Number);
            const newEndTimeVal = eh * 60 + em;

            window.postMessage({
                from: "devschedule-dashboard",
                data: {
                    type: "ADD_EXTRA_TIME",
                    classId: cls.id,
                    extraMinutes: 0,
                    newEndTimeVal: newEndTimeVal
                }
            }, "*");

            openExtraTimeModal(cls.id);
            notify("🔄 Tiempo Extra Reiniciado", `${cls.name} ha vuelto a su horario original.`);
        });
    }
}