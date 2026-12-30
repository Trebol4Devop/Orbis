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
let selectionMode = false;
const selectedClassIds = new Set();

function syncSelectionControls() {
    const bulkActions = document.getElementById("classes-bulk-actions");
    const bulkCount = document.getElementById("classes-bulk-count");
    const btnSelect = document.getElementById("btn-select-classes");
    const btnAddClass = document.getElementById("btn-add-class");
    const btnSelectAll = document.getElementById("btn-select-all-classes");
    const btnDeleteSelected = document.getElementById("btn-delete-selected-classes");

    const validIds = new Set(state.classes.map(c => c.id));
    for (const id of Array.from(selectedClassIds)) {
        if (!validIds.has(id)) selectedClassIds.delete(id);
    }

    if (state.classes.length === 0 && selectionMode) {
        selectionMode = false;
        selectedClassIds.clear();
    }

    if (btnSelect) {
        btnSelect.disabled = state.classes.length === 0;
        btnSelect.classList.toggle("active", selectionMode);
        btnSelect.setAttribute("aria-pressed", String(selectionMode));
        btnSelect.setAttribute("aria-label", selectionMode ? "Salir de selección múltiple" : "Seleccionar varias clases para eliminar");
        btnSelect.setAttribute("title", selectionMode ? "Salir de selección múltiple" : "Seleccionar varias clases para eliminar");
        btnSelect.innerHTML = selectionMode
            ? `<i class="ph-bold ph-check" aria-hidden="true"></i><span>Listo</span>`
            : `<i class="ph-bold ph-trash" aria-hidden="true"></i><span>Eliminar varias</span>`;
    }
    if (btnAddClass) {
        btnAddClass.disabled = selectionMode;
    }
    if (bulkActions) bulkActions.hidden = !selectionMode;

    if (grid) {
        grid.classList.toggle("is-selecting", selectionMode);
        grid.querySelectorAll(".card").forEach((card) => {
            const id = parseInt(card.dataset.id, 10);
            const isSelected = selectionMode && selectedClassIds.has(id);
            card.classList.toggle("is-selected", isSelected);
            const check = card.querySelector(".card-select-check");
            if (check) check.classList.toggle("checked", isSelected);
            if (selectionMode) {
                card.setAttribute("role", "checkbox");
                card.setAttribute("aria-checked", String(isSelected));
                card.setAttribute("tabindex", "0");
            } else {
                card.removeAttribute("role");
                card.removeAttribute("aria-checked");
                card.removeAttribute("tabindex");
            }
        });
    }

    const count = selectedClassIds.size;
    if (bulkCount) {
        bulkCount.textContent = count === 0
            ? "Elige clases"
            : (count === 1 ? "1 seleccionada" : `${count} seleccionadas`);
    }
    if (btnSelectAll) {
        const allSelected = state.classes.length > 0 && count === state.classes.length;
        btnSelectAll.innerHTML = allSelected
            ? `<i class="ph-bold ph-minus-square" aria-hidden="true"></i><span>Ninguna</span>`
            : `<i class="ph-bold ph-checks" aria-hidden="true"></i><span>Todas</span>`;
    }
    if (btnDeleteSelected) {
        btnDeleteSelected.disabled = count === 0;
        btnDeleteSelected.innerHTML = count > 0
            ? `<i class="ph-bold ph-trash" aria-hidden="true"></i><span>Eliminar (${count})</span>`
            : `<i class="ph-bold ph-trash" aria-hidden="true"></i><span>Eliminar</span>`;
    }
}

function setSelectionMode(enabled) {
    selectionMode = Boolean(enabled) && state.classes.length > 0;
    if (!selectionMode) {
        selectedClassIds.clear();
    }
    syncSelectionControls();
}

function toggleClassSelection(classId) {
    if (!selectionMode) return;
    if (selectedClassIds.has(classId)) {
        selectedClassIds.delete(classId);
    } else {
        selectedClassIds.add(classId);
    }
    syncSelectionControls();
}

const AUTO_SYNC_KEY = "orbis_auto_sync_portal";

