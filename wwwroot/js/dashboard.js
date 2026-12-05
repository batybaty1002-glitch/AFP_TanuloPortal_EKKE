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

    function renderPrioritySummary(tasks) {
        const container = document.getElementById("priority-summary");
        const openTasks = tasks.filter(task => task.status !== "completed");
        const groups = [
            { key: "High", label: "Magas prioritás", className: "priority-high" },
            { key: "Normal", label: "Normál prioritás", className: "priority-normal" },
            { key: "Low", label: "Alacsony prioritás", className: "priority-low" }
        ];
        if (openTasks.length === 0) {
            container.innerHTML = '<div class="empty-state">Nincs nyitott feladatod.</div>';
            return;
        }
        container.innerHTML = groups.map(group => {
            const count = openTasks.filter(task => task.priority === group.key).length;
            const percent = Math.round((count / openTasks.length) * 100);
            return `<div class="dashboard-priority-row">
                <div class="dashboard-priority-label"><span>${esc(group.label)}</span><strong>${count}</strong></div>
                <div class="dashboard-priority-track" role="progressbar" aria-label="${esc(group.label)}" aria-valuemin="0" aria-valuemax="${openTasks.length}" aria-valuenow="${count}"><span class="${group.className}" style="width:${percent}%"></span></div>
            </div>`;
        }).join("");
    }

    function renderWeekSummary(timetable) {
        const lessonCount = timetable.length;
        const totalMinutes = timetable.reduce((sum, item) => {
            return sum + Math.max(0, TP.timeToMinutes(item.endTime) - TP.timeToMinutes(item.startTime));
        }, 0);
        const activeDays = new Set(timetable.map(item => Number(item.dayOfWeek))).size;
        document.getElementById("week-lesson-count").textContent = lessonCount;
        document.getElementById("week-minute-count").textContent = TP.formatMinutes(totalMinutes);
        document.getElementById("week-day-count").textContent = activeDays;
        document.getElementById("week-summary-note").textContent = lessonCount === 0
            ? "Még nincs órád felvéve az órarendbe."
            : "Az összesítés a heti órarendi bejegyzéseid alapján készült.";
    }

    TP.whenReady(async function (user) {
        document.getElementById("greeting").textContent = `${TP.greeting()}, ${user.username}! 👋`;

        try {
            const [tasks, timetable] = await Promise.all([
                TP.apiRequest("/api/tasks"),
                TP.apiRequest("/api/timetable")
            ]);
            const safeTasks = tasks || [];
            const safeTimetable = timetable || [];
            renderStats(safeTasks);
            renderToday(safeTimetable);
            renderUpcoming(safeTasks);
            renderPrioritySummary(safeTasks);
            renderWeekSummary(safeTimetable);
        } catch (error) {
            TP.toast(error.message, "error");
        }
    });
})();
