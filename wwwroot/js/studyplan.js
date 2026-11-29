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
    const daysInput = form.elements.maxDays;
    const daysValue = document.getElementById("max-days-value");

    function renderPlan(plan) {
        const groups = TP.groupPlanByDay(plan.plan);
        const totalMinutes = groups.reduce((sum, g) => sum + g.totalMinutes, 0);

        const groupsHtml = groups.map(group => `
            <section class="plan-day">
                <h4>${TP.icon("calendar")} ${esc(group.day)} <span class="badge">${esc(TP.formatMinutes(group.totalMinutes))}</span></h4>
                <ul class="timeline">
                    ${group.items.map(item => `
                        <li>
                            <div class="plan-title">${item.order}. ${esc(item.taskTitle)}</div>
                            <div class="plan-meta">
                                ${item.recommendedTimeSlot ? `<span class="badge badge-Normal">${TP.icon("clock")} ${esc(item.recommendedTimeSlot)}</span>` : ""}
                                <span class="badge">${esc(TP.formatMinutes(item.estimatedMinutes))}</span>
                                ${item.priority ? `<span class="badge badge-${esc(item.priority)}">${esc(TP.PRIORITY_LABELS[item.priority] || item.priority)}</span>` : ""}
                            </div>
                            ${item.reason ? `<div class="muted small">${esc(item.reason)}</div>` : ""}
                        </li>`).join("")}
                </ul>
            </section>`).join("");

        const tipsHtml = plan.tips && plan.tips.length
            ? `<div class="card" style="margin-top:1.2rem"><h3>💡 Tanulási tippek</h3><ul class="tips-list">${plan.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>`
            : "";

        result.innerHTML = `
            ${plan.summary ? `<div class="plan-summary"><strong>Stratégia:</strong> ${esc(plan.summary)}</div>` : ""}
            <p class="muted small">${plan.plan.length} tanulási blokk · összesen ${esc(TP.formatMinutes(totalMinutes))}</p>
            ${groupsHtml || '<div class="empty-state">Az AI nem javasolt tanulási blokkot.</div>'}
            ${tipsHtml}`;

        resultCard.hidden = false;
        resultCard.scrollIntoView({ behavior: "smooth", block: "start" });
    }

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
