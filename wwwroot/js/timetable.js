/*
 * Órarend: heti nézet, óra felvétele, szerkesztése, törlése, ütközésvizsgálat.
 */
(function () {
    "use strict";

    const esc = TP.escapeHtml;

    const form = document.getElementById("lesson-form");
    const formTitle = document.getElementById("lesson-form-title");
    const submitButton = document.getElementById("lesson-submit");
    const cancelButton = document.getElementById("lesson-cancel");
    const deleteButton = document.getElementById("lesson-delete");
    const formMessage = document.getElementById("lesson-message");
    const grid = document.getElementById("week-grid");
    const weekendToggle = document.getElementById("show-weekend");
    const swatches = document.getElementById("color-swatches");
    const colorInput = form.elements.color;
    const summary = document.getElementById("week-summary");
    const weekViewButton = document.getElementById("timetable-week-view");
    const dayViewButton = document.getElementById("timetable-day-view");
    const nextLessonTitle = document.getElementById("next-lesson-title");
    const nextLessonMeta = document.getElementById("next-lesson-meta");

    let items = [];
    let editingId = null;
    let currentView = "week";

    function renderSwatches() {
        swatches.innerHTML = TP.LESSON_COLORS.map(color =>
            `<button type="button" class="swatch" data-color="${color}" style="background:${color}" aria-label="Szín: ${color}"></button>`
        ).join("");
        markSwatch();
    }

    function markSwatch() {
        const value = colorInput.value.toUpperCase();
        swatches.querySelectorAll(".swatch").forEach(s => s.classList.toggle("selected", s.dataset.color.toUpperCase() === value));
    }

    function readForm() {
        return {
            id: editingId,
            subjectName: form.elements.subjectName.value.trim(),
            dayOfWeek: Number(form.elements.dayOfWeek.value),
            startTime: form.elements.startTime.value,
            endTime: form.elements.endTime.value,
            room: form.elements.room.value.trim() || null,
            teacher: form.elements.teacher.value.trim() || null,
            color: colorInput.value.toUpperCase()
        };
    }

    function resetForm() {
        editingId = null;
        form.reset();
        form.elements.dayOfWeek.value = String(Math.min(TP.dayOfWeekIndex(), 7));
        form.elements.startTime.value = "08:00";
        form.elements.endTime.value = "09:40";
        colorInput.value = TP.LESSON_COLORS[items.length % TP.LESSON_COLORS.length];
        markSwatch();
        formTitle.textContent = "Új óra";
        submitButton.innerHTML = `${TP.icon("plus")}<span>Óra hozzáadása</span>`;
        cancelButton.hidden = true;
        deleteButton.hidden = true;
        TP.hideMessage(formMessage);
    }

    function startEdit(item) {
        editingId = item.id;
        form.elements.subjectName.value = item.subjectName;
        form.elements.dayOfWeek.value = String(item.dayOfWeek);
        form.elements.startTime.value = item.startTime;
        form.elements.endTime.value = item.endTime;
        form.elements.room.value = item.room || "";
        form.elements.teacher.value = item.teacher || "";
        colorInput.value = item.color || "#6366F1";
        markSwatch();
        formTitle.textContent = "Óra szerkesztése";
        submitButton.innerHTML = `${TP.icon("check")}<span>Mentés</span>`;
        cancelButton.hidden = false;
        deleteButton.hidden = false;
        TP.hideMessage(formMessage);
        form.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function getUpcomingLesson() {
        const now = new Date();
        const todayIndex = TP.dayOfWeekIndex(now);
        const nowMinutes = now.getHours() * 60 + now.getMinutes();
        const upcoming = items.map(item => {
            const day = Number(item.dayOfWeek);
            const time = TP.timeToMinutes(item.startTime);
            let dayOffset = (day - todayIndex + 7) % 7;
            if (dayOffset === 0 && time <= nowMinutes) dayOffset = 7;
            return { item, dayOffset, time };
        }).sort((a, b) => a.dayOffset - b.dayOffset || a.time - b.time);
        return upcoming[0] || null;
    }

    function renderNextLesson() {
        const upcoming = getUpcomingLesson();
        if (!upcoming) {
            nextLessonTitle.textContent = "Még nincs felvett órád";
            nextLessonMeta.textContent = "Adj hozzá órát az űrlapon.";
            return;
        }
        const { item, dayOffset } = upcoming;
        const dayLabel = dayOffset === 0 ? "Ma" : dayOffset === 1 ? "Holnap" : dayOffset === 7 ? "Jövő héten" : TP.DAY_NAMES[item.dayOfWeek];
        nextLessonTitle.textContent = item.subjectName;
        nextLessonMeta.textContent = `${dayLabel} · ${item.startTime}–${item.endTime}${item.room ? ` · ${item.room}` : ""}${item.teacher ? ` · ${item.teacher}` : ""}`;
    }

    function render() {
        const hasWeekendLessons = items.some(i => i.dayOfWeek >= 6);
        if (hasWeekendLessons && !weekendToggle.dataset.touched) weekendToggle.checked = true;
        const today = TP.dayOfWeekIndex();
        const days = currentView === "day" ? [today] : Array.from({ length: weekendToggle.checked ? 7 : 5 }, (_, i) => i + 1);
        grid.style.setProperty("--days", days.length);
        grid.classList.toggle("is-day-view", currentView === "day");

        let html = "";
        for (const day of days) {
            const lessons = items
                .filter(i => Number(i.dayOfWeek) === day)
                .sort((a, b) => TP.timeToMinutes(a.startTime) - TP.timeToMinutes(b.startTime));

            const lessonsHtml = lessons.length === 0
                ? `<div class="day-empty">${currentView === "day" ? "Ma nincs órád" : "Nincs óra"}</div>`
                : lessons.map(l => `
                    <div class="lesson" data-id="${l.id}" style="--lesson-color:${esc(l.color || "#6366F1")}" tabindex="0" role="button" aria-label="${esc(l.subjectName)} szerkesztése">
                        <div class="lesson-time">${esc(l.startTime)}–${esc(l.endTime)}</div>
                        <div class="lesson-title">${esc(l.subjectName)}</div>
                        ${l.room || l.teacher ? `<div class="lesson-sub">${[l.room, l.teacher].filter(Boolean).map(esc).join(" · ")}</div>` : ""}
                    </div>`).join("");

            html += `
                <div class="day-col ${day === today ? "today" : ""}" data-day="${day}">
                    <div class="day-head"><span>${TP.DAY_NAMES[day]}</span>${day === today ? '<span class="badge badge-Normal">Ma</span>' : `<span class="muted small">${lessons.length || ""}</span>`}</div>
                    ${lessonsHtml}
                </div>`;
        }
        grid.innerHTML = html;
        weekViewButton.classList.toggle("active", currentView === "week");
        weekViewButton.setAttribute("aria-pressed", String(currentView === "week"));
        dayViewButton.classList.toggle("active", currentView === "day");
        dayViewButton.setAttribute("aria-pressed", String(currentView === "day"));

        const totalMinutes = items.reduce((sum, i) => sum + Math.max(0, TP.timeToMinutes(i.endTime) - TP.timeToMinutes(i.startTime)), 0);
        summary.textContent = items.length === 0
            ? "Még nincs órád felvéve."
            : `${items.length} óra hetente · összesen ${TP.formatMinutes(totalMinutes)}${currentView === "day" ? ` · ${TP.DAY_NAMES[today]} napi nézet` : ""}`;
        weekendToggle.disabled = currentView === "day";
        renderNextLesson();
    }

    async function load() {
        try {
            items = await TP.apiRequest("/api/timetable") || [];
            render();
        } catch (error) {
            TP.toast(error.message, "error");
        }
    }

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        TP.hideMessage(formMessage);

        const data = readForm();
        const errors = TP.validateTimeTableItem(data, items);
        if (errors.length > 0) {
            TP.showMessage(formMessage, errors.join(" "), "error");
            return;
        }

        const { id, ...payload } = data;
        TP.setLoading(submitButton, true, "Mentés...");
        try {
            if (editingId) {
                await TP.apiRequest(`/api/timetable/${editingId}`, { method: "PUT", json: payload });
                TP.toast("Az óra módosítása sikerült.", "success");
            } else {
                await TP.apiRequest("/api/timetable", { method: "POST", json: payload });
                TP.toast("Az óra hozzáadása sikerült.", "success");
            }
            TP.setLoading(submitButton, false);
            await load();
            resetForm();
        } catch (error) {
            TP.setLoading(submitButton, false);
            TP.showMessage(formMessage, error.message, "error");
        }
    });

    deleteButton.addEventListener("click", async function () {
        const item = items.find(i => i.id === editingId);
        if (!item || !window.confirm(`Biztosan törlöd ezt az órát: „${item.subjectName}” (${TP.DAY_NAMES[item.dayOfWeek]} ${item.startTime})?`)) return;

        deleteButton.disabled = true;
        try {
            await TP.apiRequest(`/api/timetable/${item.id}`, { method: "DELETE" });
            TP.toast("Az óra törlése sikerült.", "success");
            await load();
            resetForm();
        } catch (error) {
            TP.showMessage(formMessage, error.message, "error");
        } finally {
            deleteButton.disabled = false;
        }
    });

    cancelButton.addEventListener("click", resetForm);

    swatches.addEventListener("click", function (event) {
        const swatch = event.target.closest(".swatch");
        if (!swatch) return;
        colorInput.value = swatch.dataset.color;
        markSwatch();
    });
    colorInput.addEventListener("input", markSwatch);

    function openLesson(target) {
        const lesson = target.closest(".lesson");
        if (!lesson) return;
        const item = items.find(i => i.id === Number(lesson.dataset.id));
        if (item) startEdit(item);
    }

    grid.addEventListener("click", event => openLesson(event.target));
    grid.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openLesson(event.target);
        }
    });

    weekendToggle.addEventListener("change", function () {
        weekendToggle.dataset.touched = "1";
        render();
    });
    weekViewButton.addEventListener("click", () => { currentView = "week"; render(); });
    dayViewButton.addEventListener("click", () => { currentView = "day"; render(); });

    TP.whenReady(async function () {
        renderSwatches();
        await load();
        resetForm();
    });
})();