function syncDeletedClassesWithExtension(deletedClasses, clearedAll = false) {
    try {
        if (clearedAll) {
            window.postMessage({ from: "devschedule-dashboard", data: { type: "CLEAR_SCRAPED_CLASSES" } }, "*");
            return;
        }
        if (!Array.isArray(deletedClasses) || deletedClasses.length === 0) return;
        const payload = deletedClasses.map(c => ({
            name: c.name || "",
            url: c.url || "",
            startTime: c.startTime || "",
            endTime: c.endTime || "",
            days: Array.isArray(c.days) ? c.days : []
        }));
        window.postMessage({ from: "devschedule-dashboard", data: { type: "REMOVE_SCRAPED_CLASSES", classes: payload } }, "*");
    } catch {}
}

function setupBulkSelectionControls() {
    const btnSelect = document.getElementById("btn-select-classes");
    const btnSelectAll = document.getElementById("btn-select-all-classes");
    const btnDeleteSelected = document.getElementById("btn-delete-selected-classes");
    const btnCancel = document.getElementById("btn-cancel-select-classes");

    btnSelect?.addEventListener("click", () => {
        setSelectionMode(!selectionMode);
    });

    btnCancel?.addEventListener("click", () => {
        setSelectionMode(false);
    });

    btnSelectAll?.addEventListener("click", () => {
        if (!selectionMode) return;
        const allSelected = state.classes.length > 0 && selectedClassIds.size === state.classes.length;
        selectedClassIds.clear();
        if (!allSelected) {
            state.classes.forEach(c => selectedClassIds.add(c.id));
        }
        syncSelectionControls();
    });

    btnDeleteSelected?.addEventListener("click", () => {
        const count = selectedClassIds.size;
        if (count === 0) return;
        const label = count === 1
            ? "¿Confirmas la eliminación de 1 clase seleccionada?"
            : `¿Confirmas la eliminación de ${count} clases seleccionadas?`;
        customConfirm(label, () => {
            const removed = state.classes.filter(c => selectedClassIds.has(c.id));
            state.classes = state.classes.filter(c => !selectedClassIds.has(c.id));
            setSelectionMode(false);
            saveClasses();
            syncDeletedClassesWithExtension(removed, state.classes.length === 0);
            renderClasses();
            updateClock();
        });
    });

    grid?.addEventListener("click", (e) => {
        if (!selectionMode) return;
        const card = e.target.closest(".card");
        if (!card) return;
        e.preventDefault();
        e.stopPropagation();
        const id = parseInt(card.dataset.id, 10);
        if (!Number.isNaN(id)) toggleClassSelection(id);
    }, true);

    grid?.addEventListener("keydown", (e) => {
        if (!selectionMode) return;
        if (e.key !== "Enter" && e.key !== " ") return;
        const card = e.target.closest(".card");
        if (!card) return;
        e.preventDefault();
        const id = parseInt(card.dataset.id, 10);
        if (!Number.isNaN(id)) toggleClassSelection(id);
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && selectionMode && !document.querySelector(".modal.active")) {
            setSelectionMode(false);
        }
    });
}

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
    const selected = new Set(Array.isArray(classDays) ? classDays.map(Number) : []);
    const isDaily = [0, 1, 2, 3, 4, 5, 6].every((d) => selected.has(d));
    if (isDaily) {
        return '<span class="daily-label">Diario</span>';
    }
    return [0, 1, 2, 3, 4, 5, 6]
        .map((d) => `<div class="day-dot ${selected.has(d) ? "active-day" : ""}">${dayNames[d]}</div>`)
        .join("");
}

