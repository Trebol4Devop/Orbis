import { state, saveTasks } from "../core/state.js";
import { customAlert, customConfirm, customPrompt } from "../core/alerts.js";
import { grantCompanionReward } from "../core/companion-stage.js";
import { notify, playNotificationSound } from "../core/notifications.js";

const todoInput = document.getElementById("new-todo");
const addTodoBtn = document.getElementById("add-todo-btn");
const todoList = document.getElementById("todo-list");
const uploadScreenshotBtn = document.getElementById("btn-upload-screenshot");
const screenshotInput = document.getElementById("screenshot-input");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterPriority = document.getElementById("filter-priority");
const filterSubject = document.getElementById("filter-subject");

function normalizeTaskString(str) {
    if (!str) return "";
    return str.toString()
        .toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // eliminar tildes y diacríticos
        .replace(/[^a-z0-9]/g, "") // dejar solo letras y números
        .trim();
}

function normalizeDateOnly(dateStr) {
    if (!dateStr) return "";
    const match = String(dateStr).match(/(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : String(dateStr).trim();
}

function isDateExpired(dateStr) {
    const normDate = normalizeDateOnly(dateStr);
    if (!normDate) return false;
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return normDate < today;
}

function getCanonicalTaskKey(name, description = "") {
    const rawTitle = (name || "").replace(/\s*\[.*?\]\s*/g, "").trim();
    const parsed = parseTaskText(rawTitle);
    const candidate = parsed.name || rawTitle;
    return normalizeTaskString(candidate);
}

export function removeDuplicateTasks() {
    if (!state.tasks || !Array.isArray(state.tasks)) return 0;

    const seen = new Map();
    const seenIds = new Map();
    const uniqueTasks = [];
    let removedCount = 0;

    state.tasks.forEach(task => {
        const rawTitle = task.name || task.originalText || "";
        const normName = getCanonicalTaskKey(rawTitle, task.description);
        const normDate = normalizeDateOnly(task.date);
        if (normDate && task.date !== normDate) {
            task.date = normDate;
        }

        if (!normName && !task.assignId) {
            uniqueTasks.push(task);
            return;
        }

        const key = `${normName}_${normDate}`;
        const existing = (task.assignId && seenIds.get(task.assignId)) || seen.get(key);

        if (existing) {
            if ((!existing.subject || existing.subject === "UEDi" || existing.subject === "General") && task.subject && task.subject !== "UEDi" && task.subject !== "General") {
                existing.subject = task.subject;
            }
            if (!existing.description && task.description) {
                existing.description = task.description;
            }
            if (!existing.date && normDate) {
                existing.date = normDate;
            }
            if (!existing.assignId && task.assignId) {
                existing.assignId = task.assignId;
            }
            if (!existing.url && task.url) {
                existing.url = task.url;
            }
            if (task.completed && !existing.completed) {
                existing.completed = true;
            }
            removedCount++;
        } else {
            seen.set(key, task);
            if (task.assignId) seenIds.set(task.assignId, task);
            uniqueTasks.push(task);
        }
    });

    if (removedCount > 0) {
        state.tasks = uniqueTasks;
        saveTasks();
        console.log(`[Tasks] Se eliminaron automáticamente ${removedCount} tareas duplicadas.`);
    }
    return removedCount;
}

function parseTaskText(text) {
    const result = {
        name: text,
        date: null,
        description: ""
    };

    const dateMatch = text.match(/\[(\d{4}-\d{2}-\d{2})(?:T[^\]\s]*)?\]/);
    if (dateMatch) {
        result.date = dateMatch[1];
        result.name = text.replace(/\s*\[.*?\]\s*/g, "").trim();
    }

    const descMatch = result.name.match(/^(.*?)\s*-\s*(.+)$/);
    if (descMatch) {
        result.name = descMatch[1].trim();
        result.description = descMatch[2].trim();
    }

    return result;
}

function formatDisplayDate(dateStr) {
    try {
        const [year, month, day] = dateStr.split("-");
        const date = new Date(year, parseInt(month, 10) - 1, day);
        return date.toLocaleDateString("es-GT", { month: "short", day: "numeric" });
    } catch {
        return dateStr;
    }
}

function updateCountdown(element, dateStr) {
    try {
        const [year, month, day] = dateStr.split("-");
        const now = new Date();
        const targetDateOnly = new Date(year, parseInt(month, 10) - 1, day, 0, 0, 0, 0);
        const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

        if (nowDateOnly > targetDateOnly) {
            element.innerHTML = '<i class="ph-bold ph-warning-circle"></i> Vencida';
            element.style.color = "var(--accent-red)";
            return;
        }

        const endOfDay = new Date(year, parseInt(month, 10) - 1, day, 23, 59, 59, 999);
        const diff = endOfDay - now;

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

        element.innerHTML = `<i class="ph-bold ph-clock"></i> ${days}d ${hours}h`;

        if (days === 0) {
            element.style.color = "var(--accent-red)";
        } else if (days <= 2) {
            element.style.color = "var(--accent-orange)";
        } else {
            element.style.color = "var(--text-secondary)";
        }
    } catch {
        element.innerHTML = "";
    }
}

function updateAllCountdowns() {
    document.querySelectorAll(".countdown-timer").forEach((el) => {
        const dateStr = el.getAttribute("data-date");
        if (dateStr) updateCountdown(el, dateStr);
    });
}

function renderAllTasksSorted() {
    todoList.innerHTML = "";
    
    removeDuplicateTasks();

    const sortedTasks = [...state.tasks].sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (!a.date && !b.date) return 0;
        if (!a.date) return 1;
        if (!b.date) return -1;
        return new Date(a.date) - new Date(b.date);
    });

    sortedTasks.forEach(task => addTodoFromData(task));
    enableTaskDragDrop();
    updateAllCountdowns();
}

