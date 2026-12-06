// @ts-check
const { test, expect } = require("@playwright/test");
const { registerAndLogin } = require("./helpers");

/*
 * Az időzítő teljesen a böngészőben fut. A tesztek a Playwright óráját (page.clock) használják,
 * így a perceket nem kell kivárni: az idő tetszőlegesen előretekerhető.
 */

const MINUTE = 60_000;

/** Időtartamok beállítása és mentése az oldalsó űrlapon. */
async function saveSettings(page, { focus, short, long, sessions }) {
    if (focus !== undefined) await page.getByLabel("Tanulás (perc)").fill(String(focus));
    if (short !== undefined) await page.getByLabel("Rövid szünet (perc)").fill(String(short));
    if (long !== undefined) await page.getByLabel("Hosszú szünet (perc)").fill(String(long));
    if (sessions !== undefined) await page.getByLabel("Tanulási szakaszok száma hosszú szünet előtt").fill(String(sessions));
    await page.getByRole("button", { name: "Időtartamok mentése" }).click();
}

test.describe("Időzítő", () => {
    test.beforeEach(async ({ page }) => {
        await page.clock.install();
        await registerAndLogin(page);
        await page.goto("/timer.html");
        await expect(page.locator("#timer-time")).toHaveText("25:00");
    });

    test("az oldalsávból elérhető, alapállapotban 25 perces tanulással indul", async ({ page }) => {
        await expect(page.locator(".sidebar a.active")).toHaveText("Időzítő");
        await expect(page.locator("#timer-mode-label")).toHaveText("Tanulás");
        await expect(page.locator("#timer-sessions")).toHaveText("0 / 4");
        await expect(page.getByRole("button", { name: "Indítás", exact: true })).toBeEnabled();
    });

    test("visszaszámol, szüneteltethető és folytatható", async ({ page }) => {
        await page.getByRole("button", { name: "Indítás", exact: true }).click();
        await expect(page.locator("#timer-status")).toHaveText("Az időzítő fut.");

        await page.clock.fastForward(MINUTE);
        await expect(page.locator("#timer-time")).toHaveText("24:00");
        await expect(page).toHaveTitle(/24:00 – Tanulás/);

        await page.getByRole("button", { name: "Szüneteltetés" }).click();
        await expect(page.locator("#timer-status")).toHaveText("Az időzítő szünetel.");
        await page.clock.fastForward(5 * MINUTE);
        await expect(page.locator("#timer-time")).toHaveText("24:00"); // szünetben nem fogy az idő

        await page.getByRole("button", { name: "Folytatás" }).click();
        await page.clock.fastForward(30_000);
        await expect(page.locator("#timer-time")).toHaveText("23:30");
    });

    test("a visszaállítás a szakasz teljes idejére áll vissza", async ({ page }) => {
        await page.getByRole("button", { name: "Indítás", exact: true }).click();
        await page.clock.fastForward(3 * MINUTE);
        await expect(page.locator("#timer-time")).toHaveText("22:00");

        await page.getByRole("button", { name: "Visszaállítás" }).click();
        await expect(page.locator("#timer-time")).toHaveText("25:00");
        await expect(page.locator("#timer-status")).toHaveText("Az időzítő visszaállt.");
        await expect(page.getByRole("button", { name: "Indítás", exact: true })).toBeVisible();
    });

    test("a tanulási szakasz végén rövid szünetet ajánl fel", async ({ page }) => {
        await saveSettings(page, { focus: 1, short: 2 });
        await expect(page.locator("#timer-time")).toHaveText("01:00");

        await page.getByRole("button", { name: "Indítás", exact: true }).click();
        await page.clock.fastForward(MINUTE + 1000);

        await expect(page.locator("#timer-time")).toHaveText("00:00");
        await expect(page.locator("#timer-start")).toBeDisabled();
        await expect(page.locator("#timer-sessions")).toHaveText("1 / 4");
        await expect(page.locator(".toast")).toContainText("Tarts egy rövid szünetet!");

        await page.getByRole("button", { name: "Rövid szünet indítása" }).click();
        await expect(page.locator("#timer-mode-label")).toHaveText("Rövid szünet");
        await expect(page.locator("#timer-time")).toHaveText("02:00");
        await expect(page.getByRole("button", { name: "Rövid szünet", exact: true })).toHaveAttribute("aria-pressed", "true");
    });

    test("a beállított számú tanulási szakasz után hosszú szünet következik", async ({ page }) => {
        await saveSettings(page, { focus: 1, short: 1, long: 3, sessions: 2 });
        await expect(page.locator("#timer-sessions")).toHaveText("0 / 2");

        // 1. tanulás -> rövid szünet
        await page.getByRole("button", { name: "Indítás", exact: true }).click();
        await page.clock.fastForward(MINUTE + 1000);
        await page.getByRole("button", { name: "Rövid szünet indítása" }).click();

        // rövid szünet -> 2. tanulás
        await page.getByRole("button", { name: "Indítás", exact: true }).click();
        await page.clock.fastForward(MINUTE + 1000);
        await expect(page.locator(".toast").last()).toContainText("Kezdődhet a következő tanulási szakasz!");
        await page.getByRole("button", { name: "Következő tanulás" }).click();

        // 2. tanulás -> hosszú szünet
        await page.getByRole("button", { name: "Indítás", exact: true }).click();
        await page.clock.fastForward(MINUTE + 1000);
        await expect(page.locator("#timer-sessions")).toHaveText("2 / 2");
        await expect(page.locator(".toast").last()).toContainText("Tarts hosszabb szünetet!");

        await page.getByRole("button", { name: "Hosszú szünet indítása" }).click();
        await expect(page.locator("#timer-mode-label")).toHaveText("Hosszú szünet");
        await expect(page.locator("#timer-time")).toHaveText("03:00");
    });

    test("a mentett időtartamok újratöltés után is megmaradnak", async ({ page }) => {
        await saveSettings(page, { focus: 50, short: 10, long: 20, sessions: 3 });
        await expect(page.locator("#timer-settings-message")).toContainText("Az időtartamok mentése sikerült.");
        await expect(page.locator("#timer-time")).toHaveText("50:00");

        await page.reload();
        await expect(page.locator("#timer-time")).toHaveText("50:00");
        await expect(page.getByLabel("Rövid szünet (perc)")).toHaveValue("10");
        await expect(page.getByLabel("Hosszú szünet (perc)")).toHaveValue("20");
        await expect(page.locator("#timer-sessions")).toHaveText("0 / 3");
    });

    test("érvénytelen időtartam nem mentődik", async ({ page }) => {
        await saveSettings(page, { focus: 0 });
        const focusInput = page.getByLabel("Tanulás (perc)");
        expect(await focusInput.evaluate(el => /** @type {HTMLInputElement} */ (el).validity.valid)).toBe(false);
        await expect(page.locator("#timer-settings-message")).not.toContainText("mentése sikerült");
        await expect(page.locator("#timer-time")).toHaveText("25:00");

        await page.getByLabel("Tanulás (perc)").fill("91");
        await page.getByRole("button", { name: "Időtartamok mentése" }).click();
        await expect(page.locator("#timer-time")).toHaveText("25:00");
    });

    test("futó időzítő mellett a beállítás nem módosítható", async ({ page }) => {
        await page.getByRole("button", { name: "Indítás", exact: true }).click();
        await saveSettings(page, { focus: 10 });
        await expect(page.locator("#timer-settings-message")).toContainText("Előbb szüneteltesd az időzítőt");
        await page.clock.fastForward(MINUTE);
        await expect(page.locator("#timer-time")).toHaveText("24:00");
    });
});
