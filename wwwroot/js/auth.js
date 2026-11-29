/*
 * Bejelentkezés és regisztráció.
 */
(function () {
    "use strict";

    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");

    if (loginForm) {
        const message = document.getElementById("login-message");
        const params = new URLSearchParams(window.location.search);

        if (params.get("lejart") === "1") {
            TP.showMessage(message, "A munkamenet lejárt, jelentkezz be újra.", "info");
        } else if (params.get("regisztralt") === "1") {
            TP.showMessage(message, "Sikeres regisztráció! Most már bejelentkezhetsz.", "success");
        }

        const presetUser = params.get("felhasznalo");
        if (presetUser) {
            loginForm.elements.username.value = presetUser;
            loginForm.elements.password.focus();
        }

        loginForm.addEventListener("submit", async function (event) {
            event.preventDefault();
            TP.hideMessage(message);

            const username = loginForm.elements.username.value.trim();
            const password = loginForm.elements.password.value;
            const button = loginForm.querySelector('button[type="submit"]');

            if (!username || !password) {
                TP.showMessage(message, "Add meg a felhasználónevet és a jelszót!", "error");
                return;
            }

            TP.setLoading(button, true, "Bejelentkezés...");
            try {
                await TP.apiRequest("/api/auth/login", { method: "POST", json: { username, password } });
                window.location.href = "fooldal.html";
            } catch (error) {
                TP.showMessage(message, error.message, "error");
                TP.setLoading(button, false);
            }
        });
    }

    if (registerForm) {
        const message = document.getElementById("register-message");
        const passwordInput = registerForm.elements.password;
        const strengthBar = document.getElementById("password-strength");
        const strengthText = document.getElementById("password-strength-text");
        const strengthLabels = ["Nagyon gyenge", "Gyenge", "Közepes", "Erős", "Nagyon erős"];

        if (passwordInput && strengthBar) {
            passwordInput.addEventListener("input", function () {
                const score = TP.passwordStrength(passwordInput.value);
                strengthBar.style.width = `${passwordInput.value ? (score + 1) * 20 : 0}%`;
                strengthText.textContent = passwordInput.value ? `Jelszó erőssége: ${strengthLabels[score]}` : "";
            });
        }

        registerForm.addEventListener("submit", async function (event) {
            event.preventDefault();
            TP.hideMessage(message);

            const data = {
                username: registerForm.elements.username.value.trim(),
                email: registerForm.elements.email.value.trim(),
                password: registerForm.elements.password.value,
                passwordConfirm: registerForm.elements.passwordConfirm.value
            };

            const errors = TP.validateRegistration(data);
            if (errors.length > 0) {
                TP.showMessage(message, errors.join(" "), "error");
                return;
            }

            const button = registerForm.querySelector('button[type="submit"]');
            TP.setLoading(button, true, "Regisztráció...");

            try {
                await TP.apiRequest("/api/auth/register", {
                    method: "POST",
                    json: { username: data.username, email: data.email, password: data.password }
                });
                window.location.href = `bejelentkezes.html?regisztralt=1&felhasznalo=${encodeURIComponent(data.username)}`;
            } catch (error) {
                TP.showMessage(message, error.message, "error");
                TP.setLoading(button, false);
            }
        });
    }
})();
