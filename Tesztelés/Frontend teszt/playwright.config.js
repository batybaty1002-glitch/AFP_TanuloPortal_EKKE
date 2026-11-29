// @ts-check
/**
 * Playwright konfiguráció a TanulóPortál E2E tesztjeihez.
 *
 * Két mód:
 *  - alapértelmezett ("dotnet"): a valódi ASP.NET Core backendet indítja el egy külön teszt-adatbázissal
 *  - TP_MODE=mock: egy Node.js-es mock szervert indít (nem kell hozzá .NET), a frontend gyors ellenőrzésére
 *
 * Az AI-végpontokat a tesztek mindkét módban a böngészőben elfogják (page.route), így nem kell Groq API-kulcs.
 */
const { defineConfig, devices } = require("@playwright/test");

const mode = process.env.TP_MODE || "dotnet";
const port = mode === "mock" ? 5198 : 5199;
const baseURL = `http://localhost:${port}`;

const webServer = mode === "mock"
    ? {
        command: "node mock-server.js",
        url: `${baseURL}/index.html`,
        env: { PORT: String(port) },
        reuseExistingServer: !process.env.CI,
        timeout: 30_000
    }
    : {
        command: `dotnet run --project ../../TanuloPortal.csproj --no-launch-profile --urls ${baseURL}`,
        url: `${baseURL}/index.html`,
        env: {
            ASPNETCORE_ENVIRONMENT: "Development",
            ConnectionStrings__DefaultConnection: "Data Source=e2e-test.db"
        },
        reuseExistingServer: !process.env.CI,
        timeout: 240_000
    };

module.exports = defineConfig({
    testDir: "./e2e",
    timeout: 30_000,
    expect: { timeout: 7_000 },
    fullyParallel: false,
    workers: 1,
    retries: process.env.CI ? 1 : 0,
    reporter: [["list"], ["html", { open: "never" }]],
    use: {
        baseURL,
        locale: "hu-HU",
        timezoneId: "Europe/Budapest",
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
        channel: process.env.TP_BROWSER_CHANNEL || undefined
    },
    projects: [
        { name: "asztali", use: { ...devices["Desktop Chrome"], channel: process.env.TP_BROWSER_CHANNEL || undefined }, testIgnore: /mobil\.spec\.js/ },
        { name: "mobil", use: { ...devices["Pixel 7"], channel: process.env.TP_BROWSER_CHANNEL || undefined }, testMatch: /mobil\.spec\.js/ }
    ],
    webServer
});
