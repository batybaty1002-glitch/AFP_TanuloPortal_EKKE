// @ts-check
const { test, expect } = require("@playwright/test");
const { registerAndLogin } = require("./helpers");

test.describe("Mobil nézet", () => {
    test("a menü a hamburger gombbal nyitható", async ({ page }) => {
        await registerAndLogin(page);
        await page.goto("/fooldal.html");

        const sidebar = page.locator("#sidebar");
        await expect(page.locator("#menu-toggle")).toBeVisible();
        await expect(sidebar).not.toBeInViewport();

        await page.locator("#menu-toggle").click();
        await expect(sidebar).toBeInViewport();

        await sidebar.getByRole("link", { name: "Feladataim" }).click();
        await expect(page).toHaveURL(/feladatok\.html/);
        await expect(page.getByLabel("Feladat címe *")).toBeVisible();
    });

    test("a bejelentkezési oldal mobilon is használható", async ({ page }) => {
        await page.goto("/bejelentkezes.html");
        await expect(page.getByRole("button", { name: "Bejelentkezés" })).toBeVisible();
        await expect(page.locator(".auth-aside")).toBeHidden();
    });
});
