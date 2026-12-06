/*
 * TanulóPortál – oldalkeret (oldalsáv, felső sáv), bejelentkezés-ellenőrzés, téma.
 *
 * Használat a HTML-ben:
 *   <body data-requires-login="true" data-page="feladatok">  -> védett oldal, oldalsávval
 *   <body data-guest-only="true">                             -> bejelentkezett felhasználót a főoldalra visz
 * Az oldal saját szkriptje a TP.whenReady(user => ...) függvénnyel indul, ha megvan a felhasználó.
 */
(function () {
    "use strict";

    const NAV_ITEMS = [
        { page: "fooldal", href: "fooldal.html", label: "Főoldal", icon: "home" },
        { page: "feladatok", href: "feladatok.html", label: "Feladataim", icon: "tasks" },
        { page: "orarend", href: "orarend.html", label: "Órarend", icon: "calendar" },
        { page: "dokumentumok", href: "dokumentumok.html", label: "Dokumentumtár", icon: "folder" },
        { page: "kviz", href: "kviz.html", label: "AI-kvíz", icon: "sparkles", group: "AI eszközök" },
        { page: "tanulasi-terv", href: "tanulasi-terv.html", label: "Tanulási terv", icon: "route" },
        { page: "timer", href: "timer.html", label: "Időzítő", icon: "clock", group: "Tanulási eszközök" }
    ];

    let currentUser = null;
    const readyCallbacks = [];

    TP.whenReady = function (callback) {
        if (currentUser) {
            callback(currentUser);
        } else {
            readyCallbacks.push(callback);
        }
    };

    TP.getUser = () => currentUser;

    function brandHtml() {
        return `
            <a class="brand" href="fooldal.html">
                <img class="brand-logo" src="img/favicon.svg" alt="">
                <div>
                    <div class="brand-name">Tanuló<span>Portál</span></div>
                    <div class="brand-sub">EKKE tanulássegítő</div>
                </div>
            </a>`;
    }

    function themeButtonHtml() {
        const dark = TP.currentTheme() === "dark";
        return `${TP.icon(dark ? "sun" : "moon")}<span>${dark ? "Világos" : "Sötét"}</span>`;
    }

    function renderShell(activePage) {
        const app = document.querySelector(".app");
        if (!app) return;

        let navHtml = "";
        NAV_ITEMS.forEach(item => {
            if (item.group) {
                navHtml += `<li class="nav-label">${TP.escapeHtml(item.group)}</li>`;
            }
            const active = item.page === activePage ? " active" : "";
            const current = item.page === activePage ? ' aria-current="page"' : "";
            navHtml += `<li><a class="${active.trim()}" href="${item.href}"${current}>${TP.icon(item.icon)}<span>${item.label}</span></a></li>`;
        });

        const sidebar = document.createElement("aside");
        sidebar.className = "sidebar";
        sidebar.id = "sidebar";
        sidebar.innerHTML = `
            ${brandHtml()}
            <nav aria-label="Fő navigáció"><ul class="nav">${navHtml}</ul></nav>
            <div class="sidebar-footer">
                <div class="user-chip">
                    <div class="avatar" id="user-avatar">?</div>
                    <div>
                        <div class="name" id="user-name">...</div>
                        <div class="email" id="user-email"></div>
                    </div>
                </div>
                <div class="sidebar-actions">
                    <button type="button" class="btn btn-sm" id="theme-toggle">${themeButtonHtml()}</button>
                    <button type="button" class="btn btn-sm btn-danger" id="logout-button">${TP.icon("logout")}<span>Kilépés</span></button>
                </div>
            </div>`;

        const topbar = document.createElement("header");
        topbar.className = "topbar";
        topbar.innerHTML = `
            ${brandHtml()}
            <button type="button" class="btn btn-ghost btn-icon" id="menu-toggle" aria-label="Menü megnyitása">${TP.icon("menu")}</button>`;

        const backdrop = document.createElement("div");
        backdrop.className = "sidebar-backdrop";

        app.prepend(backdrop);
        app.prepend(sidebar);
        app.prepend(topbar);

        document.getElementById("menu-toggle").addEventListener("click", () => document.body.classList.toggle("sidebar-open"));
        backdrop.addEventListener("click", () => document.body.classList.remove("sidebar-open"));

        document.getElementById("theme-toggle").addEventListener("click", function () {
            TP.applyTheme(TP.currentTheme() === "dark" ? "light" : "dark");
            this.innerHTML = themeButtonHtml();
        });

        document.getElementById("logout-button").addEventListener("click", async function () {
            this.disabled = true;
            try {
                await TP.apiRequest("/api/auth/logout", { method: "POST" });
            } catch {
                /* kijelentkezéskor a hiba nem lényeges */
            }
            window.location.href = "bejelentkezes.html";
        });
    }

    function fillUser(user) {
        const name = document.getElementById("user-name");
        const email = document.getElementById("user-email");
        const avatar = document.getElementById("user-avatar");
        if (name) name.textContent = user.username;
        if (email) email.textContent = user.email;
        if (avatar) avatar.textContent = TP.initials(user.username);
    }

    async function fetchMe() {
        try {
            return await TP.apiRequest("/api/auth/me");
        } catch {
            return null;
        }
    }

    async function init() {
        const body = document.body;

        if (body.dataset.requiresLogin === "true") {
            body.classList.add("auth-pending");
            renderShell(body.dataset.page);

            const user = await fetchMe();
            if (!user) {
                window.location.replace("bejelentkezes.html");
                return;
            }

            currentUser = user;
            fillUser(user);
            body.classList.remove("auth-pending");
            readyCallbacks.splice(0).forEach(cb => {
                try { cb(user); } catch (error) { console.error(error); }
            });
        } else if (body.dataset.guestOnly === "true") {
            const user = await fetchMe();
            if (user) {
                window.location.replace("fooldal.html");
            }
        } else if (body.dataset.landing === "true") {
            const user = await fetchMe();
            if (user) {
                document.querySelectorAll("[data-guest]").forEach(el => el.hidden = true);
                document.querySelectorAll("[data-member]").forEach(el => el.hidden = false);
            }
        }
    }

    init();
})();
