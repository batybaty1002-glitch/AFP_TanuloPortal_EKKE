/*
 * Dokumentumtár: listázás, szűrés, feltöltés (jegyzet és/vagy fájl), szerkesztés, letöltés, törlés.
 * Backend: /api/documents (DocumentsController)
 */
(function () {
    "use strict";

    const esc = TP.escapeHtml;

    const MAX_FILE_BYTES = 20 * 1024 * 1024;
    const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt", ".md", ".png", ".jpg", ".jpeg"];

    const form = document.getElementById("doc-form");
    const formTitle = document.getElementById("doc-form-title");
    const submitButton = document.getElementById("doc-submit");
    const cancelButton = document.getElementById("doc-cancel");
    const formMessage = document.getElementById("doc-message");
    const fileField = document.getElementById("doc-file-field");
    const editFileInfo = document.getElementById("doc-edit-file-info");
    const dropzone = document.getElementById("doc-dropzone");
    const fileInput = document.getElementById("doc-file");
    const fileName = document.getElementById("doc-file-name");
    const subjectList = document.getElementById("doc-subject-list");
    const list = document.getElementById("doc-list");
    const counter = document.getElementById("doc-counter");
    const searchInput = document.getElementById("doc-filter-search");
    const subjectFilter = document.getElementById("doc-filter-subject");

    let documents = [];
    let editingId = null;

    // ---------- Segédfüggvények ----------

    function formatFileSize(bytes) {
        if (!bytes) return "";
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }

    function fileIcon(name) {
        const ext = (name || "").slice((name || "").lastIndexOf(".")).toLowerCase();
        if (ext === ".pdf") return "📕";
        if (ext === ".docx") return "📘";
        if ([".png", ".jpg", ".jpeg"].includes(ext)) return "🖼️";
        return "📄";
    }

    function distinctSubjects() {
        const subjects = documents
            .map(d => (d.subjectName || "").trim())
            .filter(Boolean);
        return [...new Set(subjects)].sort((a, b) => a.localeCompare(b, "hu"));
    }

    function filterDocuments() {
        const term = searchInput.value.trim().toLowerCase();
        const subject = subjectFilter.value;

        return documents.filter(d => {
            if (subject !== "all" && (d.subjectName || "") !== subject) return false;
            if (!term) return true;
            return [d.title, d.noteContent, d.fileName, d.subjectName]
                .some(value => (value || "").toLowerCase().includes(term));
        });
    }

    // ---------- Fájlválasztás ----------

    function clearFile() {
        fileInput.value = "";
        fileName.textContent = "";
    }

    function setFile(file) {
        if (!file) return;
        const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
        if (!ALLOWED_EXTENSIONS.includes(ext)) {
            TP.showMessage(formMessage, `Nem támogatott fájltípus (${ext}). Engedélyezett: ${ALLOWED_EXTENSIONS.join(", ")}`, "error");
            clearFile();
            return;
        }
        if (file.size > MAX_FILE_BYTES) {
            TP.showMessage(formMessage, "A fájl mérete nem haladhatja meg a 20 MB-ot.", "error");
            clearFile();
            return;
        }
        if (fileInput.files[0] !== file) {
            const transfer = new DataTransfer();
            transfer.items.add(file);
            fileInput.files = transfer.files;
        }
        TP.hideMessage(formMessage);
        fileName.textContent = `${fileIcon(file.name)} ${file.name} (${formatFileSize(file.size)})`;
    }

    dropzone.addEventListener("click", () => fileInput.click());
    dropzone.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); }
    });
    fileInput.addEventListener("change", () => setFile(fileInput.files[0]));
    ["dragenter", "dragover"].forEach(evt => dropzone.addEventListener(evt, e => { e.preventDefault(); dropzone.classList.add("dragover"); }));
    ["dragleave", "drop"].forEach(evt => dropzone.addEventListener(evt, e => { e.preventDefault(); dropzone.classList.remove("dragover"); }));
    dropzone.addEventListener("drop", e => setFile(e.dataTransfer.files[0]));

    // ---------- Űrlap ----------

    function resetForm() {
        editingId = null;
        form.reset();
        clearFile();
        formTitle.textContent = "Új dokumentum";
        submitButton.innerHTML = `${TP.icon("upload")}<span>Dokumentum mentése</span>`;
        cancelButton.hidden = true;
        fileField.hidden = false;
        editFileInfo.hidden = true;
        TP.hideMessage(formMessage);
    }

    function startEdit(doc) {
        editingId = doc.id;
        form.elements.title.value = doc.title || "";
        form.elements.subjectName.value = doc.subjectName || "";
        form.elements.noteContent.value = doc.noteContent || "";
        clearFile();

        // A backend szerkesztéskor csak a címet, tantárgyat és jegyzetet tudja módosítani, a fájlt nem.
        fileField.hidden = true;
        editFileInfo.hidden = false;
        editFileInfo.textContent = doc.fileName
            ? `Csatolt fájl: ${doc.fileName} (a fájl nem cserélhető, csak törléssel és újrafeltöltéssel)`
            : "Ehhez a dokumentumhoz nincs csatolt fájl.";

        formTitle.textContent = "Dokumentum szerkesztése";
        submitButton.innerHTML = `${TP.icon("check")}<span>Mentés</span>`;
        cancelButton.hidden = false;
        TP.hideMessage(formMessage);
        form.scrollIntoView({ behavior: "smooth", block: "start" });
        form.elements.title.focus();
    }

    // ---------- Megjelenítés ----------

    function renderSubjectOptions() {
        const subjects = distinctSubjects();
        const selected = subjectFilter.value;

        subjectFilter.innerHTML = `<option value="all">Minden tantárgy</option>` +
            subjects.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
        subjectFilter.value = subjects.includes(selected) ? selected : "all";

        subjectList.innerHTML = subjects.map(s => `<option value="${esc(s)}"></option>`).join("");
    }

    function renderDocument(doc) {
        const file = doc.fileName
            ? `<a class="badge" href="/api/documents/${doc.id}/download" title="Letöltés">${fileIcon(doc.fileName)} ${esc(doc.fileName)}${doc.fileSize ? ` · ${esc(formatFileSize(doc.fileSize))}` : ""}</a>`
            : "";
        const subject = doc.subjectName
            ? `<span class="badge badge-Normal">${TP.icon("book")} ${esc(doc.subjectName)}</span>`
            : "";
        const created = doc.createdAt
            ? `<span class="badge">${TP.icon("clock")} ${esc(TP.formatDate(doc.createdAt))}</span>`
            : "";

        return `
            <li class="task-item" data-id="${doc.id}">
                <div class="task-body">
                    <h4 class="task-title">${esc(doc.title)}</h4>
                    ${doc.noteContent ? `<p class="task-desc doc-note">${esc(doc.noteContent)}</p>` : ""}
                    <div class="task-meta">
                        ${subject}
                        ${file}
                        ${created}
                    </div>
                </div>
                <div class="task-actions">
                    <button type="button" class="btn btn-ghost btn-sm" data-action="edit" aria-label="Módosítás">${TP.icon("edit")}<span>Módosítás</span></button>
                    <button type="button" class="btn btn-danger btn-sm" data-action="delete" aria-label="Törlés">${TP.icon("trash")}<span>Törlés</span></button>
                </div>
            </li>`;
    }

    function render() {
        const filtered = filterDocuments();
        counter.textContent = `${filtered.length} / ${documents.length} dokumentum`;

        if (documents.length === 0) {
            list.innerHTML = `<li class="empty-state"><div class="empty-icon">📂</div>Még nincs dokumentumod. Tölts fel egyet a bal oldali űrlappal!</li>`;
            return;
        }

        if (filtered.length === 0) {
            list.innerHTML = `<li class="empty-state"><div class="empty-icon">🔍</div>Nincs a szűrésnek megfelelő dokumentum.</li>`;
            return;
        }

        list.innerHTML = filtered.map(renderDocument).join("");
    }

    async function loadDocuments() {
        const user = TP.getUser();
        try {
            const url = user ? `/api/documents?userId=${encodeURIComponent(user.id)}` : "/api/documents";
            documents = await TP.apiRequest(url) || [];
            renderSubjectOptions();
            render();
        } catch (error) {
            list.innerHTML = `<li class="empty-state">A dokumentumokat nem sikerült betölteni.</li>`;
            TP.toast(error.message, "error");
        }
    }

    // ---------- Események ----------

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        TP.hideMessage(formMessage);

        const title = form.elements.title.value.trim();
        const subjectName = form.elements.subjectName.value.trim();
        const noteContent = form.elements.noteContent.value;
        const file = fileInput.files[0];

        if (!title) {
            TP.showMessage(formMessage, "A cím megadása kötelező.", "error");
            return;
        }

        if (!editingId && !file && !noteContent.trim()) {
            TP.showMessage(formMessage, "Adj meg jegyzetszöveget vagy tölts fel egy fájlt.", "error");
            return;
        }

        TP.setLoading(submitButton, true, editingId ? "Mentés..." : "Feltöltés...");
        try {
            if (editingId) {
                await TP.apiRequest(`/api/documents/${editingId}`, {
                    method: "PUT",
                    json: { id: editingId, title, subjectName: subjectName || null, noteContent: noteContent || null }
                });
                TP.toast("A dokumentum módosítása sikerült.", "success");
            } else {
                const formData = new FormData();
                formData.append("title", title);
                if (subjectName) formData.append("subjectName", subjectName);
                if (noteContent.trim()) formData.append("noteContent", noteContent);
                const user = TP.getUser();
                if (user) formData.append("userId", user.id);
                if (file) formData.append("file", file);

                await TP.apiRequest("/api/documents/upload", { method: "POST", body: formData });
                TP.toast("A dokumentum feltöltése sikerült.", "success");
            }
            TP.setLoading(submitButton, false);
            resetForm();
            await loadDocuments();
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
        const doc = documents.find(d => d.id === Number(item.dataset.id));
        if (!doc) return;

        if (button.dataset.action === "edit") {
            startEdit(doc);
            return;
        }

        if (button.dataset.action === "delete") {
            const extra = doc.fileName ? " A csatolt fájl is törlődik." : "";
            if (!window.confirm(`Biztosan törlöd ezt a dokumentumot: „${doc.title}”?${extra}`)) return;
            button.disabled = true;
            try {
                await TP.apiRequest(`/api/documents/${doc.id}`, { method: "DELETE" });
                if (editingId === doc.id) resetForm();
                documents = documents.filter(d => d.id !== doc.id);
                renderSubjectOptions();
                render();
                TP.toast("A dokumentum törlése sikerült.", "success");
            } catch (error) {
                TP.toast(error.message, "error");
                button.disabled = false;
            }
        }
    });

    searchInput.addEventListener("input", render);
    subjectFilter.addEventListener("input", render);

    TP.whenReady(function () {
        resetForm();
        loadDocuments();
    });
})();