function addTodoFromData(taskData) {
    const li = document.createElement("li");
    li.setAttribute("data-task-id", taskData.id);
    li.setAttribute("data-priority", taskData.priority || "normal");

    if (taskData.completed) {
        li.classList.add("completed");
    }

    const checkboxWrapper = document.createElement("label");
    checkboxWrapper.className = "custom-checkbox-wrapper";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = taskData.completed;
    checkbox.setAttribute("aria-label", `Marcar ${taskData.name} como completada`);
    
    const checkmark = document.createElement("span");
    checkmark.className = "checkmark";

    checkbox.addEventListener("change", (e) => {
        li.classList.toggle("completed", e.target.checked);
        const task = state.tasks.find((t) => t.id === taskData.id);
        if (task) {
            const wasCompleted = Boolean(task.completed);
            task.completed = e.target.checked;
            if (!wasCompleted && task.completed && !task.rewarded) {
                task.rewarded = true;
                grantCompanionReward({
                    xp: 10,
                    treats: 0,
                    reason: "correct",
                    targetEl: li
                });
            }
            saveTasks();
            renderAllTasksSorted();
        }
    });

    checkboxWrapper.appendChild(checkbox);
    checkboxWrapper.appendChild(checkmark);
    li.appendChild(checkboxWrapper);

    const mainContainer = document.createElement("div");
    mainContainer.className = "task-container";

    const headerDiv = document.createElement("div");
    headerDiv.className = "task-header";

    const span = document.createElement("span");
    span.className = "task-title";
    span.textContent = taskData.name;
    headerDiv.appendChild(span);

    if (taskData.priority && taskData.priority !== "normal") {
        const priorityBadge = document.createElement("span");
        priorityBadge.className = `priority-badge priority-${taskData.priority}`;
        priorityBadge.textContent = taskData.priority.charAt(0).toUpperCase() + taskData.priority.slice(1);
        headerDiv.appendChild(priorityBadge);
    }

    mainContainer.appendChild(headerDiv);

    const contentDiv = document.createElement("div");
    contentDiv.className = "task-content";

    if (taskData.description) {
        const descText = document.createElement("p");
        descText.className = "task-text";
        descText.textContent = taskData.description;
        contentDiv.appendChild(descText);
    }

    if (taskData.subject || taskData.date) {
        const metaRow = document.createElement("div");
        metaRow.className = "task-meta-row";

        if (taskData.subject) {
            const subjectBadge = document.createElement("span");
            subjectBadge.className = "subject-badge";
            subjectBadge.innerHTML = `<i class="ph-bold ph-book-open" aria-hidden="true"></i> `;
            subjectBadge.appendChild(document.createTextNode(taskData.subject));
            metaRow.appendChild(subjectBadge);
        }

        if (taskData.date) {
            const dateSpan = document.createElement("span");
            dateSpan.className = "task-date";
            dateSpan.innerHTML = `<i class="ph-bold ph-calendar-blank" aria-hidden="true"></i> `;
            dateSpan.appendChild(document.createTextNode(formatDisplayDate(taskData.date)));
            metaRow.appendChild(dateSpan);

            const countdown = document.createElement("span");
            countdown.className = "countdown-timer";
            countdown.setAttribute("data-date", taskData.date);
            updateCountdown(countdown, taskData.date);
            metaRow.appendChild(countdown);
        }

        contentDiv.appendChild(metaRow);
    }

    if (contentDiv.hasChildNodes()) {
        mainContainer.appendChild(contentDiv);
    }

    li.appendChild(mainContainer);

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "task-actions";

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.innerHTML = '<i class="ph-bold ph-trash" aria-hidden="true"></i>';
    delBtn.className = "delete-todo";
    delBtn.title = "Eliminar tarea";
    delBtn.setAttribute("aria-label", `Eliminar ${taskData.name}`);
    delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        li.style.transform = "scale(0.95)";
        li.style.opacity = "0";
        setTimeout(() => {
            state.tasks = state.tasks.filter((t) => t.id !== taskData.id);
            saveTasks();
            renderAllTasksSorted();
            updateSubjectFilter();
            renderCalendar();
            applyFilters();
        }, 200);
    });

    actionsDiv.appendChild(delBtn);
    li.appendChild(actionsDiv);

    todoList.appendChild(li);
}

