/*
 * TanulóPortál – közös böngészős segédfüggvények (API-hívás, üzenetek, ikonok).
 * A utils.js után kell betölteni.
 */
(function () {
    "use strict";

    const ICONS = {
        home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
        tasks: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',
        calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
        sparkles: '<path d="M12 3l1.9 4.6 4.6 1.9-4.6 1.9L12 16l-1.9-4.6-4.6-1.9 4.6-1.9z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
        route: '<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H16a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7.5"/>',
        logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
        menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
        moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
        sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
        trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>',
        check: '<path d="m5 12 5 5L20 7"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
        eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
        eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 10.6a3 3 0 0 0 4.2 4.2"/><path d="M9.9 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2"/><path d="M6.6 6.6C3.8 8.5 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/>',
        folder: '<path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H10l2 2.5h6.5A2.5 2.5 0 0 1 21 9v9.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5z"/>',
        book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>',
        alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>',
        target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
        refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
        cap: '<path d="M2 9.5 12 5l10 4.5-10 4.5z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/><path d="M22 9.5V15"/>'
    };

    function icon(name, extraClass = "") {
        const paths = ICONS[name] || "";
        return `<svg class="icon ${extraClass}" viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
    }

    /**
     * Egységes fetch-burkoló.
     * - options.json: objektum, amit JSON-ként küld
     * - 401 válasznál (nem /api/auth/ végpontokon) a bejelentkezési oldalra irányít
     */
    async function apiRequest(url, options = {}) {
        const { json, ...rest } = options;
        const init = { credentials: "same-origin", ...rest };
        init.headers = { ...(rest.headers || {}) };

        if (json !== undefined) {
            init.headers["Content-Type"] = "application/json";
            init.body = JSON.stringify(json);
        }

        let response;
        try {
            response = await fetch(url, init);
        } catch {
            throw new Error("Nem sikerült elérni a szervert. Fut az alkalmazás?");
        }

        const responseText = await response.text();
        let responseData = null;
        if (responseText) {
            try {
                responseData = JSON.parse(responseText);
            } catch {
                responseData = responseText;
            }
        }

        if (response.status === 401 && !String(url).startsWith("/api/auth/")) {
            window.location.href = "bejelentkezes.html?lejart=1";
            throw new Error("A munkamenet lejárt, jelentkezz be újra.");
        }

        if (!response.ok) {
            const error = new Error(TP.extractErrorMessage(responseData));
            error.status = response.status;
            throw error;
        }

        return responseData;
    }

    function showMessage(element, message, type = "info") {
        if (!element) return;
        element.textContent = message;
        element.className = `uzenet uzenet-${type}`;
        element.hidden = false;
    }

    function hideMessage(element) {
        if (!element) return;
        element.textContent = "";
        element.hidden = true;
    }

    function toast(message, type = "info") {
        let container = document.querySelector(".toast-container");
        if (!container) {
            container = document.createElement("div");
            container.className = "toast-container";
            container.setAttribute("role", "status");
            container.setAttribute("aria-live", "polite");
            document.body.appendChild(container);
        }
        const el = document.createElement("div");
        el.className = `toast ${type}`;
        el.textContent = message;
        container.appendChild(el);
        setTimeout(() => {
            el.classList.add("hide");
            setTimeout(() => el.remove(), 300);
        }, 3500);
    }

    /** Gomb töltési állapota (spinner + szöveg), majd visszaállítás. */
    function setLoading(button, loading, loadingText) {
        if (!button) return;
        if (loading) {
            button.dataset.originalHtml = button.innerHTML;
            button.disabled = true;
            button.innerHTML = `<span class="spinner"></span> ${TP.escapeHtml(loadingText || "Folyamatban...")}`;
        } else {
            button.disabled = false;
            if (button.dataset.originalHtml) {
                button.innerHTML = button.dataset.originalHtml;
                delete button.dataset.originalHtml;
            }
        }
    }

    function applyTheme(theme) {
        document.documentElement.dataset.theme = theme;
        try { localStorage.setItem("tp-theme", theme); } catch { /* privát mód */ }
    }

    function currentTheme() {
        return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    }

    // Jelszó megjelenítése / elrejtése gomb minden .password-toggle elemen.
    document.addEventListener("click", function (event) {
        const toggle = event.target.closest(".password-toggle");
        if (!toggle) return;
        const input = toggle.parentElement.querySelector("input");
        if (!input) return;
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        toggle.setAttribute("aria-label", show ? "Jelszó elrejtése" : "Jelszó megjelenítése");
        toggle.setAttribute("aria-pressed", String(show));
        toggle.innerHTML = icon(show ? "eyeOff" : "eye");
    });

    Object.assign(window.TP, { icon, apiRequest, showMessage, hideMessage, toast, setLoading, applyTheme, currentTheme });

    // Visszafelé kompatibilitás a régi kóddal
    window.apiRequest = apiRequest;
    window.showMessage = showMessage;
    window.hideMessage = hideMessage;
})();
