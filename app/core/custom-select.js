// Componente de selector desplegable propio sin dependencias externas.
// Mantiene sincronizado el <select> nativo para conservar eventos y formularios existentes.

let openInstance = null;

function createChevronSvg() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.25");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("orbis-select-chevron");

    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "m6 9 6 6 6-6");
    svg.appendChild(path);
    return svg;
}

function positionMenu(trigger, menu) {
    const rect = trigger.getBoundingClientRect();
    const gap = 6;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const minW = Math.max(rect.width, 180);
    const maxW = Math.min(340, viewportW - 24);
    menu.style.minWidth = `${Math.min(minW, maxW)}px`;
    menu.style.maxWidth = `${maxW}px`;

    const menuHeight = Math.min(menu.scrollHeight || 220, 280);
    const spaceBelow = viewportH - rect.bottom - gap - 12;
    const spaceAbove = rect.top - gap - 12;
    const openUp = spaceBelow < menuHeight && spaceAbove > spaceBelow;

    if (openUp) {
        menu.style.top = "auto";
        menu.style.bottom = `${Math.round(viewportH - rect.top + gap)}px`;
        menu.dataset.placement = "top";
    } else {
        menu.style.bottom = "auto";
        menu.style.top = `${Math.round(rect.bottom + gap)}px`;
        menu.dataset.placement = "bottom";
    }

    const menuW = Math.min(Math.max(rect.width, menu.offsetWidth || minW), maxW);
    let left = rect.left;
    if (left + menuW > viewportW - 12) {
        left = viewportW - 12 - menuW;
    }
    if (left < 12) left = 12;
    menu.style.left = `${Math.round(left)}px`;
}

function closeOpenSelect() {
    if (!openInstance) return;
    const { trigger, menu } = openInstance;
    trigger.setAttribute("aria-expanded", "false");
    trigger.classList.remove("is-open");
    menu.classList.remove("is-open");
    openInstance = null;
}

