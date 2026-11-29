/*
 * Főoldal (irányítópult): statisztikák, mai órák, közelgő feladatok.
 */
(function () {
    "use strict";

    const esc = TP.escapeHtml;

    function renderStats(tasks) {
        const stats = TP.taskStats(tasks);
        document.getElementById("stat-total").textContent = stats.total;
        document.getElementById("stat-progress").textContent = stats.inProgress;
        document.getElementById("stat-completed").textContent = stats.completed;
        document.getElementById("stat-overdue").textContent = stats.overdue;
        document.getElementById("completion-rate").textContent = `${stats.completionRate}%`;
        document.getElementById("completion-bar").style.width = `${stats.completionRate}%`;
        document.getElementById("completion-text").textContent = stats.total === 0
            ? "Még nincs feladatod – vegyél fel egyet, és kövesd a haladásod!"
            : `${stats.total} feladatból ${stats.completed} kész.`;
    }

    function renderToday(timetable) {
        const list = document.getElementById("today-list");
        const todayIndex = TP.dayOfWeekIndex();
        document.getElementById("today-name").textContent = TP.DAY_NAMES[todayIndex];

        const lessons = timetable
            .filter(item => Number(item.dayOfWeek) === todayIndex)
            .sort((a, b) => TP.timeToMinutes(a.startTime) - TP.timeToMinutes(b.startTime));

        if (lessons.length === 0) {
            list.innerHTML = `<li class="empty-state"><div class="empty-icon">☕</div>Ma nincs órád. Ideális nap a tanulásra!</li>`;
            return;
        }

        list.innerHTML = lessons.map(item => `
            <li class="mini-item">
                <span class="color-dot" style="background:${esc(item.color || "#6366F1")}"></span>
                <div class="mini-main">
                    <div class="mini-title">${esc(item.subjectName)}</div>
                    <div class="mini-sub">${esc(item.startTime)}–${esc(item.endTime)}${item.room ? " · " + esc(item.room) : ""}${item.teacher ? " · " + esc(item.teacher) : ""}</div>
                </div>
            </li>`).join("");
    }

    function renderUpcoming(tasks) {
        const list = document.getElementById("upcoming-list");
        const upcoming = TP.upcomingTasks(tasks, 5);

        if (upcoming.length === 0) {
            list.innerHTML = `<li class="empty-state"><div class="empty-icon">🎉</div>Nincs nyitott feladatod.</li>`;
            return;
        }

        list.innerHTML = upcoming.map(task => {
            const overdue = TP.isOverdue(task);
            const due = task.dueDate
                ? `<span class="badge ${overdue ? "badge-overdue" : ""}">${TP.icon("clock")} ${esc(TP.dueLabel(task.dueDate))}</span>`
                : "";
            return `
                <li class="mini-item">
                    <div class="mini-main">
                        <div class="mini-title">${esc(task.title)}</div>
                        <div class="mini-sub">${esc(TP.STATUS_LABELS[task.status] || task.status)}</div>
                    </div>
                    <span class="badge badge-${esc(task.priority)}">${esc(TP.PRIORITY_LABELS[task.priority] || task.priority)}</span>
                    ${due}
                </li>`;
        }).join("");
    }

    TP.whenReady(async function (user) {
        document.getElementById("greeting").textContent = `${TP.greeting()}, ${user.username}! 👋`;

        try {
            const [tasks, timetable] = await Promise.all([
                TP.apiRequest("/api/tasks"),
                TP.apiRequest("/api/timetable")
            ]);
            renderStats(tasks || []);
            renderToday(timetable || []);
            renderUpcoming(tasks || []);
        } catch (error) {
            TP.toast(error.message, "error");
        }
    });
})();
