// @ts-check
const { test, expect } = require("@playwright/test");
const { newUser, registerAndLogin } = require("./helpers");

test.describe("Nyitóoldal és hitelesítés", () => {
    test("a nyitóoldal betölt és a regisztrációra visz", async ({ page }) => {
        await page.goto("/");
        await expect(page).toHaveTitle(/TanulóPortál/);
        await expect(page.getByRole("heading", { level: 1 })).toContainText("egy helyen");
        await page.getByRole("link", { name: "Kezdjük el – ingyen" }).click();
        await expect(page).toHaveURL(/regisztracio\.html/);
    });

    test("regisztráció űrlapon, majd bejelentkezés és irányítópult", async ({ page }) => {
        const user = newUser();
        await page.goto("/regisztracio.html");
        await page.getByLabel("Felhasználónév").fill(user.username);
        await page.getByLabel("E-mail-cím").fill(user.email);
        await page.getByLabel("Jelszó", { exact: true }).fill(user.password);
        await page.getByLabel("Jelszó még egyszer").fill(user.password);
        await page.getByRole("button", { name: "Regisztráció" }).click();

        await expect(page).toHaveURL(/bejelentkezes\.html\?regisztralt=1/);
        await expect(page.locator("#login-message")).toContainText("Sikeres regisztráció");
        await expect(page.getByLabel("Felhasználónév vagy e-mail")).toHaveValue(user.username);

        await page.getByLabel("Jelszó", { exact: true }).fill(user.password);
        await page.getByRole("button", { name: "Bejelentkezés" }).click();

        await expect(page).toHaveURL(/fooldal\.html/);
        await expect(page.locator("#greeting")).toContainText(user.username);
        await expect(page.locator("#user-name")).toHaveText(user.username);
    });

    test("bejelentkezés e-mail-címmel is működik", async ({ page }) => {
        const user = newUser();
        await page.request.post("/api/auth/register", { data: user });
        await page.goto("/bejelentkezes.html");
        await page.getByLabel("Felhasználónév vagy e-mail").fill(user.email);
        await page.getByLabel("Jelszó", { exact: true }).fill(user.password);
        await page.getByRole("button", { name: "Bejelentkezés" }).click();
        await expect(page).toHaveURL(/fooldal\.html/);
    });

    test("a jelszó megjeleníthető és újra elrejthető", async ({ page }) => {
        await page.goto("/bejelentkezes.html");
        const password = page.getByLabel("Jelszó", { exact: true });
        await password.fill("Titok123");
        await expect(password).toHaveAttribute("type", "password");

        await page.getByRole("button", { name: "Jelszó megjelenítése" }).click();
        await expect(password).toHaveAttribute("type", "text");
        await expect(page.getByRole("button", { name: "Jelszó elrejtése" })).toHaveAttribute("aria-pressed", "true");

        await page.getByRole("button", { name: "Jelszó elrejtése" }).click();
        await expect(password).toHaveAttribute("type", "password");
    });

    test("kliensoldali validáció: eltérő jelszavak", async ({ page }) => {
        await page.goto("/regisztracio.html");
        await page.getByLabel("Felhasználónév").fill("valaki");
        await page.getByLabel("E-mail-cím").fill("valaki@example.com");
        await page.getByLabel("Jelszó", { exact: true }).fill("Teszt123");
        await page.getByLabel("Jelszó még egyszer").fill("Masik123");
        await page.getByRole("button", { name: "Regisztráció" }).click();
        await expect(page.locator("#register-message")).toContainText("A két jelszó nem egyezik");
        await expect(page).toHaveURL(/regisztracio\.html/);
    });

    test("foglalt felhasználónév hibaüzenetet ad", async ({ page }) => {
        const user = newUser();
        await page.request.post("/api/auth/register", { data: user });
        await page.goto("/regisztracio.html");
        await page.getByLabel("Felhasználónév").fill(user.username);
        await page.getByLabel("E-mail-cím").fill(`masik_${user.email}`);
        await page.getByLabel("Jelszó", { exact: true }).fill(user.password);
        await page.getByLabel("Jelszó még egyszer").fill(user.password);
        await page.getByRole("button", { name: "Regisztráció" }).click();
        await expect(page.locator("#register-message")).toContainText("foglalt");
    });

    test("hibás jelszóval nem lehet belépni", async ({ page }) => {
        const user = newUser();
        await page.request.post("/api/auth/register", { data: user });
        await page.goto("/bejelentkezes.html");
        await page.getByLabel("Felhasználónév vagy e-mail").fill(user.username);
        await page.getByLabel("Jelszó", { exact: true }).fill("rosszjelszo");
        await page.getByRole("button", { name: "Bejelentkezés" }).click();
        await expect(page.locator("#login-message")).toContainText("Hibás felhasználónév vagy jelszó");
        await expect(page).toHaveURL(/bejelentkezes\.html/);
    });

    test("védett oldal bejelentkezés nélkül a belépésre irányít", async ({ page }) => {
        for (const path of ["/fooldal.html", "/feladatok.html", "/orarend.html", "/kviz.html", "/tanulasi-terv.html"]) {
            await page.goto(path);
            await expect(page).toHaveURL(/bejelentkezes\.html/);
        }
    });

    test("bejelentkezett felhasználót a belépési oldal továbbirányítja", async ({ page }) => {
        await registerAndLogin(page);
        await page.goto("/bejelentkezes.html");
        await expect(page).toHaveURL(/fooldal\.html/);
    });

    test("kijelentkezés után a védett oldalak nem érhetők el", async ({ page }) => {
        await registerAndLogin(page);
        await page.goto("/fooldal.html");
        await page.getByRole("button", { name: "Kilépés" }).click();
        await expect(page).toHaveURL(/bejelentkezes\.html/);
        await page.goto("/feladatok.html");
        await expect(page).toHaveURL(/bejelentkezes\.html/);
    });
});
