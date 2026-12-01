// @ts-check
const { test, expect } = require("@playwright/test");
const { registerAndLogin, createTask, isoDate } = require("./helpers");

test.describe("Navigáció, irányítópult, téma", () => {
    test.beforeEach(async ({ page }) => {
        await registerAndLogin(page);
    });

    test("az oldalsáv menüpontjai a megfelelő oldalra visznek", async ({ page }) => {
        await page.goto("/fooldal.html");
        const pages = [
            ["Feladataim", /feladatok\.html/, "Feladataim"],
            ["Órarend", /orarend\.html/, "Órarend"],
            ["AI-kvíz", /kviz\.html/, "AI-kvíz"],
            ["Tanulási terv", /tanulasi-terv\.html/, "Tanulási terv"],
            ["Főoldal", /fooldal\.html/, null]
        ];
        for (const [label, url, heading] of pages) {
            await page.locator(".sidebar").getByRole("link", { name: label }).click();
            await expect(page).toHaveURL(url);
            await expect(page.locator(".sidebar a.active")).toHaveText(label);
            if (heading) await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
        }
    });

    test("az irányítópult statisztikái a feladatokból számolódnak", async ({ page }) => {
        await createTask(page, { title: "Kész feladat", status: "completed" });
        await createTask(page, { title: "Folyamatban lévő", status: "in-progress" });
        await createTask(page, { title: "Lejárt feladat", dueDate: isoDate(-3), priority: "High" });

        await page.goto("/fooldal.html");
        await expect(page.locator("#stat-total")).toHaveText("3");
        await expect(page.locator("#stat-progress")).toHaveText("1");
        await expect(page.locator("#stat-completed")).toHaveText("1");
        await expect(page.locator("#stat-overdue")).toHaveText("1");
        await expect(page.locator("#completion-rate")).toHaveText("33%");
        await expect(page.locator("#upcoming-list")).toContainText("Lejárt feladat");
        await expect(page.locator("#upcoming-list")).not.toContainText("Kész feladat");
    });

    test("ismeretlen címre a 404-es oldal jelenik meg", async ({ page }) => {
        const response = await page.goto("/nincs-ilyen-oldal.html");
        expect(response.status()).toBe(404);
        await expect(page.getByRole("heading", { name: "Az oldal nem található" })).toBeVisible();
        await page.getByRole("link", { name: "Főoldal" }).click();
        await expect(page).toHaveURL(/fooldal\.html/);
    });

    test("sötét téma be- és kikapcsolható, és megmarad újratöltés után", async ({ page }) => {
        await page.goto("/fooldal.html");
        await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
        await page.locator("#theme-toggle").click();
        await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
        await page.reload();
        await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
        await page.locator("#theme-toggle").click();
        await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    });
});
