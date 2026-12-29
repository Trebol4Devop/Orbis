function initInfoModal() {
    const infoBtn = document.getElementById("menu-info-btn");
    const infoModal = document.getElementById("info-modal");
    const closeBtn = document.getElementById("btn-info-close");

    if (!infoBtn || !infoModal) return;

    infoBtn.addEventListener("click", () => {
        infoModal.classList.add("active");
    });

    closeBtn?.addEventListener("click", () => {
        infoModal.classList.remove("active");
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

    initInfoModal();
}
