function extractUediTasks() {
    const tasks = [];
    
    const courseTitleNode = document.querySelector('h1') || document.querySelector('.page-header-headings h1');
    const defaultSubject = courseTitleNode ? courseTitleNode.innerText.trim() : "UEDi";

    // 1. Tareas de la página de curso individual
    const courseTaskNodes = document.querySelectorAll('.activity.assign, .activity.quiz, .activity-item[data-activityname]');
    courseTaskNodes.forEach(node => {
        const titleNode = node.querySelector('.instancename') || node.querySelector('[data-region="activity-name"]');
        const dateNode = node.querySelector('.text-date') || node.querySelector('.activity-dates') || node.querySelector('[data-region="activity-dates"]');
        
        if (titleNode) {
            let text = titleNode.innerText.replace(' Tarea', '').replace(' Cuestionario', '').trim();
            let dateStr = "";

            if (dateNode) {
                const rawDate = dateNode.innerText;
                const match = rawDate.match(/(\d{1,2})\s+de\s+([a-zA-Z]+)(?:\s+de\s+(\d{4}))?/i);
                const matchTime = rawDate.match(/\b(\d{1,2}):(\d{2})\b/);
                
                if (match) {
                    const months = { "enero": "01", "febrero": "02", "marzo": "03", "abril": "04", "mayo": "05", "junio": "06", "julio": "07", "agosto": "08", "septiembre": "09", "octubre": "10", "noviembre": "11", "diciembre": "12" };
                    const day = match[1].padStart(2, '0');
                    const month = months[match[2].toLowerCase()] || "01";
                    const year = match[3] || new Date().getFullYear();
                    
                    let timeStr = "23:59";
                    if (matchTime) {
                        timeStr = `${matchTime[1].padStart(2, '0')}:${matchTime[2]}`;
                    }
                    dateStr = `${year}-${month}-${day}T${timeStr}`;
                }
            }

            tasks.push({
                text: text,
                deadline: dateStr,
                subject: defaultSubject,
                priority: "alta"
            });
        }
    });

    // 2. Tareas del bloque de Línea de Tiempo (Timeline)
    const timelineItems = document.querySelectorAll('[data-region="event-list-item"], .event-list-item, .list-group-item.timeline-event-list-item, .list-group-item.flex-column');
    
    timelineItems.forEach(el => {
        const titleNode = el.querySelector('.event-name') || el.querySelector('.text-truncate') || el.querySelector('a.text-truncate') || el.querySelector('h3.name a') || el.querySelector('a');
        
        if (titleNode && titleNode.innerText.trim() !== "") {
            let text = titleNode.innerText.trim();
            text = text.replace(/( Tarea| Cuestionario| La tarea)$/i, '').trim();
            
            // Extraer tiempo de forma global en el item
            let timeStr = "23:59";
            const matchTime = el.innerText.match(/\b(\d{1,2}):(\d{2})\b/);
            if (matchTime) {
                timeStr = `${matchTime[1].padStart(2, '0')}:${matchTime[2]}`;
            }
            
            // Buscar la fecha en el encabezado padre
            let dateText = "";
            const wrapper = el.closest('[data-region="event-list-wrapper"]') || el.closest('.event-list-wrapper');
            if (wrapper) {
                const dateHeader = wrapper.querySelector('[data-region="event-list-content-date"]') || wrapper.querySelector('h5, h4, h3, h6');
                if (dateHeader) dateText = dateHeader.textContent;
            }

            // También podemos chequear el aria-label del enlace que siempre tiene la fecha completa (más seguro)
            const anchor = el.querySelector('a');
            if (anchor && anchor.hasAttribute('aria-label')) {
                const ariaMatch = anchor.getAttribute('aria-label').match(/(\d{1,2})\s+de\s+([a-zA-Z]+)\s+de\s+(\d{4})/i);
                if (ariaMatch) {
                    dateText = ariaMatch[0]; // e.g. "22 de julio de 2026"
                }
            }

            // Fallback final a fecha explicita en el texto del item
            if (!dateText || !dateText.match(/\d{1,2}\s+de\s+[a-zA-Z]+/i)) {
                const matchExplicit = el.innerText.match(/(\d{1,2})\s+de\s+([a-zA-Z]+)(?:\s+de\s+(\d{4}))?/i);
                if (matchExplicit) dateText = matchExplicit[0];
            }

            let dateStr = "";
            if (dateText) {
                const matchDate = dateText.match(/(\d{1,2})\s+de\s+([a-zA-Z]+)(?:\s+de\s+(\d{4}))?/i);
                if (matchDate) {
                    const months = { "enero": "01", "febrero": "02", "marzo": "03", "abril": "04", "mayo": "05", "junio": "06", "julio": "07", "agosto": "08", "septiembre": "09", "octubre": "10", "noviembre": "11", "diciembre": "12" };
                    const day = matchDate[1].padStart(2, '0');
                    const month = months[matchDate[2].toLowerCase()] || "01";
                    const year = matchDate[3] || new Date().getFullYear();
                    dateStr = `${year}-${month}-${day}T${timeStr}`;
                }
            }
            
            // Si por alguna razón falla todo, ponemos la fecha de hoy
            if (!dateStr) {
                const d = new Date();
                dateStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T${timeStr}`;
            }

            // Extraer materia (subject)
            let subject = defaultSubject;
            const courseAnchors = Array.from(el.querySelectorAll('a')).filter(a => a.href.includes('course/view.php'));
            if (courseAnchors.length > 0) {
                subject = courseAnchors[courseAnchors.length - 1].innerText.trim();
            } else {
                const smalls = Array.from(el.querySelectorAll('small'));
                let foundInSmall = false;
                for (const small of smalls) {
                    const txt = small.innerText.trim();
                    if (txt.includes('·')) {
                        const parts = txt.split('·');
                        subject = parts[parts.length - 1].trim();
                        foundInSmall = true;
                        break;
                    }
                }
                if (!foundInSmall) {
                    const courseNode = el.querySelector('.text-muted a') || el.querySelector('small.text-truncate') || el.querySelector('.course-name') || el.querySelector('.course-title');
                    if (courseNode) subject = courseNode.innerText.trim();
                }
            }
            
            if (!subject || subject === "") subject = defaultSubject;
            subject = subject.replace(/^Curso:\s*/i, '').trim();

            tasks.push({
                text: text,
                deadline: dateStr,
                subject: subject,
                priority: "alta"
            });
        }
    });

    if (tasks.length > 0) {
        chrome.runtime.sendMessage({
            type: "NEW_SCRAPED_TASKS",
            tasks: tasks
        });
    }
}

window.addEventListener("load", () => {
    setTimeout(extractUediTasks, 4000);
});