// Inyecta la hora de finalización y credenciales de cuenta en la URL para que la extensión la lea
function getMeetUrlWithEnd(url, endTime, extraMinutes = 0) {
    try {
        if (!url || !url.includes("meet.google.com")) return url;
        const [eh, em] = endTime.split(":").map(Number);
        const endTimeVal = eh * 60 + em + extraMinutes; // Minutos totales desde medianoche
        const u = new URL(url);
        const existingPli = u.searchParams.get("pli");
        const existingAuthUser = u.searchParams.get("authuser");
        u.searchParams.delete("dsEnd");
        u.searchParams.delete("pli");
        u.searchParams.delete("authuser");
        u.searchParams.set("dsEnd", String(endTimeVal));
        u.searchParams.set("pli", existingPli || "1");
        u.searchParams.set("authuser", existingAuthUser !== null && existingAuthUser !== "" ? existingAuthUser : "5");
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
                timeDisplay += ` <span class="extra-time-tag">(+${extra}m, hasta ${endStr})</span>`;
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
                    <div class="card-header-info">
                        <div class="subject">${cls.name}</div>
                        <div class="time-badge">${timeDisplay}</div>
                        <div class="days-row">
                            ${renderDayDots(cls.days)}
                        </div>
                    </div>
                    <div class="platform-icon" aria-hidden="true">
                        ${
                            cls.id === 0
                                ? '<i class="ph ph-globe platform-icon-web"></i>'
                                : '<i class="ph ph-video-camera"></i>'
                        }
                    </div>
                    <span class="card-select-check" aria-hidden="true">
                        <i class="ph-bold ph-check"></i>
                    </span>
                </div>

                <div class="card-footer">
                    <small class="status-text"></small>
                    <div class="card-actions">
                        <a href="${finalUrl}" target="_blank" rel="noopener noreferrer" class="btn-launch">Abrir</a>
                        <div class="card-action-group">
                            ${cls.id !== 0 ? `
                            <button class="btn-action btn-extra-time" type="button" onclick="window.DevScheduleApp.openExtraTimeModal(${cls.id})" title="Añadir tiempo extra" aria-label="Añadir tiempo extra">
                                <i class="ph ph-plus-circle" aria-hidden="true"></i>
                            </button>` : ''}
                            <button class="btn-action" type="button" onclick="window.DevScheduleApp.copyLink('${finalUrl}')" title="Copiar enlace" aria-label="Copiar enlace">
                                <i class="ph ph-copy" aria-hidden="true"></i>
                            </button>
                            <button class="btn-action" type="button" onclick="window.DevScheduleApp.openEditModal(${cls.id})" title="Editar clase" aria-label="Editar clase">
                                <i class="ph ph-pencil-simple" aria-hidden="true"></i>
                            </button>
                            <button class="btn-action btn-delete" type="button" onclick="window.DevScheduleApp.deleteClass(${cls.id})" title="Eliminar clase" aria-label="Eliminar clase">
                                <i class="ph ph-trash" aria-hidden="true"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <div class="progress-container">
                    <div class="progress-bar"></div>
                </div>
            </div>
        `;
        })
        .join("");

    syncSelectionControls();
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
            customAlert(`El navegador bloqueó la apertura de ${className}. 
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
                    if (statusEl) {
                        statusEl.textContent = "";
                        statusEl.style.color = "";
                    }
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
                            statusEl.textContent = `Tiempo extra (+${extraMins}m)`;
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
                    statusEl.textContent = "";
                    statusEl.style.color = "";
                }
                if (state.autoJoinState[id]) {
                    classEndedTracker[endedKey] = true;
                    closeAutoJoinedMeet(id, className, "class-ended");
                }
            }
        } else {
            if (statusEl) {
                statusEl.textContent = "";
                statusEl.style.color = "";
            }
            if (state.autoJoinState[id]) {
                closeAutoJoinedMeet(id, className, "day-offline");
            }
        }
    });

    if (!activeClassFound) {
        document.title = "Orbis";
    }
}

export function updateClock() {
    const now = new Date();
    if (clock) {
        clock.textContent = now.toLocaleTimeString("es-GT", { hour12: false });
    }

    const menubarTime = document.getElementById("menubar-time");
    if (menubarTime) {
        const hh = String(now.getHours()).padStart(2, "0");
        const mm = String(now.getMinutes()).padStart(2, "0");
        menubarTime.innerHTML = `<span class="clock-hour">${hh}</span><span class="clock-minute">${mm}</span>`;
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
    modalTitle.textContent = "Editar clase";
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
        const removed = state.classes.filter((c) => c.id === id);
        state.classes = state.classes.filter((c) => c.id !== id);
        saveClasses();
        syncDeletedClassesWithExtension(removed, state.classes.length === 0);
        renderClasses();
        updateClock();
    });
}