function addTodo(text, subject = "", priority = "normal", skipDuplicateCheck = false) {
    let taskText = text;
    if (!taskText) {
        taskText = todoInput.value.trim();
    }
    if (!taskText) return;

    const taskInfo = parseTaskText(taskText);
    const normNewName = normalizeTaskString(taskInfo.name);

    if (!skipDuplicateCheck && normNewName) {
        const existingTask = state.tasks.find(t => {
            const cleanExisting = (t.name || t.originalText || "").replace(/\s*\[.*?\]\s*/g, "").trim();
            const normExisting = normalizeTaskString(cleanExisting);
            const sameTitle = normExisting === normNewName;
            const sameDate = (!t.date || !taskInfo.date || t.date === taskInfo.date);
            return sameTitle && sameDate;
        });

        if (existingTask) {
            let updated = false;
            if ((!existingTask.subject || existingTask.subject === "UEDi" || existingTask.subject === "General") && subject && subject !== "UEDi" && subject !== "General") {
                existingTask.subject = subject;
                updated = true;
            }
            if (!existingTask.date && taskInfo.date) {
                existingTask.date = taskInfo.date;
                updated = true;
            }
            if (!existingTask.description && taskInfo.description) {
                existingTask.description = taskInfo.description;
                updated = true;
            }
            if (updated) {
                saveTasks();
            }
            renderAllTasksSorted();
            todoInput.value = "";
            return existingTask;
        }
    }

    const newTask = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        name: taskInfo.name,
        description: taskInfo.description,
        date: taskInfo.date,
        subject,
        priority,
        completed: false,
        originalText: taskText,
        notificationsSent: []
    };

    state.tasks.push(newTask);
    saveTasks();

    renderAllTasksSorted();
    todoInput.value = "";
    updateSubjectFilter();
    renderCalendar();
    applyFilters();
}

function updateSubjectFilter() {
    const subjects = [...new Set(state.tasks.map((t) => t.subject).filter((s) => s))];
    filterSubject.innerHTML = '<option value="">Materia</option>';
    subjects.forEach((subject) => {
        const option = document.createElement("option");
        option.value = subject;
        option.textContent = subject;
        filterSubject.appendChild(option);
    });
}

function applyFilters() {
    const searchTerm = searchInput.value.toLowerCase();
    const statusFilter = filterStatus.value;
    const priorityFilter = filterPriority.value;
    const subjectFilter = filterSubject.value;

    const allTasks = document.querySelectorAll("#todo-list li");

    allTasks.forEach((taskEl) => {
        const taskId = parseInt(taskEl.getAttribute("data-task-id"), 10);
        const task = state.tasks.find((t) => t.id === taskId);
        if (!task) return;

        let matches = true;

        if (
            searchTerm
            && !task.name.toLowerCase().includes(searchTerm)
            && !task.description.toLowerCase().includes(searchTerm)
        ) {
            matches = false;
        }

        if (statusFilter === "pending" && task.completed) matches = false;
        if (statusFilter === "completed" && !task.completed) matches = false;
        if (statusFilter === "today" || statusFilter === "overdue") {
            const d = new Date();
            const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            const normDate = normalizeDateOnly(task.date);
            if (statusFilter === "today" && (task.completed || normDate !== today)) matches = false;
            if (statusFilter === "overdue" && (task.completed || !normDate || normDate >= today)) matches = false;
        }
        if (priorityFilter && task.priority !== priorityFilter) matches = false;
        if (subjectFilter && task.subject !== subjectFilter) matches = false;

        taskEl.style.display = matches ? "grid" : "none";
    });
}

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
                btnElement.innerHTML = `<i class="ph-bold ph-spinner ph-spin"></i> Reintentando en ${Math.ceil(waitTime/1000)}s...`;
            }
            
            await new Promise(res => setTimeout(res, waitTime));
        } else {
            throw new Error(errorMessage);
        }
    }
    throw new Error("Se agotaron los reintentos automáticos.");
}

