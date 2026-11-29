// @ts-check
const { test, expect } = require("@playwright/test");
const { registerAndLogin, createTask, createLesson } = require("./helpers");

const PLAN = {
    summary: "Először a magas prioritású ZH-felkészülés, utána az esszé.",
    plan: [
        { order: 1, taskId: 1, taskTitle: "Adatbázis ZH", priority: "High", recommendedDay: "Hétfő", recommendedTimeSlot: "16:00 - 17:30", estimatedMinutes: 90, reason: "Közeli határidő." },
        { order: 2, taskId: 2, taskTitle: "Esszé", priority: "Normal", recommendedDay: "Kedd", recommendedTimeSlot: "18:00 - 19:00", estimatedMinutes: 60, reason: "Kevésbé sürgős." },
        { order: 3, taskId: 1, taskTitle: "Adatbázis ZH – ismétlés", priority: "High", recommendedDay: "Hétfő", recommendedTimeSlot: "19:00 - 19:30", estimatedMinutes: 30, reason: "Rögzítés." }
    ],
    tips: ["Használd a Pomodoro-technikát.", "Aludj eleget a ZH előtt."]
};

test.describe("Tanulási terv", () => {
    test.beforeEach(async ({ page }) => {
        await registerAndLogin(page);
    });

    test("terv generálása és megjelenítése napok szerint csoportosítva", async ({ page }) => {
        await createTask(page, { title: "Adatbázis ZH", priority: "High" });
        await createTask(page, { title: "Esszé" });
        await createLesson(page, { subjectName: "Matek", dayOfWeek: 1, startTime: "08:00", endTime: "09:40" });

        let sentBody = null;
        await page.route("**/api/ai/generate-study-plan", async route => {
            sentBody = route.request().postDataJSON();
            await route.fulfill({ json: PLAN });
        });

        await page.goto("/tanulasi-terv.html");
        await expect(page.locator("#open-tasks-info")).toContainText("2 nyitott feladatod és 1 órarendi órád");

        await page.getByLabel(/Mire fókuszáljon/).fill("ZH jövő héten");
        await page.getByRole("button", { name: "Tanulási terv készítése" }).click();

        expect(sentBody).toEqual({ focusNote: "ZH jövő héten", maxDays: 7, includeCompletedTasks: false });
        await expect(page.locator(".plan-summary")).toContainText("magas prioritású");
        await expect(page.locator(".plan-day")).toHaveCount(2);
        await expect(page.locator(".plan-day").first()).toContainText("Hétfő");
        await expect(page.locator(".plan-day").first()).toContainText("2 óra");
        await expect(page.locator(".plan-day").first().locator(".timeline li")).toHaveCount(2);
        await expect(page.locator(".tips-list li")).toHaveCount(2);
    });

    test("hiba esetén üzenet jelenik meg", async ({ page }) => {
        await page.route("**/api/ai/generate-study-plan", route => route.fulfill({
            status: 400,
            json: { message: "Nincs olyan feladatod, amiből tanulási tervet lehetne készíteni." }
        }));
        await page.goto("/tanulasi-terv.html");
        await page.getByRole("button", { name: "Tanulási terv készítése" }).click();
        await expect(page.locator("#plan-message")).toContainText("Nincs olyan feladatod");
        await expect(page.locator("#plan-result-card")).toBeHidden();
    });
});
