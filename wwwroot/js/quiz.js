/*
 * AI-kvíz: kvíz generálása témából vagy feltöltött tananyagból, kitöltés, kiértékelés.
 */
(function () {
    "use strict";

    const esc = TP.escapeHtml;
    const ALLOWED_EXTENSIONS = [".pdf", ".pptx", ".docx", ".txt", ".md"];
    const MAX_FILE_BYTES = 10 * 1024 * 1024;

    const tabs = document.querySelectorAll(".tab");
    const topicForm = document.getElementById("quiz-topic-form");
    const fileForm = document.getElementById("quiz-file-form");
    const settingsMessage = document.getElementById("quiz-settings-message");
    const dropzone = document.getElementById("dropzone");
    const fileInput = document.getElementById("quiz-file");
    const fileName = document.getElementById("file-name");
    const results = document.getElementById("quiz-results");
    const resultsCard = document.getElementById("quiz-results-card");
    const resultsTitle = document.getElementById("quiz-results-title");

    let questions = [];
    let checked = false;
    let lastSource = "";
    let activeQuestionIndex = 0;
    let markedQuestions = new Set();

    function switchTab(name) {
        tabs.forEach(tab => {
            const active = tab.dataset.tab === name;
            tab.classList.toggle("active", active);
            tab.setAttribute("aria-selected", String(active));
        });
        topicForm.hidden = name !== "topic";
        fileForm.hidden = name !== "file";
        TP.hideMessage(settingsMessage);
    }

    tabs.forEach(tab => tab.addEventListener("click", () => switchTab(tab.dataset.tab)));

    function setFile(file) {
        if (!file) return;
        const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
        if (!ALLOWED_EXTENSIONS.includes(ext)) {
            TP.showMessage(settingsMessage, `Nem támogatott fájlformátum (${ext}). Támogatott: ${ALLOWED_EXTENSIONS.join(", ")}`, "error");
            fileInput.value = "";
            fileName.textContent = "";
            return;
        }
        if (file.size > MAX_FILE_BYTES) {
            TP.showMessage(settingsMessage, "A fájl legfeljebb 10 MB lehet.", "error");
            fileInput.value = "";
            fileName.textContent = "";
            return;
        }
        TP.hideMessage(settingsMessage);
        if (fileInput.files[0] !== file) {
            const transfer = new DataTransfer();
            transfer.items.add(file);
            fileInput.files = transfer.files;
        }
        fileName.textContent = `📄 ${file.name} (${Math.ceil(file.size / 1024)} KB)`;
    }

    dropzone.addEventListener("click", () => fileInput.click());
    dropzone.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); } });
    fileInput.addEventListener("change", () => setFile(fileInput.files[0]));
    ["dragenter", "dragover"].forEach(evt => dropzone.addEventListener(evt, e => { e.preventDefault(); dropzone.classList.add("dragover"); }));
    ["dragleave", "drop"].forEach(evt => dropzone.addEventListener(evt, e => { e.preventDefault(); dropzone.classList.remove("dragover"); }));
    dropzone.addEventListener("drop", e => setFile(e.dataTransfer.files[0]));

    function showLoading(text) {
        resultsCard.hidden = false;
        resultsTitle.textContent = "Kvíz készül...";
        results.innerHTML = `<div class="empty-state"><span class="spinner dark"></span><p style="margin-top:.8rem">${esc(text)}</p></div>`;
    }

    function updateQuestionNavigation() {
        const form = document.getElementById("quiz-answer-form");
        if (!form) return;
        form.querySelectorAll(".quiz-question").forEach((fieldset, index) => {
            fieldset.hidden = index !== activeQuestionIndex && !checked;
        });
        const countLabel = document.getElementById("quiz-question-count");
        const progress = document.getElementById("quiz-progress-fill");
        const previous = document.getElementById("quiz-previous");
        const next = document.getElementById("quiz-next");
        const mark = document.getElementById("quiz-mark-question");
        if (countLabel) countLabel.textContent = `${activeQuestionIndex + 1} / ${questions.length} kérdés`;
        if (progress) progress.style.width = `${questions.length ? ((activeQuestionIndex + 1) / questions.length) * 100 : 0}%`;
        const progressTrack = form.querySelector(".quiz-progress-track");
        if (progressTrack) progressTrack.setAttribute("aria-valuenow", String(activeQuestionIndex + 1));
        if (previous) previous.disabled = activeQuestionIndex === 0;
        if (next) next.disabled = activeQuestionIndex >= questions.length - 1;
        if (mark) {
            const marked = markedQuestions.has(activeQuestionIndex);
            mark.textContent = marked ? "Megjelölés eltávolítása" : "Megjelölés későbbre";
            mark.setAttribute("aria-pressed", String(marked));
        }
        const marks = document.getElementById("quiz-question-markers");
        if (marks) {
            marks.innerHTML = questions.map((question, index) => `
                <button type="button" class="quiz-marker ${index === activeQuestionIndex ? "active" : ""} ${markedQuestions.has(index) ? "marked" : ""}"
                    data-question-index="${index}" aria-label="Ugrás a(z) ${index + 1}. kérdésre" aria-current="${index === activeQuestionIndex ? "step" : "false"}">${index + 1}</button>`).join("");
        }
    }

    function renderQuiz() {
        checked = false;
        activeQuestionIndex = 0;
        markedQuestions = new Set();
        resultsCard.hidden = false;
        resultsTitle.textContent = `Kvíz: ${lastSource}`;

        const questionsHtml = questions.map((q, qi) => `
            <fieldset class="quiz-question" data-index="${qi}" style="border:1px solid var(--border)" ${qi === 0 ? "" : "hidden"}>
                <legend class="sr-only">${qi + 1}. kérdés</legend>
                <h4><span class="q-num">${qi + 1}</span><span>${esc(q.question)}</span></h4>
                <div class="quiz-options">
                    ${q.options.map((opt, oi) => `
                        <label class="quiz-option">
                            <input type="radio" name="q-${qi}" value="${oi}">
                            <span>${esc(opt)}</span>
                        </label>`).join("")}
                </div>
                <div class="quiz-explanation" hidden></div>
            </fieldset>`).join("");

        results.innerHTML = `
            <form id="quiz-answer-form">
                <div class="quiz-progress-area">
                    <div class="quiz-progress-top"><strong id="quiz-question-count">1 / ${questions.length} kérdés</strong><span class="muted small">${questions.length} kérdés összesen</span></div>
                    <div class="quiz-progress-track" role="progressbar" aria-label="Kvíz haladása" aria-valuemin="0" aria-valuemax="${questions.length}" aria-valuenow="1"><span id="quiz-progress-fill" style="width:${questions.length ? 100 / questions.length : 0}%"></span></div>
                    <div class="quiz-question-markers" id="quiz-question-markers" aria-label="Kérdések közötti navigáció"></div>
                </div>
                ${questionsHtml}
                <div class="quiz-question-tools" id="quiz-question-tools">
                    <button type="button" class="btn btn-sm" id="quiz-mark-question" aria-pressed="false">Megjelölés későbbre</button>
                    <div class="quiz-step-buttons">
                        <button type="button" class="btn btn-sm" id="quiz-previous" disabled>Előző</button>
                        <button type="button" class="btn btn-sm btn-primary" id="quiz-next">Következő</button>
                    </div>
                </div>
                <p id="quiz-answer-message" hidden></p>
                <div class="form-actions" style="margin-top:1.2rem">
                    <button type="submit" class="btn btn-primary" id="check-answers">${TP.icon("check")}<span>Kiértékelés</span></button>
                    <button type="button" class="btn" id="new-quiz">${TP.icon("refresh")}<span>Új kvíz</span></button>
                </div>
            </form>`;

        document.getElementById("quiz-answer-form").addEventListener("submit", evaluate);
        document.getElementById("quiz-previous").addEventListener("click", () => { activeQuestionIndex = Math.max(0, activeQuestionIndex - 1); updateQuestionNavigation(); });
        document.getElementById("quiz-next").addEventListener("click", () => { activeQuestionIndex = Math.min(questions.length - 1, activeQuestionIndex + 1); updateQuestionNavigation(); });
        document.getElementById("quiz-mark-question").addEventListener("click", () => {
            if (markedQuestions.has(activeQuestionIndex)) markedQuestions.delete(activeQuestionIndex);
            else markedQuestions.add(activeQuestionIndex);
            updateQuestionNavigation();
        });
        document.getElementById("quiz-question-markers").addEventListener("click", event => {
            const button = event.target.closest("[data-question-index]");
            if (!button) return;
            activeQuestionIndex = Number(button.dataset.questionIndex);
            updateQuestionNavigation();
        });
        document.getElementById("new-quiz").addEventListener("click", () => {
            resultsCard.hidden = true;
            questions = [];
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
        updateQuestionNavigation();
        resultsCard.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function evaluate(event) {
        event.preventDefault();
        const form = event.target;
        const message = document.getElementById("quiz-answer-message");

        if (checked) return;

        const answers = {};
        questions.forEach((q, i) => {
            const selected = form.querySelector(`input[name="q-${i}"]:checked`);
            if (selected) answers[i] = Number(selected.value);
        });

        const unanswered = questions.length - Object.keys(answers).length;
        if (unanswered > 0 && !window.confirm(`${unanswered} kérdésre még nem válaszoltál. Biztosan kiértékeled?`)) {
            return;
        }

        checked = true;
        TP.hideMessage(message);
        form.querySelectorAll(".quiz-question").forEach(fieldset => { fieldset.hidden = false; });
        const questionTools = document.getElementById("quiz-question-tools");
        if (questionTools) questionTools.hidden = true;
        const progressArea = form.querySelector(".quiz-progress-area");
        if (progressArea) progressArea.hidden = true;

        questions.forEach((q, qi) => {
            const fieldset = form.querySelector(`.quiz-question[data-index="${qi}"]`);
            fieldset.querySelectorAll(".quiz-option").forEach((label, oi) => {
                label.classList.add("locked");
                label.querySelector("input").disabled = true;
                if (oi === q.correctAnswerIndex) label.classList.add("correct");
                else if (answers[qi] === oi) label.classList.add("wrong");
            });
            const explanation = fieldset.querySelector(".quiz-explanation");
            const correctText = q.options[q.correctAnswerIndex];
            explanation.innerHTML = `<strong>${answers[qi] === q.correctAnswerIndex ? "✅ Helyes!" : "❌ Helyes válasz:"}</strong> ${answers[qi] === q.correctAnswerIndex ? "" : esc(correctText)}${q.explanation ? `<br>${esc(q.explanation)}` : ""}`;
            explanation.hidden = false;
        });

        const score = TP.scoreQuiz(questions, answers);
        const scoreCard = document.createElement("div");
        scoreCard.className = "card score-card";
        scoreCard.id = "quiz-score";
        scoreCard.innerHTML = `
            <div class="score-ring" style="--p:${score.percent}"><div>${score.percent}%</div></div>
            <h3>${score.correct} / ${score.total} helyes válasz</h3>
            <p class="muted">${esc(TP.scoreMessage(score.percent))}</p>`;
        results.prepend(scoreCard);

        document.getElementById("check-answers").disabled = true;
        resultsCard.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    topicForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        TP.hideMessage(settingsMessage);

        const topic = topicForm.elements.topic.value.trim();
        const questionCount = Number(topicForm.elements.questionCount.value);

        if (!topic) {
            TP.showMessage(settingsMessage, "A téma megadása kötelező!", "error");
            return;
        }
        if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > 10) {
            TP.showMessage(settingsMessage, "A kérdések száma 1 és 10 között lehet.", "error");
            return;
        }

        const button = topicForm.querySelector('button[type="submit"]');
        TP.setLoading(button, true, "Generálás...");
        showLoading("Az AI összeállítja a kérdéseket, ez néhány másodpercig tarthat...");

        try {
            const response = await TP.apiRequest("/api/ai/generate-quiz", { method: "POST", json: { topic, questionCount } });
            questions = response.questions || [];
            lastSource = topic;
            renderQuiz();
        } catch (error) {
            resultsCard.hidden = true;
            TP.showMessage(settingsMessage, error.message, "error");
        } finally {
            TP.setLoading(button, false);
        }
    });

    fileForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        TP.hideMessage(settingsMessage);

        const file = fileInput.files[0];
        const questionCount = Number(fileForm.elements.questionCount.value);

        if (!file) {
            TP.showMessage(settingsMessage, "Válassz ki egy tananyagfájlt!", "error");
            return;
        }
        if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > 10) {
            TP.showMessage(settingsMessage, "A kérdések száma 1 és 10 között lehet.", "error");
            return;
        }

        const formData = new FormData();
        formData.append("file", file);
        formData.append("questionCount", String(questionCount));

        const button = fileForm.querySelector('button[type="submit"]');
        TP.setLoading(button, true, "Feldolgozás...");
        showLoading("A tananyag feldolgozása és a kérdések generálása folyamatban...");

        try {
            const response = await TP.apiRequest("/api/ai/generate-quiz-from-file", { method: "POST", body: formData });
            questions = response.questions || [];
            lastSource = file.name;
            renderQuiz();
        } catch (error) {
            resultsCard.hidden = true;
            TP.showMessage(settingsMessage, error.message, "error");
        } finally {
            TP.setLoading(button, false);
        }
    });

    TP.whenReady(function () {
        switchTab("topic");
    });
})();