async function handleScreenshotSelected(e) {
    const file = e.target.files[0];
    if (!file) return;

    let apiKey = (localStorage.getItem("devschedule_api_key") || "").replace(/['"]/g, '').trim();
    
    if (!apiKey) {
        customAlert("Por favor, configura tu API Key de OpenRouter en el menú superior (API).");
        screenshotInput.value = "";
        return;
    }

    uploadScreenshotBtn.disabled = true;
    const originalText = uploadScreenshotBtn.innerHTML;
    uploadScreenshotBtn.innerHTML = '<i class="ph-bold ph-spinner ph-spin"></i> Analizando...';

    try {
        const base64Image = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = error => reject(error);
        });

        const prompt = `Analiza la imagen adjunta y extrae todas las tareas, asignaciones, exámenes o recordatorios que encuentres. 
Devuelve ÚNICAMENTE un array JSON válido sin formato markdown ni comillas invertidas, con esta estructura exacta por cada tarea:
[
  {
    "text": "Título de la tarea",
    "subject": "Materia",
    "priority": "alta",
    "deadline": "YYYY-MM-DD",
    "desc": "Descripción extra"
  }
]
Si la prioridad no es clara, asigna "normal". Si no hay fecha límite clara, asigna una cadena vacía "". Si no se especifica materia, asigna "General".`;

        const data = await fetchWithRetry(
            "https://openrouter.ai/api/v1/chat/completions",
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                    "HTTP-Referer": window.location.href || "http://localhost:5500",
                    "X-Title": "Orbis"
                },
                body: JSON.stringify({
                    model: "openrouter/free",
                    messages: [
                        {
                            role: "user",
                            content: [
                                { type: "text", text: prompt },
                                { type: "image_url", image_url: { url: `data:${file.type};base64,${base64Image}` } }
                            ]
                        }
                    ]
                })
            },
            15,
            uploadScreenshotBtn
        );
        
        if (data.error) throw new Error(data.error.message);

        let textResponse = data.choices[0].message.content;
        textResponse = textResponse.replace(/```json/gi, "").replace(/```/g, "").trim();
        
        const extractedTasks = JSON.parse(textResponse);

        if (Array.isArray(extractedTasks) && extractedTasks.length > 0) {
            extractedTasks.forEach(task => {
                let taskString = task.text || "Tarea extraída";
                if (task.deadline) taskString += ` [${task.deadline}]`;
                if (task.desc) taskString += ` - ${task.desc}`;
                
                const priority = ["alta", "media", "normal"].includes(task.priority) ? task.priority : "normal";
                const subject = task.subject || "General";
                
                addTodo(taskString, subject, priority);
            });
        } else {
            customAlert("No se detectaron tareas claras.");
        }
    } catch (error) {
        customAlert("Error procesando imagen: " + error.message);
    } finally {
        uploadScreenshotBtn.disabled = false;
        uploadScreenshotBtn.innerHTML = originalText;
        screenshotInput.value = "";
    }
}

function checkTaskNotifications() {
    const now = new Date();

    state.tasks.forEach((task) => {
        if (task.completed || !task.date) return;

        const [year, month, day] = task.date.split("-");
        const taskDate = new Date(year, parseInt(month, 10) - 1, day);
        const diffMs = taskDate - now;
        const diffHours = diffMs / (1000 * 60 * 60);

        [24, 6, 1].forEach((threshold) => {
            if (!task.notificationsSent) task.notificationsSent = [];
            if (diffHours <= threshold && diffHours > threshold - 0.1 && !task.notificationsSent.includes(threshold)) {
                notify("Orbis - Tarea próxima", `Tarea próxima a vencer en ${threshold}h: ${task.name}`);
                task.notificationsSent.push(threshold);
                saveTasks();
            }
        });
    });
}

