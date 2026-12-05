/*
 * Tanulási terv: AI által generált, a feladatokra és az órarendre épülő terv.
 */
(function () {
    "use strict";

    const esc = TP.escapeHtml;

    const form = document.getElementById("plan-form");
    const message = document.getElementById("plan-message");
    const resultCard = document.getElementById("plan-result-card");
    const result = document.getElementById("plan-result");
    const openTasksInfo = document.getElementById("open-tasks-info");
    const listViewButton = document.getElementById("plan-view-list");
    const weekViewButton = document.getElementById("plan-view-week");
    const daysInput = form.elements.maxDays;
    const daysValue = document.getElementById("max-days-value");
    let lastPlan = null;
    let currentView = "list";

    function renderPlanContent() {
        if (!lastPlan) return;
        const plan = lastPlan;
        const groups = TP.groupPlanByDay(plan.plan || []);
        const totalMinutes = groups.reduce((sum, group) => sum + group.totalMinutes, 0);
        const summaryHtml = `${plan.summary ? `<div class="plan-summary"><strong>Stratégia:</strong> ${esc(plan.summary)}</div>` : ""}
            <p class="muted small">${(plan.plan || []).length} tanulási blokk · összesen ${esc(TP.formatMinutes(totalMinutes))}</p>`;

        const listHtml = groups.map(group => `
            <section class="plan-day">
                <h4>${TP.icon("calendar")} ${esc(group.day)} <span class="badge">${esc(TP.formatMinutes(group.totalMinutes))}</span></h4>
                <ul class="timeline">
                    ${group.items.map(item => `
                        <li>
                            <div class="plan-title">${esc(item.order ?? "")} ${esc(item.taskTitle || "Tanulási blokk")}</div>
                            <div class="plan-meta">
                                ${item.recommendedTimeSlot ? `<span class="badge badge-Normal">${TP.icon("clock")} ${esc(item.recommendedTimeSlot)}</span>` : ""}
                                <span class="badge">${esc(TP.formatMinutes(item.estimatedMinutes))}</span>
                                ${item.priority ? `<span class="badge badge-${esc(item.priority)}">${esc(TP.PRIORITY_LABELS[item.priority] || item.priority)}</span>` : ""}
                            </div>
                            ${item.reason ? `<div class="muted small">${esc(item.reason)}</div>` : ""}
                        </li>`).join("")}
                </ul>
            </section>`).join("");

        const weekHtml = groups.length ? `
            <div class="plan-week-grid" aria-label="A tanulási terv heti naptárnézete">
                ${groups.map(group => `
                    <section class="plan-week-day">
                        <header><strong>${esc(group.day)}</strong><span class="badge">${esc(TP.formatMinutes(group.totalMinutes))}</span></header>
                        ${group.items.map(item => `
                            <article class="plan-week-item">
                                <span class="plan-week-time">${item.recommendedTimeSlot ? esc(item.recommendedTimeSlot) : "Időpont nincs megadva"}</span>
                                <strong>${esc(item.taskTitle || "Tanulási blokk")}</strong>
                                <span class="muted small">${esc(TP.formatMinutes(item.estimatedMinutes))}${item.priority ? ` · ${esc(TP.PRIORITY_LABELS[item.priority] || item.priority)}` : ""}</span>
                                ${item.reason ? `<p class="muted small">${esc(item.reason)}</p>` : ""}
                            </article>`).join("")}
                    </section>`).join("")}
            </div>` : '<div class="empty-state">Az AI nem javasolt tanulási blokkot.</div>';

        const tipsHtml = plan.tips && plan.tips.length
            ? `<div class="card plan-tips"><h3>💡 Tanulási tippek</h3><ul class="tips-list">${plan.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>`
            : "";

        result.innerHTML = `${summaryHtml}${currentView === "week" ? weekHtml : (listHtml || '<div class="empty-state">Az AI nem javasolt tanulási blokkot.</div>')}${tipsHtml}`;
        listViewButton.classList.toggle("active", currentView === "list");
        listViewButton.setAttribute("aria-pressed", String(currentView === "list"));
        weekViewButton.classList.toggle("active", currentView === "week");
        weekViewButton.setAttribute("aria-pressed", String(currentView === "week"));
    }

    function renderPlan(plan) {
        lastPlan = plan;
        currentView = "list";
        renderPlanContent();
        resultCard.hidden = false;
        resultCard.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    listViewButton.addEventListener("click", () => { currentView = "list"; renderPlanContent(); });
    weekViewButton.addEventListener("click", () => { currentView = "week"; renderPlanContent(); });

    daysInput.addEventListener("input", () => { daysValue.textContent = `${daysInput.value} nap`; });

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        TP.hideMessage(message);

        const payload = {
            focusNote: form.elements.focusNote.value.trim() || null,
            maxDays: Number(daysInput.value),
            includeCompletedTasks: form.elements.includeCompleted.checked
        };

        const button = form.querySelector('button[type="submit"]');
        TP.setLoading(button, true, "Terv készül...");
        resultCard.hidden = false;
        result.innerHTML = `<div class="empty-state"><span class="spinner dark"></span><p style="margin-top:.8rem">Az AI átnézi a feladataidat és az órarendedet...</p></div>`;

        try {
            const plan = await TP.apiRequest("/api/ai/generate-study-plan", { method: "POST", json: payload });
            renderPlan(plan);
        } catch (error) {
            resultCard.hidden = true;
            TP.showMessage(message, error.message, "error");
        } finally {
            TP.setLoading(button, false);
        }
    });

    TP.whenReady(async function () {
        daysValue.textContent = `${daysInput.value} nap`;
        try {
            const [tasks, timetable] = await Promise.all([TP.apiRequest("/api/tasks"), TP.apiRequest("/api/timetable")]);
            const open = (tasks || []).filter(t => t.status !== "completed").length;
            openTasksInfo.innerHTML = `A terv <strong>${open}</strong> nyitott feladatod és <strong>${(timetable || []).length}</strong> órarendi órád alapján készül.`
                + (open === 0 ? ` <a href="feladatok.html">Vegyél fel feladatot!</a>` : "");
        } catch {
            openTasksInfo.textContent = "";
        }
    });
})();
