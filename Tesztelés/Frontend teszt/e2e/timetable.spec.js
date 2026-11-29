// @ts-check
const { test, expect } = require("@playwright/test");
const { registerAndLogin, createLesson } = require("./helpers");

test.describe("Órarend", () => {
    test.beforeEach(async ({ page }) => {
        await registerAndLogin(page);
    });

    test("új óra felvétele a megfelelő napra", async ({ page }) => {
        await page.goto("/orarend.html");
        await expect(page.locator("#week-summary")).toContainText("Még nincs órád");

        await page.getByLabel("Tantárgy *").fill("Adatbázisok");
        await page.getByLabel("Nap *").selectOption("2");
        await page.getByLabel("Kezdés *").fill("10:00");
        await page.getByLabel("Befejezés *").fill("11:40");
        await page.getByLabel("Terem").fill("A-101");
        await page.getByLabel("Oktató").fill("Dr. Kovács");
        await page.getByRole("button", { name: "Óra hozzáadása" }).click();

        const tuesday = page.locator('.day-col[data-day="2"]');
        await expect(tuesday.locator(".lesson")).toHaveCount(1);
        await expect(tuesday).toContainText("Adatbázisok");
        await expect(tuesday).toContainText("10:00–11:40");
        await expect(tuesday).toContainText("A-101 · Dr. Kovács");
        await expect(page.locator("#week-summary")).toContainText("1 óra hetente");
    });

    test("ütköző óra felvétele hibát jelez", async ({ page }) => {
        await createLesson(page, { subjectName: "Matek", dayOfWeek: 1, startTime: "08:00", endTime: "09:40" });
        await page.goto("/orarend.html");

        await page.getByLabel("Tantárgy *").fill("Fizika");
        await page.getByLabel("Nap *").selectOption("1");
        await page.getByLabel("Kezdés *").fill("09:00");
        await page.getByLabel("Befejezés *").fill("10:00");
        await page.getByRole("button", { name: "Óra hozzáadása" }).click();

        await expect(page.locator("#lesson-message")).toContainText("Ütközés");
        await expect(page.locator('.day-col[data-day="1"] .lesson')).toHaveCount(1);
    });

    test("a befejezésnek a kezdés után kell lennie", async ({ page }) => {
        await page.goto("/orarend.html");
        await page.getByLabel("Tantárgy *").fill("Rossz idő");
        await page.getByLabel("Kezdés *").fill("12:00");
        await page.getByLabel("Befejezés *").fill("11:00");
        await page.getByRole("button", { name: "Óra hozzáadása" }).click();
        await expect(page.locator("#lesson-message")).toContainText("kezdés után");
    });

    test("óra szerkesztése kattintással", async ({ page }) => {
        await createLesson(page, { subjectName: "Programozás", dayOfWeek: 3, startTime: "12:00", endTime: "13:40" });
        await page.goto("/orarend.html");

        await page.locator(".lesson", { hasText: "Programozás" }).click();
        await expect(page.locator("#lesson-form-title")).toHaveText("Óra szerkesztése");
        await page.getByLabel("Tantárgy *").fill("Programozás II");
        await page.getByLabel("Nap *").selectOption("4");
        await page.getByRole("button", { name: "Mentés" }).click();

        await expect(page.locator('.day-col[data-day="4"]')).toContainText("Programozás II");
        await expect(page.locator('.day-col[data-day="3"] .lesson')).toHaveCount(0);
    });

    test("óra törlése", async ({ page }) => {
        await createLesson(page, { subjectName: "Törlendő óra", dayOfWeek: 5, startTime: "14:00", endTime: "15:00" });
        await page.goto("/orarend.html");
        await page.locator(".lesson", { hasText: "Törlendő óra" }).click();
        page.once("dialog", dialog => dialog.accept());
        await page.getByRole("button", { name: "Törlés" }).click();
        await expect(page.locator(".lesson", { hasText: "Törlendő óra" })).toHaveCount(0);
    });

    test("hétvégi órák esetén a hétvége automatikusan látszik", async ({ page }) => {
        await createLesson(page, { subjectName: "Szombati labor", dayOfWeek: 6, startTime: "09:00", endTime: "12:00" });
        await page.goto("/orarend.html");
        await expect(page.locator("#show-weekend")).toBeChecked();
        await expect(page.locator('.day-col[data-day="6"]')).toContainText("Szombati labor");

        await page.locator("#show-weekend").uncheck();
        await expect(page.locator('.day-col[data-day="6"]')).toHaveCount(0);
    });
});
