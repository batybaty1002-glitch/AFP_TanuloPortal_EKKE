// @ts-check
const { test, expect } = require("@playwright/test");
const { registerAndLogin } = require("./helpers");

/** Dokumentum feltöltése közvetlenül az API-n keresztül (multipart). */
async function createDocument(page, { title, subjectName, noteContent, file } = {}) {
    const multipart = { title };
    if (subjectName) multipart.subjectName = subjectName;
    if (noteContent) multipart.noteContent = noteContent;
    if (file) multipart.file = file;
    const res = await page.request.post("/api/documents/upload", { multipart });
    if (!res.ok()) throw new Error(`Dokumentum létrehozása sikertelen: ${res.status()} ${await res.text()}`);
    return res.json();
}

const textFile = (name, content = "Normalizálás: 1NF, 2NF, 3NF") => ({
    name,
    mimeType: "text/plain",
    buffer: Buffer.from(content, "utf8")
});

test.describe("Dokumentumtár", () => {
    test.beforeEach(async ({ page }) => {
        await registerAndLogin(page);
    });

    test("az oldalsávból elérhető", async ({ page }) => {
        await page.goto("/fooldal.html");
        await page.locator(".sidebar").getByRole("link", { name: "Dokumentumtár" }).click();
        await expect(page).toHaveURL(/dokumentumok\.html/);
        await expect(page.locator(".sidebar a.active")).toHaveText("Dokumentumtár");
        await expect(page.getByRole("heading", { level: 2, name: "Dokumentumtár" })).toBeVisible();
    });

    test("üres lista üzenet, majd jegyzet felvétele fájl nélkül", async ({ page }) => {
        await page.goto("/dokumentumok.html");
        await expect(page.locator("#doc-list")).toContainText("Még nincs dokumentumod");

        await page.getByLabel("Cím *").fill("SQL jegyzet");
        await page.getByLabel("Tantárgy", { exact: true }).fill("Adatbázisok");
        await page.getByLabel("Jegyzet").fill("INNER, LEFT, RIGHT JOIN");
        await page.getByRole("button", { name: "Dokumentum mentése" }).click();

        const item = page.locator(".task-item", { hasText: "SQL jegyzet" });
        await expect(item).toBeVisible();
        await expect(item).toContainText("INNER, LEFT, RIGHT JOIN");
        await expect(item).toContainText("Adatbázisok");
        await expect(page.locator(".toast.success")).toContainText("feltöltése sikerült");
        await expect(page.locator("#doc-counter")).toHaveText("1 / 1 dokumentum");
        // az űrlap alapállapotba áll
        await expect(page.getByLabel("Cím *")).toHaveValue("");
    });

    test("fájl feltöltése és letöltése az eredeti néven", async ({ page }) => {
        await page.goto("/dokumentumok.html");
        await page.getByLabel("Cím *").fill("Előadás jegyzet");
        await page.locator("#doc-file").setInputFiles(textFile("eloadas.txt"));
        await expect(page.locator("#doc-file-name")).toContainText("eloadas.txt");
        await page.getByRole("button", { name: "Dokumentum mentése" }).click();

        const link = page.locator(".task-item", { hasText: "Előadás jegyzet" }).getByRole("link", { name: /eloadas\.txt/ });
        await expect(link).toBeVisible();

        const href = await link.getAttribute("href");
        const download = await page.request.get(/** @type {string} */ (href));
        expect(download.status()).toBe(200);
        expect(await download.text()).toBe("Normalizálás: 1NF, 2NF, 3NF");
        expect(download.headers()["content-disposition"]).toContain("eloadas.txt");
    });

    test("cím nélkül, illetve jegyzet és fájl nélkül nem lehet menteni", async ({ page }) => {
        await page.goto("/dokumentumok.html");
        await page.getByRole("button", { name: "Dokumentum mentése" }).click();
        await expect(page.locator("#doc-message")).toContainText("A cím megadása kötelező");

        await page.getByLabel("Cím *").fill("Üres dokumentum");
        await page.getByRole("button", { name: "Dokumentum mentése" }).click();
        await expect(page.locator("#doc-message")).toContainText("Adj meg jegyzetszöveget vagy tölts fel egy fájlt");
        await expect(page.locator("#doc-list")).toContainText("Még nincs dokumentumod");
    });

    test("nem támogatott fájltípust nem fogad el", async ({ page }) => {
        await page.goto("/dokumentumok.html");
        await page.locator("#doc-file").setInputFiles({ name: "program.exe", mimeType: "application/octet-stream", buffer: Buffer.from("MZ") });
        await expect(page.locator("#doc-message")).toContainText("Nem támogatott fájltípus (.exe)");
        await expect(page.locator("#doc-file-name")).toHaveText("");
    });

    test("dokumentum szerkesztése: a fájl nem cserélhető", async ({ page }) => {
        await createDocument(page, { title: "Régi cím", subjectName: "Matek", file: textFile("derivalas.txt") });
        await page.goto("/dokumentumok.html");

        await page.locator(".task-item", { hasText: "Régi cím" }).getByRole("button", { name: "Módosítás" }).click();
        await expect(page.locator("#doc-form-title")).toHaveText("Dokumentum szerkesztése");
        await expect(page.getByLabel("Cím *")).toHaveValue("Régi cím");
        await expect(page.locator("#doc-file-field")).toBeHidden();
        await expect(page.locator("#doc-edit-file-info")).toContainText("derivalas.txt");

        await page.getByLabel("Cím *").fill("Új cím");
        await page.getByLabel("Tantárgy", { exact: true }).fill("Analízis");
        await page.getByRole("button", { name: "Mentés" }).click();

        const item = page.locator(".task-item", { hasText: "Új cím" });
        await expect(item).toBeVisible();
        await expect(item).toContainText("Analízis");
        await expect(item).toContainText("derivalas.txt");
        await expect(page.locator(".task-item", { hasText: "Régi cím" })).toHaveCount(0);
        await expect(page.locator(".toast.success")).toContainText("módosítása sikerült");
    });

    test("keresés és tantárgyszűrő", async ({ page }) => {
        await createDocument(page, { title: "Deriválás", subjectName: "Matek", noteContent: "láncszabály" });
        await createDocument(page, { title: "Integrálás", subjectName: "Matek", noteContent: "parciális integrálás" });
        await createDocument(page, { title: "1848", subjectName: "Történelem", noteContent: "forradalom" });
        await page.goto("/dokumentumok.html");
        await expect(page.locator(".task-item")).toHaveCount(3);

        await page.locator("#doc-filter-subject").selectOption("Matek");
        await expect(page.locator(".task-item")).toHaveCount(2);
        await expect(page.locator("#doc-counter")).toHaveText("2 / 3 dokumentum");

        await page.locator("#doc-filter-search").fill("láncszabály");
        await expect(page.locator(".task-item")).toHaveCount(1);
        await expect(page.locator(".task-item")).toContainText("Deriválás");

        await page.locator("#doc-filter-subject").selectOption("Történelem");
        await expect(page.locator("#doc-list")).toContainText("Nincs a szűrésnek megfelelő dokumentum");
    });

    test("dokumentum törlése megerősítéssel, és a törlés megszakítható", async ({ page }) => {
        await createDocument(page, { title: "Megmaradó", noteContent: "x" });
        await createDocument(page, { title: "Törlendő", noteContent: "y" });
        await page.goto("/dokumentumok.html");

        page.once("dialog", dialog => dialog.dismiss());
        await page.locator(".task-item", { hasText: "Megmaradó" }).getByRole("button", { name: "Törlés" }).click();
        await expect(page.locator(".task-item", { hasText: "Megmaradó" })).toBeVisible();

        page.once("dialog", dialog => dialog.accept());
        await page.locator(".task-item", { hasText: "Törlendő" }).getByRole("button", { name: "Törlés" }).click();
        await expect(page.locator(".task-item", { hasText: "Törlendő" })).toHaveCount(0);
        await expect(page.locator(".toast.success")).toContainText("törlése sikerült");

        const docs = await (await page.request.get("/api/documents")).json();
        expect(docs.map(d => d.title)).toEqual(["Megmaradó"]);
    });

    test("a felhasználók csak a saját dokumentumaikat látják és tölthetik le", async ({ page, browser }) => {
        const secret = await createDocument(page, { title: "Titkos jegyzet A", file: textFile("titok.txt", "titkos") });

        const other = await browser.newContext();
        const otherPage = await other.newPage();
        await registerAndLogin(otherPage);
        await otherPage.goto("/dokumentumok.html");
        await expect(otherPage.locator("#doc-list")).toContainText("Még nincs dokumentumod");
        await expect(otherPage.locator("#doc-list")).not.toContainText("Titkos jegyzet A");

        const download = await otherPage.request.get(`/api/documents/${secret.id}/download`);
        expect(download.status()).toBe(404);
        await other.close();
    });

    test("XSS: a dokumentum címében lévő HTML szövegként jelenik meg", async ({ page }) => {
        await createDocument(page, { title: "<img src=x onerror=\"window.__xss=1\">Kód", noteContent: "x" });
        await page.goto("/dokumentumok.html");
        await expect(page.locator(".task-item")).toContainText("<img src=x");
        expect(await page.evaluate(() => window.__xss)).toBeUndefined();
    });
});