function renderCalendar() {
    const year = state.currentCalendarDate.getFullYear();
    const month = state.currentCalendarDate.getMonth();

    const monthNames = [
        "Enero",
        "Febrero",
        "Marzo",
        "Abril",
        "Mayo",
        "Junio",
        "Julio",
        "Agosto",
        "Septiembre",
        "Octubre",
        "Noviembre",
        "Diciembre"
    ];

    const monthYearEl = document.getElementById("calendar-month-year");
    if (monthYearEl) {
        monthYearEl.textContent = `${monthNames[month]} ${year}`;
    }

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const tasksByDate = {};
    state.tasks.forEach((task) => {
        if (!task.date) return;
        if (!tasksByDate[task.date]) tasksByDate[task.date] = [];
        tasksByDate[task.date].push(task);
    });

    const calendarGrid = document.getElementById("calendar-grid");
    if (!calendarGrid) return;

    calendarGrid.innerHTML = "";

    for (let i = firstDay - 1; i >= 0; i -= 1) {
        const dayEl = document.createElement("div");
        dayEl.className = "calendar-day other-month";
        dayEl.innerHTML = `<div class="calendar-day-number">${daysInPrevMonth - i}</div>`;
        calendarGrid.appendChild(dayEl);
    }

    const today = new Date();

    for (let day = 1; day <= daysInMonth; day += 1) {
        const dayEl = document.createElement("div");
        const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

        dayEl.className = "calendar-day";
        if (today.getFullYear() === year && today.getMonth() === month && today.getDate() === day) {
            dayEl.classList.add("today");
        }

        dayEl.draggable = false;
        dayEl.dataset.date = dateStr;

        dayEl.addEventListener("dragover", (e) => {
            e.preventDefault();
            dayEl.classList.add("drag-over");
        });
        dayEl.addEventListener("dragleave", () => {
            dayEl.classList.remove("drag-over");
        });
        dayEl.addEventListener("drop", (e) => {
            e.preventDefault();
            dayEl.classList.remove("drag-over");
            const taskId = parseInt(e.dataTransfer.getData("taskId"), 10);
            const task = state.tasks.find((t) => t.id === taskId);
            if (!task) return;

            task.date = dateStr;
            saveTasks();
            updateAllCountdowns();
            applyFilters();
            renderCalendar();
            renderAllTasksSorted();
        });

        let html = `<div class="calendar-day-number">${day}</div>`;
        if (tasksByDate[dateStr]) {
            html += '<div class="calendar-day-tasks">';
            tasksByDate[dateStr].forEach((task) => {
                html += `<div class="calendar-task-mini priority-${task.priority || "normal"}" draggable="true" data-task-id="${task.id}" title="${task.name}">${task.name.substring(0, 15)}</div>`;
            });
            html += "</div>";
        }

        dayEl.innerHTML = html;

        dayEl.querySelectorAll(".calendar-task-mini").forEach((taskEl) => {
            taskEl.addEventListener("dragstart", (e) => {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("taskId", taskEl.getAttribute("data-task-id"));
            });
        });

        calendarGrid.appendChild(dayEl);
    }

    const totalCells = calendarGrid.children.length;
    const remainingCells = 42 - totalCells;
    for (let day = 1; day <= remainingCells; day += 1) {
        const dayEl = document.createElement("div");
        dayEl.className = "calendar-day other-month";
        dayEl.innerHTML = `<div class="calendar-day-number">${day}</div>`;
        calendarGrid.appendChild(dayEl);
    }
}

function escapeTaskHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function openFocusMode(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;

    const modal = document.getElementById("focus-mode-modal");
    const content = document.getElementById("focus-task-content");
    if (!modal || !content) return;

    const safeName = escapeTaskHtml(task.name);
    const safeDesc = escapeTaskHtml(task.description);
    const safeSubject = escapeTaskHtml(task.subject);
    const priorityVal = task.priority || "normal";
    const priorityLabel = priorityVal.charAt(0).toUpperCase() + priorityVal.slice(1);

    const html = `
        <div class="focus-task-main">
            <div class="focus-task-title">${safeName}</div>
            ${safeDesc ? `<div class="focus-task-desc">${safeDesc}</div>` : ""}
            <div class="focus-task-meta">
                ${safeSubject ? `<div class="focus-meta-item"><div class="focus-meta-label"><i class="ph-bold ph-book-open" aria-hidden="true"></i> Materia</div><div class="focus-meta-value">${safeSubject}</div></div>` : ""}
                <div class="focus-meta-item"><div class="focus-meta-label"><i class="ph-bold ph-warning" aria-hidden="true"></i> Prioridad</div><div class="focus-meta-value priority-${priorityVal}">${priorityLabel}</div></div>
                ${task.date ? `<div class="focus-meta-item"><div class="focus-meta-label"><i class="ph-bold ph-calendar" aria-hidden="true"></i> Fecha</div><div class="focus-meta-value">${escapeTaskHtml(formatDisplayDate(task.date))}</div></div>` : ""}
                <div class="focus-meta-item"><div class="focus-meta-label"><i class="ph-bold ph-info" aria-hidden="true"></i> Estado</div><div class="focus-meta-value">${task.completed ? "Completada" : "Pendiente"}</div></div>
            </div>
        </div>
        <div class="focus-task-actions">
            <button class="focus-action-btn" id="focus-toggle-complete" type="button"><i class="ph-bold ph-check-circle" aria-hidden="true"></i> ${task.completed ? "Pendiente" : "Completada"}</button>
            <button class="focus-action-btn" id="focus-change-title" type="button"><i class="ph-bold ph-pencil-simple" aria-hidden="true"></i> Título</button>
            <button class="focus-action-btn" id="focus-change-subject" type="button"><i class="ph-bold ph-book-open" aria-hidden="true"></i> Materia</button>
            <button class="focus-action-btn" id="focus-change-desc" type="button"><i class="ph-bold ph-text-align-left" aria-hidden="true"></i> Descripción</button>
            <button class="focus-action-btn" id="focus-change-date" type="button"><i class="ph-bold ph-calendar-plus" aria-hidden="true"></i> Fecha</button>
            <button class="focus-action-btn" id="focus-change-priority" type="button"><i class="ph-bold ph-lightning" aria-hidden="true"></i> Prioridad</button>
            <button class="focus-action-btn danger" id="focus-delete-task" type="button"><i class="ph-bold ph-trash" aria-hidden="true"></i> Eliminar</button>
        </div>
    `;

    content.innerHTML = html;
    modal.classList.add("active");

    const refreshTaskViews = () => {
        saveTasks();
        openFocusMode(taskId);
        renderAllTasksSorted();
        updateSubjectFilter();
        applyFilters();
        renderCalendar();
    };

    document.getElementById("focus-toggle-complete")?.addEventListener("click", (e) => {
        const wasCompleted = Boolean(task.completed);
        task.completed = !task.completed;
        if (!wasCompleted && task.completed && !task.rewarded) {
            task.rewarded = true;
            grantCompanionReward({
                xp: 10,
                treats: 0,
                reason: "correct",
                targetEl: e.currentTarget
            });
        }
        refreshTaskViews();
    });

    document.getElementById("focus-change-title")?.addEventListener("click", () => {
        customPrompt("Escribe el nuevo título:", task.name || "", { title: "Editar título" }, (newTitle) => {
            const trimmed = (newTitle || "").trim();
            if (trimmed) {
                task.name = trimmed;
                refreshTaskViews();
            }
        });
    });

    document.getElementById("focus-change-subject")?.addEventListener("click", () => {
        const classNames = [...new Set(
            (state.classes || [])
                .filter((cls) => cls.id !== 0 && cls.name && cls.name.trim())
                .map((cls) => cls.name.trim())
        )];

        if (task.subject && task.subject.trim() && !classNames.includes(task.subject.trim())) {
            classNames.unshift(task.subject.trim());
        }

        const choices = [
            { value: "", label: "Sin materia" },
            ...classNames.map((name) => ({ value: name, label: name }))
        ];

        customPrompt(
            "Selecciona la materia:",
            task.subject || "",
            {
                title: "Cambiar materia",
                type: "select",
                choices
            },
            (newSubject) => {
                if (typeof newSubject === "string") {
                    task.subject = newSubject.trim();
                    refreshTaskViews();
                }
            }
        );
    });

    document.getElementById("focus-change-desc")?.addEventListener("click", () => {
        customPrompt("Escribe la descripción:", task.description || "", { title: "Editar descripción" }, (newDesc) => {
            if (typeof newDesc === "string") {
                task.description = newDesc.trim();
                refreshTaskViews();
            }
        });
    });

    document.getElementById("focus-change-date")?.addEventListener("click", () => {
        customPrompt("Selecciona la nueva fecha:", task.date || "", { title: "Cambiar fecha", type: "date" }, (newDate) => {
            if (newDate && /^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
                task.date = newDate;
                refreshTaskViews();
            }
        });
    });

    document.getElementById("focus-change-priority")?.addEventListener("click", () => {
        customPrompt(
            "Selecciona la nueva prioridad:",
            task.priority || "normal",
            {
                title: "Cambiar prioridad",
                type: "select",
                choices: [
                    { value: "normal", label: "Normal" },
                    { value: "media", label: "Media" },
                    { value: "alta", label: "Alta" }
                ]
            },
            (newPriority) => {
                if (newPriority && ["normal", "media", "alta"].includes(newPriority)) {
                    task.priority = newPriority;
                    refreshTaskViews();
                }
            }
        );
    });

    document.getElementById("focus-delete-task")?.addEventListener("click", () => {
        customConfirm("¿Eliminar esta tarea?", () => {
            state.tasks = state.tasks.filter((t) => t.id !== taskId);
            saveTasks();
            modal.classList.remove("active");
            renderAllTasksSorted();
            updateSubjectFilter();
            applyFilters();
            renderCalendar();
        });
    });
}

function enableTaskDragDrop() {
    document.querySelectorAll("#todo-list li").forEach((item) => {
        const taskId = item.getAttribute("data-task-id");
        item.draggable = true;

        item.addEventListener("click", (e) => {
            if (e.target.closest(".custom-checkbox-wrapper") || e.target.closest(".task-actions") || e.target.closest("button") || e.target.closest("input")) {
                return;
            }
            openFocusMode(parseInt(taskId, 10));
        });

        item.addEventListener("dragstart", (e) => {
            if (e.target.tagName.toLowerCase() === 'input') {
                e.preventDefault();
                return;
            }
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("taskId", taskId);
            item.classList.add("dragging");
        });

        item.addEventListener("dragend", () => {
            item.classList.remove("dragging");
        });
    });
}