function enhanceSelect(select) {
    if (select.dataset.orbisSelect === "ready") return;
    select.dataset.orbisSelect = "ready";

    const isSleek = select.classList.contains("sleek-select");
    const wrapper = document.createElement("div");
    wrapper.className = "orbis-select";
    if (isSleek) wrapper.classList.add("is-filter");
    if (select.id === "filter-subject") wrapper.classList.add("is-subject");
    if (select.closest(".modal-content")) wrapper.classList.add("is-modal");

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "orbis-select-trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    const labelAttr = select.getAttribute("aria-label");
    if (labelAttr) trigger.setAttribute("aria-label", labelAttr);

    const valueSpan = document.createElement("span");
    valueSpan.className = "orbis-select-value";
    trigger.appendChild(valueSpan);
    trigger.appendChild(createChevronSvg());

    const menu = document.createElement("div");
    menu.className = "orbis-select-menu";
    menu.setAttribute("role", "listbox");
    if (labelAttr) menu.setAttribute("aria-label", labelAttr);
    document.body.appendChild(menu);

    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select);
    wrapper.appendChild(trigger);
    select.classList.add("orbis-select-native");

    const syncVisibility = () => {
        const hidden = select.style.display === "none";
        wrapper.style.display = hidden ? "none" : "";
        if (hidden && openInstance?.select === select) {
            closeOpenSelect();
        }
    };

    const syncValue = () => {
        const selectedOption = select.options[select.selectedIndex] || select.options[0];
        valueSpan.textContent = selectedOption ? selectedOption.textContent : "";
        menu.querySelectorAll(".orbis-select-option").forEach((optBtn) => {
            const isSelected = optBtn.dataset.value === select.value;
            optBtn.classList.toggle("is-selected", isSelected);
            optBtn.setAttribute("aria-selected", String(isSelected));
        });
    };

    const buildOptions = () => {
        menu.textContent = "";
        Array.from(select.options).forEach((opt) => {
            const optBtn = document.createElement("button");
            optBtn.type = "button";
            optBtn.className = "orbis-select-option";
            optBtn.setAttribute("role", "option");
            optBtn.dataset.value = opt.value;

            const textSpan = document.createElement("span");
            textSpan.className = "orbis-select-option-label";
            textSpan.textContent = opt.textContent;

            const checkIcon = document.createElement("i");
            checkIcon.className = "ph-bold ph-check orbis-select-check";
            checkIcon.setAttribute("aria-hidden", "true");

            optBtn.appendChild(textSpan);
            optBtn.appendChild(checkIcon);

            optBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                const changed = select.value !== opt.value;
                select.value = opt.value;
                syncValue();
                closeOpenSelect();
                trigger.focus();
                if (changed) {
                    select.dispatchEvent(new Event("change", { bubbles: true }));
                }
            });

            menu.appendChild(optBtn);
        });
        syncValue();
    };

    const openMenu = () => {
        if (openInstance?.select === select) {
            closeOpenSelect();
            return;
        }
        closeOpenSelect();
        buildOptions();
        positionMenu(trigger, menu);
        trigger.setAttribute("aria-expanded", "true");
        trigger.classList.add("is-open");
        menu.classList.add("is-open");
        openInstance = { select, trigger, menu };
    };

    trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        openMenu();
    });

    trigger.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (openInstance?.select !== select) {
                openMenu();
            }
            const opts = Array.from(menu.querySelectorAll(".orbis-select-option"));
            if (!opts.length) return;
            const currentIdx = opts.findIndex((o) => o.classList.contains("is-selected"));
            const target = opts[Math.max(0, currentIdx)] || opts[0];
            target.focus();
        }
    });

    menu.addEventListener("keydown", (e) => {
        const opts = Array.from(menu.querySelectorAll(".orbis-select-option"));
        if (!opts.length) return;
        const activeIdx = opts.indexOf(document.activeElement);

        if (e.key === "ArrowDown") {
            e.preventDefault();
            opts[(activeIdx + 1) % opts.length].focus();
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            opts[(activeIdx - 1 + opts.length) % opts.length].focus();
        } else if (e.key === "Home") {
            e.preventDefault();
            opts[0].focus();
        } else if (e.key === "End") {
            e.preventDefault();
            opts[opts.length - 1].focus();
        } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            closeOpenSelect();
            trigger.focus();
        }
    });

    select.addEventListener("change", syncValue);

    const observer = new MutationObserver(() => {
        syncVisibility();
        buildOptions();
    });
    observer.observe(select, {
        childList: true,
        attributes: true,
        attributeFilter: ["style"]
    });

    syncVisibility();
    buildOptions();
}

export function syncAllCustomSelects() {
    document.querySelectorAll("select[data-orbis-select='ready']").forEach((select) => {
        const wrapper = select.closest(".orbis-select");
        if (!wrapper) return;
        const hidden = select.style.display === "none";
        wrapper.style.display = hidden ? "none" : "";
        const selectedOption = select.options[select.selectedIndex] || select.options[0];
        const valueEl = wrapper.querySelector(".orbis-select-value");
        if (valueEl) {
            valueEl.textContent = selectedOption ? selectedOption.textContent : "";
        }
    });
}

export function initCustomSelects() {
    document.querySelectorAll("select").forEach(enhanceSelect);

    document.addEventListener("click", (e) => {
        if (!openInstance) return;
        const { trigger, menu } = openInstance;
        if (!trigger.contains(e.target) && !menu.contains(e.target)) {
            closeOpenSelect();
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && openInstance) {
            e.stopPropagation();
            const { trigger } = openInstance;
            closeOpenSelect();
            trigger.focus();
        }
    }, true);

    window.addEventListener("resize", () => {
        if (openInstance) {
            positionMenu(openInstance.trigger, openInstance.menu);
        }
    });

    window.addEventListener("scroll", (e) => {
        if (openInstance && !openInstance.menu.contains(e.target)) {
            closeOpenSelect();
        }
    }, true);
}
