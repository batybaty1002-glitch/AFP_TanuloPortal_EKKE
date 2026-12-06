/* Időzítő – önálló, böngészőben működő frontend eszköz. */
(function () {
    "use strict";

    const STORAGE_KEY = "tp-timer-settings";
    const defaults = { focus: 25, short: 5, long: 15, sessions: 4 };
    const limits = { focus: 90, short: 30, long: 60, sessions: 20 };
    const modes = {
        focus: { label: "Tanulás", status: "Koncentrálj a feladatra!" },
        short: { label: "Rövid szünet", status: "Pihenj egy kicsit!" },
        long: { label: "Hosszú szünet", status: "Jár egy hosszabb pihenő." }
    };

    const timeLabel = document.getElementById("timer-time");
    const clockElement = document.getElementById("timer-clock");
    const modeLabel = document.getElementById("timer-mode-label");
    const statusLabel = document.getElementById("timer-status");
    const startButton = document.getElementById("timer-start");
    const resetButton = document.getElementById("timer-reset");
    const nextButton = document.getElementById("timer-next");
    const sessionsLabel = document.getElementById("timer-sessions");
    const settingsMessage = document.getElementById("timer-settings-message");
    const inputs = {
        focus: document.getElementById("timer-focus-minutes"),
        short: document.getElementById("timer-short-minutes"),
        long: document.getElementById("timer-long-minutes"),
        sessions: document.getElementById("timer-session-target")
};

    let settings = { ...defaults };
    let mode = "focus";
    let remainingSeconds = settings.focus * 60;
    let totalSeconds = settings.focus * 60;
    let endAt = null;
    let intervalId = null;
    let completedFocus = 0;
    let nextMode = null;

    function formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const rest = seconds % 60;
        return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
    }

    function updateDisplay() {
        timeLabel.textContent = formatTime(remainingSeconds);
        modeLabel.textContent = modes[mode].label;
        const cycleProgress = completedFocus === 0 ? 0 : (completedFocus % settings.sessions || settings.sessions);
        sessionsLabel.textContent = `${cycleProgress} / ${settings.sessions}`;
        const remainingPercent = totalSeconds > 0 ? (remainingSeconds / totalSeconds) * 100 : 0;
        clockElement.style.background = `conic-gradient(var(--primary) ${remainingPercent}%, var(--surface-2) ${remainingPercent}%)`;
        document.title = `${formatTime(remainingSeconds)} – ${modes[mode].label} | TanulóPortál`;
        document.querySelectorAll("[data-mode]").forEach(button => {
            const active = button.dataset.mode === mode;
            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });
    }

    function stopInterval() {
        if (intervalId !== null) window.clearInterval(intervalId);
        intervalId = null;
    }

    function notify(title, body) {
        if ("Notification" in window && Notification.permission === "granted") {
            try { new Notification(title, { body }); } catch { TP.toast(body, "success"); }
        } else {
            TP.toast(body, "success");
        }
    }

    function finishPhase() {
        stopInterval();
        remainingSeconds = 0;
        endAt = null;
        startButton.disabled = true;
        startButton.textContent = "Lejárt";
        statusLabel.textContent = "A szakasz véget ért. Válts a következőre!";
        if (mode === "focus") {
            completedFocus += 1;
            nextMode = completedFocus % settings.sessions === 0 ? "long" : "short";
            notify("A tanulási szakasz véget ért", nextMode === "long" ? "Tarts hosszabb szünetet!" : "Tarts egy rövid szünetet!");
        } else {
            nextMode = "focus";
            notify("A szünet véget ért", "Kezdődhet a következő tanulási szakasz!");
        }
        nextButton.hidden = false;
        nextButton.textContent = nextMode === "focus" ? "Következő tanulás" : (nextMode === "long" ? "Hosszú szünet indítása" : "Rövid szünet indítása");
        updateDisplay();
    }

    function tick() {
        if (!endAt) return;
        remainingSeconds = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
        updateDisplay();
        if (remainingSeconds <= 0) finishPhase();
    }

    function start() {
        if (intervalId !== null || remainingSeconds <= 0) return;
        endAt = Date.now() + remainingSeconds * 1000;
        startButton.textContent = "Szüneteltetés";
        statusLabel.textContent = "Az időzítő fut.";
        nextButton.hidden = true;
        intervalId = window.setInterval(tick, 250);
    }

    function pause() {
        if (!endAt) return;
        tick();
        if (remainingSeconds <= 0) return;
        stopInterval();
        endAt = null;
        startButton.textContent = "Folytatás";
        statusLabel.textContent = "Az időzítő szünetel.";
    }

    function setMode(next) {
        stopInterval();
        if (mode === "long" && next === "focus") completedFocus = 0;
        mode = next;
        remainingSeconds = settings[mode] * 60;
        totalSeconds = remainingSeconds;
        endAt = null;
        nextMode = null;
        nextButton.hidden = true;
        startButton.disabled = false;
        startButton.textContent = "Indítás";
        statusLabel.textContent = modes[mode].status;
        updateDisplay();
    }

    function reset() {
        stopInterval();
        endAt = null;
        remainingSeconds = settings[mode] * 60;
        totalSeconds = remainingSeconds;
        nextMode = null;
        nextButton.hidden = true;
        startButton.disabled = false;
        startButton.textContent = "Indítás";
        statusLabel.textContent = "Az időzítő visszaállt.";
        updateDisplay();
    }

    function loadSettings() {
        try {
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
            if (stored) {
                for (const key of Object.keys(defaults)) {
                    const value = Number(stored[key]);
                    if (Number.isInteger(value) && value >= 1 && value <= limits[key]) settings[key] = value;
                }
            }
        } catch { /* hibás vagy nem elérhető helyi beállítás esetén az alapértékek maradnak */ }
        Object.keys(inputs).forEach(key => { inputs[key].value = settings[key]; });
        remainingSeconds = settings.focus * 60;
        totalSeconds = remainingSeconds;
        updateDisplay();
    }

    Object.entries(inputs).forEach(([key, input]) => {
        input.addEventListener("change", () => {
            const value = Number(input.value);
            const max = limits[key];
            if (!Number.isInteger(value) || value < 1 || value > max) {
                input.setCustomValidity(
                    key === "sessions"
                        ? `1 és ${max} közötti egész számot adj meg.`
                        : `1 és ${max} perc közötti egész számot adj meg.`
                );
            } else {
                input.setCustomValidity("");
            }
        });
    });

    document.getElementById("timer-save-settings").addEventListener("click", () => {
        if (intervalId !== null) {
            TP.showMessage(settingsMessage, "Előbb szüneteltesd az időzítőt a beállítások módosításához.", "error");
            return;
        }
        const next = {};
        for (const [key, input] of Object.entries(inputs)) {
            const value = Number(input.value);
            const max = limits[key];
            if (!Number.isInteger(value) || value < 1 || value > max) {
                input.reportValidity();
                return;
            }
            next[key] = value;
        }
        settings = next;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch { /* helyi mentés nem kötelező a működéshez */ }
        reset();
        TP.showMessage(settingsMessage, "Az időtartamok mentése sikerült.", "success");
    });

    startButton.addEventListener("click", () => {
        if (intervalId !== null) pause();
        else start();
    });
    resetButton.addEventListener("click", reset);
    nextButton.addEventListener("click", () => {
        if (nextMode) setMode(nextMode);
    });
    document.querySelectorAll("[data-mode]").forEach(button => {
        button.addEventListener("click", () => {
            if (intervalId !== null) pause();
            setMode(button.dataset.mode);
        });
    });

    document.getElementById("timer-notifications").addEventListener("click", async () => {
        if (!("Notification" in window)) {
            TP.showMessage(settingsMessage, "Ez a böngésző nem támogatja az értesítéseket.", "error");
            return;
        }
        try {
            const permission = await Notification.requestPermission();
            TP.showMessage(settingsMessage, permission === "granted" ? "Az értesítések engedélyezve vannak." : "Az értesítések engedélyezését a böngésző nem adta meg.", permission === "granted" ? "success" : "info");
        } catch {
            TP.showMessage(settingsMessage, "Az értesítési engedély nem kérhető le ebben a környezetben.", "error");
        }
    });

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && endAt) tick();
    });

    TP.whenReady(loadSettings);
})();