function setupStatsButton() {
    const btnStats = document.getElementById("btn-stats");
    const modalAnalytics = document.getElementById("analytics-modal");
    const btnCloseAnalytics = document.getElementById("btn-close-analytics");

    btnStats?.addEventListener("click", () => {
        const totalTasks = state.tasks.length;
        const completedTasks = state.tasks.filter((task) => task.completed).length;
        const pendingTasks = totalTasks - completedTasks;
        const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        document.getElementById("stat-total").textContent = totalTasks;
        document.getElementById("stat-completed").textContent = completedTasks;
        document.getElementById("stat-pending").textContent = pendingTasks;
        document.getElementById("stat-rate").textContent = `${completionRate}%`;

        const highPriority = state.tasks.filter((t) => t.priority === "alta").length;
        const mediumPriority = state.tasks.filter((t) => t.priority === "media").length;
        const normalPriority = state.tasks.filter((t) => !t.priority || t.priority === "normal").length;

        document.getElementById("count-alta").textContent = highPriority;
        document.getElementById("count-media").textContent = mediumPriority;
        document.getElementById("count-normal").textContent = normalPriority;

        document.getElementById("bar-alta").style.width = totalTasks > 0 ? `${(highPriority / totalTasks) * 100}%` : '0%';
        document.getElementById("bar-media").style.width = totalTasks > 0 ? `${(mediumPriority / totalTasks) * 100}%` : '0%';
        document.getElementById("bar-normal").style.width = totalTasks > 0 ? `${(normalPriority / totalTasks) * 100}%` : '0%';

        const tasksByDay = {};
        state.tasks.forEach((task) => {
            if (!task.date) return;
            tasksByDay[task.date] = (tasksByDay[task.date] || 0) + 1;
        });

        const overloadedDays = Object.entries(tasksByDay)
            .filter(([, count]) => count > 3)
            .sort((a, b) => new Date(a[0]) - new Date(b[0]));

        const listEl = document.getElementById("overloaded-days-list");
        listEl.innerHTML = "";
        
        if (overloadedDays.length > 0) {
            overloadedDays.forEach(([day, count]) => {
                const dateObj = new Date(`${day}T00:00:00`);
                const formatted = dateObj.toLocaleDateString("es-ES", { month: "long", day: "numeric" });
                
                const li = document.createElement("li");
                li.innerHTML = `
                    <span class="overload-date">${formatted}</span>
                    <span class="overload-badge">${count} tareas</span>
                `;
                listEl.appendChild(li);
            });
        } else {
            const li = document.createElement("li");
            li.style.justifyContent = "center";
            li.style.color = "var(--text-secondary)";
            li.textContent = "Sin sobrecarga";
            listEl.appendChild(li);
        }

        modalAnalytics.classList.add("active");
    });

    const closeAnalytics = () => modalAnalytics.classList.remove("active");
    btnCloseAnalytics?.addEventListener("click", closeAnalytics);
    document.getElementById("btn-done-analytics")?.addEventListener("click", closeAnalytics);
}

function setupOCRControls() {
    uploadScreenshotBtn?.addEventListener("click", () => screenshotInput.click());
    screenshotInput?.addEventListener("change", handleScreenshotSelected);
}

function setupTaskInputs() {
    addTodoBtn?.addEventListener("click", () => addTodo());

    todoInput?.addEventListener("keypress", (e) => {
        if (e.key === "Enter") addTodo();
    });

    searchInput?.addEventListener("input", applyFilters);
    filterStatus?.addEventListener("change", applyFilters);
    filterPriority?.addEventListener("change", applyFilters);
    filterSubject?.addEventListener("change", applyFilters);
}

function setupGlobalTaskShortcuts() {
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            document.querySelectorAll(".modal.active").forEach((modal) => {
                modal.classList.remove("active");
            });
        }

        if (e.ctrlKey && e.key === "n") {
            e.preventDefault();
            todoInput?.focus();
        }

        if (e.ctrlKey && e.key === "s") {
            e.preventDefault();
            screenshotInput?.click();
        }

        if (e.key === "Enter" && e.target === todoInput) {
            e.preventDefault();
            addTodo();
        }
    });
}

