export function initNavigation() {
    const navButtons = document.querySelectorAll(".nav-btn");
    const dockItems = document.querySelectorAll(".dock-item");
    const views = document.querySelectorAll(".view");

    function activateView(targetId) {
        if (!targetId) return;

        navButtons.forEach((b) => {
            if (b.id !== "btn-export-json" && b.id !== "btn-import-json") {
                if (b.getAttribute("data-target") === targetId) {
                    b.classList.add("active");
                } else {
                    b.classList.remove("active");
                }
            }
        });

        dockItems.forEach(d => {
            if (d.getAttribute("data-dock-target") === targetId) {
                d.classList.add("active");
            } else {
                d.classList.remove("active");
            }
        });

        views.forEach((v) => {
            if (v.id === targetId) {
                v.classList.add("active");
            } else {
                v.classList.remove("active");
            }
        });

        window.dispatchEvent(new CustomEvent("devschedule:viewchange", { detail: { viewId: targetId } }));
    }

    navButtons.forEach((btn) => {
        if (btn.id === "btn-export-json" || btn.id === "btn-import-json") return;
        btn.addEventListener("click", () => {
            activateView(btn.getAttribute("data-target"));
        });
    });

    dockItems.forEach(item => {
        item.addEventListener("click", () => {
            activateView(item.getAttribute("data-dock-target"));
        });
    });
}