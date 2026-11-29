// @ts-check
const { test, expect } = require("@playwright/test");
const { registerAndLogin, createTask, isoDate } = require("./helpers");

test.describe("Feladatok kezelése", () => {
    test.beforeEach(async ({ page }) => {
        await registerAndLogin(page);
    });

    test("üres lista üzenet, majd új feladat felvétele", async ({ page }) => {
        await page.goto("/feladatok.html");
        await expect(page.locator("#task-list")).toContainText("Még nincs feladatod");

        await page.getByLabel("Feladat címe *").fill("Adatbázis ZH");
        await page.getByLabel("Leírás").fill("SQL JOIN-ok átismétlése");
        await page.getByLabel("Prioritás", { exact: true }).selectOption("High");
        await page.getByLabel("Határidő").fill(isoDate(2));
        await page.getByRole("button", { name: "Feladat hozzáadása" }).click();

        const item = page.locator(".task-item", { hasText: "Adatbázis ZH" });
        await expect(item).toBeVisible();
        await expect(item).toContainText("SQL JOIN-ok átismétlése");
        await expect(item).toContainText("Magas");
        await expect(item).toContainText("2 nap múlva");
        await expect(page.locator(".toast.success")).toContainText("hozzáadása sikerült");
    });

    test("a „Magas” prioritás helyesen „High” értékkel mentődik (BUG-03 regresszió)", async ({ page }) => {
        await page.goto("/feladatok.html");
        await page.getByLabel("Feladat címe *").fill("Prioritás teszt");
        await page.getByLabel("Prioritás", { exact: true }).selectOption({ label: "Magas" });
        await page.getByRole("button", { name: "Feladat hozzáadása" }).click();
        await expect(page.locator(".task-item", { hasText: "Prioritás teszt" })).toBeVisible();

        const tasks = await (await page.request.get("/api/tasks")).json();
        expect(tasks.find(t => t.title === "Prioritás teszt").priority).toBe("High");
    });

    test("cím nélkül nem lehet feladatot menteni", async ({ page }) => {
        await page.goto("/feladatok.html");
        await page.getByRole("button", { name: "Feladat hozzáadása" }).click();
        await expect(page.locator("#task-message")).toContainText("A feladat címe kötelező");
    });

    test("feladat szerkesztése", async ({ page }) => {
        await createTask(page, { title: "Régi cím", description: "régi leírás" });
        await page.goto("/feladatok.html");

        await page.locator(".task-item", { hasText: "Régi cím" }).getByRole("button", { name: "Módosítás" }).click();
        await expect(page.locator("#task-form-title")).toHaveText("Feladat szerkesztése");
        await expect(page.getByLabel("Feladat címe *")).toHaveValue("Régi cím");

        await page.getByLabel("Feladat címe *").fill("Új cím");
        await page.getByLabel("Állapot", { exact: true }).selectOption("in-progress");
        await page.getByRole("button", { name: "Mentés" }).click();

        const item = page.locator(".task-item", { hasText: "Új cím" });
        await expect(item).toBeVisible();
        await expect(item).toContainText("Folyamatban");
        await expect(page.locator(".task-item", { hasText: "Régi cím" })).toHaveCount(0);
        await expect(page.locator("#task-form-title")).toHaveText("Új feladat");
    });

    test("gyors késznek jelölés és visszaállítás", async ({ page }) => {
        await createTask(page, { title: "Pipálandó" });
        await page.goto("/feladatok.html");
        const item = page.locator(".task-item", { hasText: "Pipálandó" });

        await item.getByRole("button", { name: "Késznek jelölés" }).click();
        await expect(item).toHaveClass(/is-completed/);
        await expect(item).toContainText("Kész");

        await item.getByRole("button", { name: "Visszaállítás nyitottra" }).click();
        await expect(item).not.toHaveClass(/is-completed/);
    });

    test("keresés és szűrés", async ({ page }) => {
        await createTask(page, { title: "SQL gyakorlás", priority: "High" });
        await createTask(page, { title: "Esszé írás", priority: "Low", status: "completed" });
        await createTask(page, { title: "Matek feladatsor", description: "sql nélkül", priority: "Normal" });
        await page.goto("/feladatok.html");
        await expect(page.locator(".task-item")).toHaveCount(3);

        await page.getByPlaceholder("Keresés címben, leírásban...").fill("sql");
        await expect(page.locator(".task-item")).toHaveCount(2);

        await page.getByPlaceholder("Keresés címben, leírásban...").fill("");
        await page.locator("#filter-status").selectOption("completed");
        await expect(page.locator(".task-item")).toHaveCount(1);
        await expect(page.locator(".task-item")).toContainText("Esszé írás");

        await page.locator("#filter-status").selectOption("all");
        await page.locator("#filter-priority").selectOption("High");
        await expect(page.locator(".task-item")).toHaveCount(1);

        await page.getByPlaceholder("Keresés címben, leírásban...").fill("nincs ilyen");
        await expect(page.locator("#task-list")).toContainText("Nincs a szűrésnek megfelelő feladat");
    });

    test("feladat törlése megerősítéssel", async ({ page }) => {
        await createTask(page, { title: "Törlendő feladat" });
        await page.goto("/feladatok.html");
        page.once("dialog", dialog => dialog.accept());
        await page.locator(".task-item", { hasText: "Törlendő feladat" }).getByRole("button", { name: "Törlés" }).click();
        await expect(page.locator(".task-item", { hasText: "Törlendő feladat" })).toHaveCount(0);
        await expect(page.locator(".toast.success")).toContainText("törlése sikerült");
    });

    test("a törlés megszakítható", async ({ page }) => {
        await createTask(page, { title: "Megmaradó feladat" });
        await page.goto("/feladatok.html");
        page.once("dialog", dialog => dialog.dismiss());
        await page.locator(".task-item", { hasText: "Megmaradó feladat" }).getByRole("button", { name: "Törlés" }).click();
        await expect(page.locator(".task-item", { hasText: "Megmaradó feladat" })).toBeVisible();
    });

    test("a felhasználók csak a saját feladataikat látják", async ({ page, browser }) => {
        await createTask(page, { title: "Titkos feladat A" });

        const other = await browser.newContext();
        const otherPage = await other.newPage();
        await registerAndLogin(otherPage);
        await otherPage.goto("/feladatok.html");
        await expect(otherPage.locator("#task-list")).toContainText("Még nincs feladatod");
        await expect(otherPage.locator("#task-list")).not.toContainText("Titkos feladat A");
        await other.close();
    });

    test("XSS: a feladat címében lévő HTML szövegként jelenik meg", async ({ page }) => {
        await createTask(page, { title: "<img src=x onerror=\"window.__xss=1\">Kód" });
        await page.goto("/feladatok.html");
        await expect(page.locator(".task-item")).toContainText("<img src=x");
        expect(await page.evaluate(() => window.__xss)).toBeUndefined();
    });
});