function setupClassModalControls() {
    document.getElementById("btn-add-class")?.addEventListener("click", () => {
        clearModal();
        modalTitle.textContent = "Nueva clase";
        modal.classList.add("active");
    });

    const closeClassModal = () => modal.classList.remove("active");
    document.getElementById("btn-cancel-class")?.addEventListener("click", closeClassModal);
    document.getElementById("btn-close-class")?.addEventListener("click", closeClassModal);

    document.getElementById("btn-save-class")?.addEventListener("click", () => {
        const name = inpName.value.trim();
        const platform = inpPlatform.value.trim();
        let url = inpUrl.value.trim();
        if (url.includes("meet.google.com")) {
            try {
                const u = new URL(url);
                u.searchParams.delete("dsEnd");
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

function normalizeClassName(name) {
    return (name || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim();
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

function sameDaysArray(a, b) {
    const arrA = Array.isArray(a) ? [...a].map(Number).sort((x, y) => x - y) : [];
    const arrB = Array.isArray(b) ? [...b].map(Number).sort((x, y) => x - y) : [];
    return arrA.length === arrB.length && arrA.every((val, idx) => val === arrB[idx]);
}

function removeDuplicateClasses() {
    if (!Array.isArray(state.classes) || state.classes.length <= 1) return 0;

    const unique = [];
    let removed = 0;

    state.classes.forEach(cls => {
        if (cls.id === 0) {
            unique.push(cls);
            return;
        }
        const normName = normalizeClassName(cls.name);
        const normUrl = normalizeMeetingUrl(cls.url);

        const existing = unique.find(u => {
            if (u.id === 0) return false;
            const sameSched = u.startTime === cls.startTime && u.endTime === cls.endTime && sameDaysArray(u.days, cls.days);
            const sameName = normName && normalizeClassName(u.name) === normName;
            const sameUrl = normUrl && normalizeMeetingUrl(u.url) === normUrl;
            return (sameName && sameSched) || (sameUrl && sameSched);
        });

        if (existing) {
            if (!existing.url && cls.url) {
                existing.url = cls.url;
                existing.platform = cls.platform || existing.platform;
            }
            removed += 1;
        } else {
            unique.push(cls);
        }
    });

    if (removed > 0) {
        state.classes = unique;
        saveClasses();
    }
    return removed;
}

function mergeScrapedClasses(scrapedClasses) {
    if (!Array.isArray(scrapedClasses) || scrapedClasses.length === 0) return;

    let addedCount = 0;
    let updatedCount = 0;

    scrapedClasses.forEach((incoming, index) => {
        const cleanName = (incoming.name || "").trim();
        const cleanUrl = (incoming.url || "").trim();
        if (!cleanName || (!cleanUrl && !incoming.startTime)) return;

        const normIncoming = normalizeClassName(cleanName);
        const normIncomingUrl = normalizeMeetingUrl(cleanUrl);
        const days = Array.isArray(incoming.days) && incoming.days.length > 0 ? incoming.days.map(Number) : [1, 2, 3, 4, 5];
        const startTime = incoming.startTime || "07:00";
        const endTime = incoming.endTime || "08:00";
        const platform = incoming.platform || "Google Meet";
        const isDefaultPlaceholder = startTime === "07:00" && endTime === "08:00";

        const existing = state.classes.find(c => {
            if (c.id === 0) return false;
            const normExisting = normalizeClassName(c.name);
            const normExistingUrl = normalizeMeetingUrl(c.url);
            const sameSchedule = c.startTime === startTime && c.endTime === endTime && sameDaysArray(c.days, days);
            const sameName = normExisting === normIncoming;
            const sameUrl = Boolean(normIncomingUrl && normExistingUrl && normIncomingUrl === normExistingUrl);
            const existingPlaceholder = c.startTime === "07:00" && c.endTime === "08:00";

            return (sameName && sameSchedule)
                || (sameUrl && (sameSchedule || sameName || isDefaultPlaceholder || existingPlaceholder));
        });

        if (existing) {
            const changed = (cleanUrl && normalizeMeetingUrl(existing.url) !== normIncomingUrl)
                || existing.platform !== platform
                || existing.startTime !== startTime
                || existing.endTime !== endTime
                || !sameDaysArray(existing.days, days);

            if (changed) {
                if (cleanUrl) existing.url = cleanUrl;
                existing.platform = platform;
                existing.startTime = startTime;
                existing.endTime = endTime;
                existing.days = days;
                updatedCount += 1;
            }
        } else {
            state.classes.push({
                id: Date.now() + index,
                name: cleanName,
                platform,
                url: cleanUrl,
                days,
                startTime,
                endTime
            });
            addedCount += 1;
        }
    });

    const removedDupes = removeDuplicateClasses();
    if (addedCount > 0 || updatedCount > 0 || removedDupes > 0) {
        saveClasses();
        renderClasses();
        updateClock();
        if (addedCount > 0 || updatedCount > 0) {
            notify(
                "Clases sincronizadas",
                `${addedCount} nuevas y ${updatedCount} actualizadas desde Dashboard Académico.`
            );
        }
    }
}

export function initClasses() {
    requestNotificationPermission();
    setupClassModalControls();
    setupExtraTimeModalControls();
    setupBulkSelectionControls();

    const toggleSwitch = document.getElementById("toggle-auto-sync-portal") || document.getElementById("toggle-auto-sync-usac");
    const switchWrap = document.getElementById("wrap-auto-sync-portal") || document.getElementById("wrap-auto-sync-usac");
    const autoSyncKey = AUTO_SYNC_KEY;
    const lastSyncKey = "orbis_last_portal_sync";
    const sixHoursMs = 6 * 60 * 60 * 1000;
    let bridgeAckTimer = null;

    const triggerAutoScrape = () => {
        switchWrap?.classList.add("is-syncing");
        if (bridgeAckTimer) clearTimeout(bridgeAckTimer);
        bridgeAckTimer = setTimeout(() => {
            switchWrap?.classList.remove("is-syncing");
            customAlert("No hubo respuesta de la extensión. Recarga esta pestaña de Orbis (F5) después de recargar la extensión en chrome://extensions.");
        }, 2500);
        window.postMessage({ from: "devschedule-dashboard", data: { type: "TRIGGER_AUTO_SCRAPE_USAC" } }, "*");
    };

    if (toggleSwitch) {
        const isEnabled = localStorage.getItem(autoSyncKey) === "true";
        toggleSwitch.checked = isEnabled;

        toggleSwitch.addEventListener("change", () => {
            const enabled = toggleSwitch.checked;
            localStorage.setItem(autoSyncKey, String(enabled));
            if (enabled) {
                triggerAutoScrape();
            } else {
                if (bridgeAckTimer) clearTimeout(bridgeAckTimer);
                switchWrap?.classList.remove("is-syncing");
            }
        });

        if (isEnabled) {
            const lastSync = parseInt(localStorage.getItem(lastSyncKey) || "0", 10);
            if (!lastSync || Date.now() - lastSync > sixHoursMs) {
                setTimeout(triggerAutoScrape, 1500);
            }
        }
    }

    window.addEventListener("message", (event) => {
        if (event.data?.from === "devschedule-ext" && event.data?.data?.type === "NEW_SCRAPED_CLASSES") {
            if (localStorage.getItem(autoSyncKey) === "true") {
                mergeScrapedClasses(event.data.data.classes);
            }
        }
        if (event.data?.from === "devschedule-ext" && event.data?.data?.type === "USAC_SYNC_STATUS") {
            const payload = event.data.data;
            const syncing = Boolean(payload.syncing);
            if (bridgeAckTimer) {
                clearTimeout(bridgeAckTimer);
                bridgeAckTimer = null;
            }
            switchWrap?.classList.toggle("is-syncing", syncing);
            if (!syncing) {
                localStorage.setItem(lastSyncKey, String(Date.now()));
                console.log("[Orbis Sync Debug]", payload);
                if ((payload.count || 0) === 0 && Array.isArray(payload.debug) && payload.debug.length > 0) {
                    const needsLogin = payload.debug.some(d => (d.url || "").includes("/auth/") || (d.url || "").includes("login"));
                    if (needsLogin) {
                        customAlert("No se detectó sesión activa en tu portal académico. Inicia sesión o activa el autologin en la extensión.");
                    } else {
                        const summary = payload.debug.map(d =>
                            `[${d.source}] ${d.url} | selects:${d.selects ? d.selects.length : 0} | tablas:${d.tables || 0} | rows:${d.rows || 0} | meet:${d.meetLinks || 0} | texto: ${(d.bodySnippet || "").slice(0, 120)}`
                        ).join("\n\n");
                        customAlert(`Sincronización terminó con 0 clases:\n\n${summary}`);
                    }
                }
            }
        }
    });

    removeDuplicateClasses();
    renderClasses();
    updateClock();

    if (localStorage.getItem(autoSyncKey) === "true") {
        setTimeout(() => {
            window.postMessage({ from: "devschedule-dashboard", data: { type: "GET_SCRAPED_CLASSES" } }, "*");
        }, 700);
    }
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
        desc.textContent = cls.name;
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

            statusBox.innerHTML = `<strong>+${extra} min</strong> · Salida ${endStr}`;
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
        notify("Tiempo extra añadido", `+${minutesToAdd}m a ${cls.name}. El Meet cerrará a las ${Math.floor(newEndTimeVal/60)%24}:${String(newEndTimeVal%60).padStart(2, "0")}`);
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
            notify("Tiempo extra reiniciado", `${cls.name} ha vuelto a su horario original.`);
        });
    }
}