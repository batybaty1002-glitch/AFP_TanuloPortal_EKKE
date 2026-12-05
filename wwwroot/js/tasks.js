/*
 * Feladatok: listázás, szűrés, létrehozás, szerkesztés, gyors állapotváltás, törlés.
 */
(function () {
    "use strict";

    const esc = TP.escapeHtml;

    const form = document.getElementById("task-form");
    const formTitle = document.getElementById("task-form-title");
    const submitButton = document.getElementById("task-submit");
    const cancelButton = document.getElementById("task-cancel");
    const formMessage = document.getElementById("task-message");
    const list = document.getElementById("task-list");
    const counter = document.getElementById("task-counter");
    const searchInput = document.getElementById("filter-search");
    const statusFilter = document.getElementById("filter-status");
    const priorityFilter = document.getElementById("filter-priority");
    const dueFilter = document.getElementById("filter-due");
    const sortFilter = document.getElementById("filter-sort");

    let tasks = [];
    let editingId = null;

    function readForm() {
        return {
            title: form.elements.title.value.trim(),
            description: form.elements.description.value.trim(),
            status: form.elements.status.value,
            priority: form.elements.priority.value,
            dueDate: form.elements.dueDate.value || null
        };
    }

    function resetForm() {
        editingId = null;
        form.reset();
        form.elements.status.value = "planned";
        form.elements.priority.value = "Normal";
        formTitle.textContent = "Új feladat";
        submitButton.innerHTML = `${TP.icon("plus")}<span>Feladat hozzáadása</span>`;
        cancelButton.hidden = true;
        TP.hideMessage(formMessage);
    }

    function startEdit(task) {
        editingId = task.id;
        form.elements.title.value = task.title || "";
        form.elements.description.value = task.description || "";
        form.elements.status.value = task.status || "planned";
        form.elements.priority.value = task.priority || "Normal";
        form.elements.dueDate.value = TP.toDateInputValue(task.dueDate);
        formTitle.textContent = "Feladat szerkesztése";
        submitButton.innerHTML = `${TP.icon("check")}<span>Mentés</span>`;
        cancelButton.hidden = false;
        TP.hideMessage(formMessage);
        form.scrollIntoView({ behavior: "smooth", block: "start" });
        form.elements.title.focus();
    }

    function taskToInput(task, overrides = {}) {
        return {
            title: task.title,
            description: task.description || "",
            status: task.status,
            priority: task.priority,
            dueDate: TP.toDateInputValue(task.dueDate) || null,
            ...overrides
        };
    }

    function renderTask(task) {
        const completed = task.status === "completed";
        const overdue = TP.isOverdue(task);
        const due = task.dueDate
            ? `<span class="badge ${overdue ? "badge-overdue" : ""}" title="${esc(TP.formatDate(task.dueDate))}">${TP.icon("clock")} ${esc(TP.formatDate(task.dueDate))} · ${esc(TP.dueLabel(task.dueDate))}</span>`
            : "";

        return `
            <li class="task-item ${completed ? "is-completed" : ""}" data-id="${task.id}">
                <button type="button" class="task-check" data-action="toggle" aria-label="${completed ? "Visszaállítás nyitottra" : "Késznek jelölés"}" title="${completed ? "Visszaállítás nyitottra" : "Késznek jelölés"}">${TP.icon("check")}</button>
                <div class="task-body">
                    <h4 class="task-title">${esc(task.title)}</h4>
                    ${task.description ? `<p class="task-desc">${esc(task.description)}</p>` : ""}
                    <div class="task-meta">
                        <span class="badge badge-${esc(task.status)}">${esc(TP.STATUS_LABELS[task.status] || task.status)}</span>
                        <span class="badge badge-${esc(task.priority)}">Prioritás: ${esc(TP.PRIORITY_LABELS[task.priority] || task.priority)}</span>
                        ${due}
                    </div>
                </div>
                <div class="task-actions">
                    <button type="button" class="btn btn-ghost btn-sm" data-action="edit" aria-label="Módosítás">${TP.icon("edit")}<span>Módosítás</span></button>
                    <button type="button" class="btn btn-danger btn-sm" data-action="delete" aria-label="Törlés">${TP.icon("trash")}<span>Törlés</span></button>
                </div>
            </li>`;
    }

    function render() {
        let filtered = TP.filterTasks(tasks, {
            search: searchInput.value,
            status: statusFilter.value,
            priority: priorityFilter.value
        });

        const today = new Date();
        const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
        filtered = filtered.filter(task => {
            const due = TP.toDateInputValue(task.dueDate);
            const days = due ? TP.daysUntil(due, today) : null;
            switch (dueFilter.value) {
                case "overdue": return TP.isOverdue(task, today);
                case "today": return due === todayKey && task.status !== "completed";
                case "week": return days !== null && days >= 0 && days <= 7 && task.status !== "completed";
                case "none": return !due;
                default: return true;
            }
        });

        const priorityRank = { High: 0, Normal: 1, Low: 2 };
        filtered = [...filtered].sort((a, b) => {
            if (sortFilter.value === "priority") return (priorityRank[a.priority] ?? 1) - (priorityRank[b.priority] ?? 1);
            if (sortFilter.value === "title") return String(a.title || "").localeCompare(String(b.title || ""), "hu");
            const aDue = TP.toDateInputValue(a.dueDate) || "9999-12-31";
            const bDue = TP.toDateInputValue(b.dueDate) || "9999-12-31";
            return aDue.localeCompare(bDue);
        });

        const stats = TP.taskStats(tasks);
        counter.textContent = `${filtered.length} / ${stats.total} feladat · ${stats.completed} kész`;

        if (tasks.length === 0) {
            list.innerHTML = `<li class="empty-state"><div class="empty-icon">📝</div>Még nincs feladatod. Vegyél fel egyet a bal oldali űrlappal!</li>`;
            return;
        }

        if (filtered.length === 0) {
            list.innerHTML = `<li class="empty-state"><div class="empty-icon">🔍</div>Nincs a szűrésnek megfelelő feladat.</li>`;
            return;
        }

        list.innerHTML = filtered.map(renderTask).join("");
    }

    async function loadTasks() {
        try {
            tasks = await TP.apiRequest("/api/tasks") || [];
            render();
        } catch (error) {
            list.innerHTML = `<li class="empty-state">A feladatokat nem sikerült betölteni.</li>`;
            TP.toast(error.message, "error");
        }
    }

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        TP.hideMessage(formMessage);

        const data = readForm();
        if (!data.title) {
            TP.showMessage(formMessage, "A feladat címe kötelező.", "error");
            return;
        }

        TP.setLoading(submitButton, true, editingId ? "Mentés..." : "Hozzáadás...");
        try {
            if (editingId) {
                await TP.apiRequest(`/api/tasks/${editingId}`, { method: "PUT", json: data });
                TP.toast("A feladat módosítása sikerült.", "success");
            } else {
                await TP.apiRequest("/api/tasks", { method: "POST", json: data });
                TP.toast("A feladat hozzáadása sikerült.", "success");
            }
            TP.setLoading(submitButton, false);
            resetForm();
            await loadTasks();
        } catch (error) {
            TP.setLoading(submitButton, false);
            TP.showMessage(formMessage, error.message, "error");
        }
    });

    cancelButton.addEventListener("click", resetForm);

    list.addEventListener("click", async function (event) {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const item = button.closest(".task-item");
        const task = tasks.find(t => t.id === Number(item.dataset.id));
        if (!task) return;

        const action = button.dataset.action;

        if (action === "edit") {
            startEdit(task);
            return;
        }

        if (action === "toggle") {
            const newStatus = task.status === "completed" ? "planned" : "completed";
            button.disabled = true;
            try {
                await TP.apiRequest(`/api/tasks/${task.id}`, { method: "PUT", json: taskToInput(task, { status: newStatus }) });
                task.status = newStatus;
                render();
                TP.toast(newStatus === "completed" ? "Szép munka! A feladat kész. ✅" : "A feladat újra nyitott.", "success");
            } catch (error) {
                TP.toast(error.message, "error");
                button.disabled = false;
            }
            return;
        }

        if (action === "delete") {
            if (!window.confirm(`Biztosan törlöd ezt a feladatot: „${task.title}”?`)) return;
            button.disabled = true;
            try {
                await TP.apiRequest(`/api/tasks/${task.id}`, { method: "DELETE" });
                if (editingId === task.id) resetForm();
                tasks = tasks.filter(t => t.id !== task.id);
                render();
                TP.toast("A feladat törlése sikerült.", "success");
            } catch (error) {
                TP.toast(error.message, "error");
                button.disabled = false;
            }
        }
    });

    [searchInput, statusFilter, priorityFilter, dueFilter, sortFilter].forEach(el => el.addEventListener("input", render));

    TP.whenReady(function () {
        resetForm();
        loadTasks();
    });
})();