function setupCalendarNavigation() {
    document.getElementById("btn-prev-month")?.addEventListener("click", () => {
        state.currentCalendarDate.setMonth(state.currentCalendarDate.getMonth() - 1);
        renderCalendar();
    });

    document.getElementById("btn-next-month")?.addEventListener("click", () => {
        state.currentCalendarDate.setMonth(state.currentCalendarDate.getMonth() + 1);
        renderCalendar();
    });

    const closeFocusModal = () => {
        document.getElementById("focus-mode-modal")?.classList.remove("active");
    };
    document.getElementById("btn-close-focus")?.addEventListener("click", closeFocusModal);
    document.getElementById("btn-focus-exit")?.addEventListener("click", closeFocusModal);

    const closeOcrModal = () => {
        document.getElementById("ocr-preview-modal")?.classList.remove("active");
    };
    document.getElementById("btn-close-ocr")?.addEventListener("click", closeOcrModal);
    document.getElementById("btn-ocr-cancel")?.addEventListener("click", closeOcrModal);

    const calendarNavBtn = document.querySelector('[data-target="view-calendario"]');
    calendarNavBtn?.addEventListener("click", () => {
        setTimeout(renderCalendar, 100);
    });

    window.addEventListener("devschedule:viewchange", (event) => {
        if (event.detail?.viewId === "view-calendario") {
            renderCalendar();
        }
    });
}

function setupScraperListener() {
    window.addEventListener("message", (event) => {
        if (event.data?.from === "devschedule-ext" && event.data?.data?.type === "NEW_SCRAPED_TASKS") {
            const tasks = Array.isArray(event.data.data.tasks) ? event.data.data.tasks : [];
            let addedCount = 0;
            let updatedCount = 0;

            tasks.forEach(t => {
                const cleanName = (t.text || "").replace(/\s*\[.*?\]\s*/g, "").trim();
                const parsedIncoming = parseTaskText(cleanName);
                const normIncomingFull = normalizeTaskString(cleanName);
                const normIncomingName = normalizeTaskString(parsedIncoming.name);
                const incomingDate = normalizeDateOnly(t.deadline);
                if (!normIncomingFull && !t.assignId) return;
                if (incomingDate && isDateExpired(incomingDate)) return;

                const existingTask = state.tasks.find(existing => {
                    if (t.assignId && existing.assignId && existing.assignId === t.assignId) {
                        return true;
                    }
                    const existingFull = normalizeTaskString((existing.name || existing.originalText || "").replace(/\s*\[.*?\]\s*/g, "").trim());
                    const existingCanonical = getCanonicalTaskKey(existing.name || existing.originalText || "", existing.description);
                    const sameTitle = (existingFull && (existingFull === normIncomingFull || existingFull === normIncomingName))
                        || (existingCanonical && (existingCanonical === normIncomingName || existingCanonical === normIncomingFull));
                    const existingDate = normalizeDateOnly(existing.date);
                    const sameDate = (!existingDate || !incomingDate || existingDate === incomingDate);
                    return sameTitle && sameDate;
                });

                if (existingTask) {
                    let updated = false;
                    if ((!existingTask.subject || existingTask.subject === "UEDi" || existingTask.subject === "General") && t.subject && t.subject !== "UEDi" && t.subject !== "General") {
                        existingTask.subject = t.subject;
                        updated = true;
                    }
                    if (!existingTask.date && incomingDate) {
                        existingTask.date = incomingDate;
                        updated = true;
                    }
                    if (!existingTask.assignId && t.assignId) {
                        existingTask.assignId = t.assignId;
                        updated = true;
                    }
                    if (!existingTask.url && t.url) {
                        existingTask.url = t.url;
                        updated = true;
                    }
                    if (updated) updatedCount++;
                } else {
                    const taskString = incomingDate ? `${cleanName} [${incomingDate}]` : cleanName;
                    const newTask = addTodo(taskString, t.subject, t.priority, true);
                    if (newTask) {
                        if (t.assignId) newTask.assignId = t.assignId;
                        if (t.url) newTask.url = t.url;
                        addedCount++;
                    }
                }
            });

            if (addedCount > 0 || updatedCount > 0) {
                saveTasks();
                renderAllTasksSorted();
                updateSubjectFilter();
                renderCalendar();
            }

            if (addedCount > 0) {
                notify("Orbis", `Se agregaron ${addedCount} nuevas tareas desde el portal.`);
            }
        }
    });
}

export function initTasks() {
    renderAllTasksSorted();
    updateSubjectFilter();
    applyFilters();
    renderCalendar();
    setupTaskInputs();
    setupOCRControls();
    setupStatsButton();
    setupGlobalTaskShortcuts();
    setupCalendarNavigation();
    
    try {
        if (typeof setupScraperListener === "function") {
            setupScraperListener();
            setTimeout(() => {
                window.postMessage({ from: "devschedule-dashboard", data: { type: "GET_SCRAPED_TASKS" } }, "*");
            }, 700);
        }
    } catch (e) {
        console.warn("Aviso: No se pudo cargar el listener del scraper.", e);
    }

    setInterval(updateAllCountdowns, 60 * 1000);
    setInterval(checkTaskNotifications, 5 * 60 * 1000);
}