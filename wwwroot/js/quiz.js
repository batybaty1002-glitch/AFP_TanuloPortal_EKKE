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

    function renderQuiz() {
        checked = false;
        resultsCard.hidden = false;
        resultsTitle.textContent = `Kvíz: ${lastSource}`;

        const questionsHtml = questions.map((q, qi) => `
            <fieldset class="quiz-question" data-index="${qi}" style="border:1px solid var(--border)">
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
                ${questionsHtml}
                <p id="quiz-answer-message" hidden></p>
                <div class="form-actions" style="margin-top:1.2rem">
                    <button type="submit" class="btn btn-primary" id="check-answers">${TP.icon("check")}<span>Kiértékelés</span></button>
                    <button type="button" class="btn" id="new-quiz">${TP.icon("refresh")}<span>Új kvíz</span></button>
                </div>
            </form>`;

        document.getElementById("quiz-answer-form").addEventListener("submit", evaluate);
        document.getElementById("new-quiz").addEventListener("click", () => {
            resultsCard.hidden = true;
            questions = [];
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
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
