// @ts-check
const { test, expect } = require("@playwright/test");
const { registerAndLogin } = require("./helpers");

const QUIZ = {
    questions: [
        { question: "Mit jelent az SQL rövidítés?", options: ["Structured Query Language", "Simple Query Logic", "System Quality List", "Sequential Query Loop"], correctAnswerIndex: 0, explanation: "Strukturált lekérdezőnyelv." },
        { question: "Melyik kulcsszóval kérdezünk le adatot?", options: ["INSERT", "SELECT", "DELETE", "UPDATE"], correctAnswerIndex: 1, explanation: "A SELECT a lekérdezés." },
        { question: "Melyik JOIN adja vissza csak az egyező sorokat?", options: ["LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "FULL JOIN"], correctAnswerIndex: 2 }
    ]
};

test.describe("AI-kvíz (az AI-választ a teszt adja, nem kell API-kulcs)", () => {
    test.beforeEach(async ({ page }) => {
        await registerAndLogin(page);
    });

    test("kvíz generálása témából, kitöltés és kiértékelés", async ({ page }) => {
        let sentBody = null;
        await page.route("**/api/ai/generate-quiz", async route => {
            sentBody = route.request().postDataJSON();
            await route.fulfill({ json: QUIZ });
        });

        await page.goto("/kviz.html");
        await page.getByLabel("Kvíz témája *").fill("SQL alapok");
        await page.getByLabel("Kérdések száma (1–10)").first().fill("3");
        await page.getByRole("button", { name: "Kvíz generálása", exact: true }).click();

        expect(sentBody).toEqual({ topic: "SQL alapok", questionCount: 3 });
        await expect(page.locator("#quiz-results-title")).toHaveText("Kvíz: SQL alapok");
        await expect(page.locator(".quiz-question")).toHaveCount(3);

        // 2 helyes, 1 rossz válasz
        await page.getByLabel("Structured Query Language").check();
        await page.getByLabel("SELECT").check();
        await page.getByLabel("LEFT JOIN").check();
        await page.getByRole("button", { name: "Kiértékelés" }).click();

        await expect(page.locator("#quiz-score")).toContainText("2 / 3 helyes válasz");
        await expect(page.locator("#quiz-score")).toContainText("67%");
        await expect(page.locator(".quiz-option.correct")).toHaveCount(3);
        await expect(page.locator(".quiz-option.wrong")).toHaveCount(1);
        await expect(page.locator(".quiz-question").nth(2)).toContainText("Helyes válasz: INNER JOIN");
        await expect(page.getByRole("button", { name: "Kiértékelés" })).toBeDisabled();
    });

    test("hiányzó válasz esetén megerősítést kér", async ({ page }) => {
        await page.route("**/api/ai/generate-quiz", route => route.fulfill({ json: QUIZ }));
        await page.goto("/kviz.html");
        await page.getByLabel("Kvíz témája *").fill("SQL");
        await page.getByRole("button", { name: "Kvíz generálása", exact: true }).click();
        await expect(page.locator(".quiz-question")).toHaveCount(3);

        let dialogText = "";
        page.once("dialog", dialog => { dialogText = dialog.message(); dialog.dismiss(); });
        await page.getByRole("button", { name: "Kiértékelés" }).click();
        expect(dialogText).toContain("3 kérdésre még nem válaszoltál");
        await expect(page.locator("#quiz-score")).toHaveCount(0);
    });

    test("üres téma esetén hibaüzenet, kérés nélkül", async ({ page }) => {
        let called = false;
        await page.route("**/api/ai/generate-quiz", route => { called = true; route.fulfill({ json: QUIZ }); });
        await page.goto("/kviz.html");
        await page.getByRole("button", { name: "Kvíz generálása", exact: true }).click();
        await expect(page.locator("#quiz-settings-message")).toContainText("A téma megadása kötelező");
        expect(called).toBe(false);
    });

    test("a szerver hibaüzenete megjelenik (pl. hiányzó API-kulcs)", async ({ page }) => {
        await page.route("**/api/ai/generate-quiz", route => route.fulfill({
            status: 503,
            json: { message: "Az AI szolgáltatás nincs beállítva: adj meg egy Groq API-kulcsot." }
        }));
        await page.goto("/kviz.html");
        await page.getByLabel("Kvíz témája *").fill("Bármi");
        await page.getByRole("button", { name: "Kvíz generálása", exact: true }).click();
        await expect(page.locator("#quiz-settings-message")).toContainText("nincs beállítva");
        await expect(page.locator("#quiz-results-card")).toBeHidden();
    });

    test("kvíz feltöltött tananyagból", async ({ page }) => {
        let contentType = "";
        await page.route("**/api/ai/generate-quiz-from-file", async route => {
            contentType = route.request().headers()["content-type"] || "";
            await route.fulfill({ json: { questions: QUIZ.questions.slice(0, 2) } });
        });

        await page.goto("/kviz.html");
        await page.getByRole("tab", { name: /Tananyagból/ }).click();
        await page.locator("#quiz-file").setInputFiles({
            name: "jegyzet.txt",
            mimeType: "text/plain",
            buffer: Buffer.from("Az SQL egy lekérdezőnyelv. A SELECT utasítással kérdezünk le adatokat.")
        });
        await expect(page.locator("#file-name")).toContainText("jegyzet.txt");
        await page.getByRole("button", { name: "Kvíz generálása a tananyagból" }).click();

        expect(contentType).toContain("multipart/form-data");
        await expect(page.locator("#quiz-results-title")).toHaveText("Kvíz: jegyzet.txt");
        await expect(page.locator(".quiz-question")).toHaveCount(2);
    });

    test("nem támogatott fájltípus elutasítása", async ({ page }) => {
        await page.goto("/kviz.html");
        await page.getByRole("tab", { name: /Tananyagból/ }).click();
        await page.locator("#quiz-file").setInputFiles({ name: "kep.png", mimeType: "image/png", buffer: Buffer.from([1, 2, 3]) });
        await expect(page.locator("#quiz-settings-message")).toContainText("Nem támogatott fájlformátum");
        await page.getByRole("button", { name: "Kvíz generálása a tananyagból" }).click();
        await expect(page.locator("#quiz-settings-message")).toContainText("Válassz ki egy tananyagfájlt");
    });
});
