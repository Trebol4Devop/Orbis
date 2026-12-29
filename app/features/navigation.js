function initMenubarDropdowns() {
    const editDropdown = document.getElementById("menu-edit-dropdown");
    const editBtn = document.getElementById("menu-edit-btn");
    const exportBtn = document.getElementById("btn-export-json");
    const importBtn = document.getElementById("btn-import-json");

    if (!editDropdown || !editBtn) return;

    const closeAll = () => {
        editDropdown.classList.remove("open");
        editBtn.setAttribute("aria-expanded", "false");
    };

    editBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = editDropdown.classList.toggle("open");
        editBtn.setAttribute("aria-expanded", String(isOpen));
    });

    exportBtn?.addEventListener("click", closeAll);
    importBtn?.addEventListener("click", closeAll);

    document.addEventListener("click", (e) => {
        if (!editDropdown.contains(e.target)) {
            closeAll();
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeAll();
        }
    });
}

export function initNavigation() {
    const dockItems = document.querySelectorAll(".dock-item");
    const views = document.querySelectorAll(".view");

    function activateView(targetId) {
        if (!targetId) return;

        dockItems.forEach((d) => {
            d.classList.toggle("active", d.getAttribute("data-dock-target") === targetId);
        });

        views.forEach((v) => {
            v.classList.toggle("active", v.id === targetId);
        });

        window.dispatchEvent(new CustomEvent("devschedule:viewchange", { detail: { viewId: targetId } }));
    }

    dockItems.forEach((item) => {
        item.addEventListener("click", () => {
            activateView(item.getAttribute("data-dock-target"));
        });
    });

    initMenubarDropdowns();
}
