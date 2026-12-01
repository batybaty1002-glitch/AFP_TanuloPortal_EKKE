# Változásnapló – TanulóPortál

## 2.1 – projektátvizsgálás utáni javítások (2026. 12. 01.)

A 2.0 utáni teljes átnézés során talált hibák (BUG-33 – BUG-45) javítása. A részletek, a reprodukálás és az ellenőrző tesztek a [Bugriport](Bugriport.md) 3. szakaszában vannak.

**Teendők a frissítés után (csapatnak):** nincs teendő az adatbázissal. Az új migráció indításkor magától lefut; ha a régi adatbázisban két felhasználónév csak betűméretben tér el (pl. „Anna” és „anna”), a később regisztrált fiók neve `_azonosító` utótagot kap (pl. `anna_2`), és e-mail-címmel továbbra is be lehet vele lépni. A projektmappában maradt `e2e-test.db`, `e2e-test.db-shm`, `e2e-test.db-wal` fájl törölhető.

| Fájl | Változás | Hiba |
|---|---|---|
| `TanuloPortal.csproj` | `UglyToad.PdfPig 1.7.0-custom-5` → hivatalos `PdfPig 0.1.16`; az `OpenAI` és a `Microsoft.AspNetCore.OpenApi` csomag kikerült | BUG-35, BUG-42 |
| `Program.cs` | Nincs elnyomva a `PendingModelChangesWarning`; magyar validációs válasz (`Érvénytelen adatok.`, hibás JSON, hiányzó törzs) és a keretrendszer angol `[Required]` ellenőrzése kikapcsolva; `AddOpenApi`/`MapOpenApi` helyett csak Swagger; `UseRouting` a statikus fájlok után; 404-es kezelés (`MapFallback`): API-címre JSON, egyébként `404.html` | BUG-34, BUG-36, BUG-41, BUG-42 |
| `Controllers/AuthController.cs` | A felhasználónév egyezése regisztrációnál és belépésnél kis- és nagybetűtől független | BUG-33 |
| `Models/UserRegister.cs` | Az e-mail-cím a felülettel azonos szabállyal (`név@domain.tld`) | BUG-39 |
| `Models/TaskInput.cs` | `null` állapot és prioritás esetén alapérték; a határidő 2000 és 2100 közötti dátum (`IValidatableObject`) | BUG-36, BUG-40 |
| `Models/StudyPlan.cs` | A fókusz legfeljebb 500 karakter (szerveroldalon is) | BUG-37 |
| `Models/AiDtos.cs`, `Controllers/AiController.cs` | `null` téma esetén magyar üzenet („A téma megadása kötelező!”) | BUG-36 |
| `Services/AiService.cs` | A felhasználói szöveg elkülönítve, adatként kerül a promptba, a modell utasítást kap, hogy a benne lévő utasításokat ne hajtsa végre | BUG-37 |
| `Migrations/20261201120000_NormalizeUserData.cs` (+ `.Designer.cs`, új) | Kis- és nagybetűtől független egyedi index a felhasználónévre (az esetleges régi ütközések átnevezésével); `H:PP` időpontok `0H:PP` alakra | BUG-33, BUG-38 |
| `wwwroot/404.html` (új) | „Az oldal nem található” oldal, vissza a főoldalra / a nyitóoldalra | BUG-41 |
| `wwwroot/js/common.js`, `bejelentkezes.html`, `regisztracio.html` | A jelszó-megjelenítő ikonja (szem / áthúzott szem) és `aria-pressed` állapota vált | BUG-45 |
| `wwwroot/kviz.html` | A fájlfeltöltő felirata valódi `<label>` | BUG-45 |
| `wwwroot/orarend.html`, `css/style.css` | A színválasztó szerkezete letisztult (`.color-picker`) | BUG-45 |
| `wwwroot/feladatok.html` | A határidő mezőn `min` / `max` (2000–2100) | BUG-40 |
| `Tesztelés/Backend teszt/*Tests.cs` | 17 új teszteset (84 → 101), új `FallbackTests.cs`; PDF- és PPTX-kinyerés tesztje | BUG-33 – BUG-41 |
| `Tesztelés/Frontend teszt/e2e/auth.spec.js`, `navigation.spec.js` | 2 új E2E teszt (38 → 40): jelszó-megjelenítő, 404-es oldal | BUG-41, BUG-45 |
| `Tesztelés/Frontend teszt/mock-server.js` | A mock szerver szabályai a backenddel összhangban (magyar validáció, betűméret, határidő, fókusz, 404) | – |
| `Tesztelés/Frontend teszt/playwright.config.js` | Az E2E adatbázis futásonként új fájl a rendszer temp mappájában | BUG-43 |
| `Tesztelés/Frontend teszt/package-lock.json` (új) | A pontos csomagverziók rögzítése (`npm install` hozta létre) | – |
| `docs/*.md`, `README.md` | Bugriport 3. szakasz; a többi dokumentum és a tesztszámok frissítve; README: Node.js telepítése, PowerShell `ExecutionPolicy` hiba | BUG-44 |

---

## 2.0 – hibajavítás, befejezés, új felület (2026. 11. 27.)

**Dátum:** 2026. 11. 27.
**Kiinduló állapot:** a `main` ág (3 migráció, backend API-k nagyrészt készen, a frontend félkész)
**Cél:** a hibák kijavítása, a hiányzó funkciók befejezése, modern felület, automatizált tesztek, dokumentáció.

Ez a dokumentum **fájlonként** leírja, mi változott és miért. A hibák azonosítói (BUG-xx) a [Bugriport](Bugriport.md)-ra hivatkoznak. A 2.0-ban javított hibák a BUG-08 – BUG-32 azonosítót kapták, mert a bugriport elején a korábban, fejlesztés közben talált BUG-01 – BUG-07 áll.

---

## Tartalom

1. [Összefoglaló](#1-összefoglaló)
2. [Teendők a frissítés után (csapatnak)](#2-teendők-a-frissítés-után-csapatnak)
3. [Backend – konfiguráció](#3-backend--konfiguráció)
4. [Backend – modellek és adatbázis](#4-backend--modellek-és-adatbázis)
5. [Backend – controllerek](#5-backend--controllerek)
6. [Backend – szolgáltatások](#6-backend--szolgáltatások)
7. [Frontend](#7-frontend)
8. [Tesztelés mappa](#8-tesztelés-mappa)
9. [Dokumentáció](#9-dokumentáció)
10. [Fájllista](#10-fájllista)

---

## 1. Összefoglaló

| Terület | Előtte | Utána |
|---|---|---|
| Bejelentkezés | Csak egy üzenetet adott vissza, munkamenet nem jött létre | Cookie-alapú munkamenet, `[Authorize]` minden adatvégponton, `me` és `logout` végpont |
| Adatok | Mindenki mindenki adatait látta | Felhasználónként elkülönítve (`UserId`), más adataira 404 |
| Regisztráció | A gomb nem működött, nem volt validáció | Működik, szerver- és kliensoldali validációval |
| Feladatok | Alap CRUD, elírt prioritás | Határidő, keresés, szűrés, gyors „kész” jelölés, validáció |
| Órarend | Csak API | Teljes heti nézet, felvétel, szerkesztés, törlés, ütközésvizsgálat |
| AI-kvíz | Csak API, a felület nem működött | Témából és fájlból, kitöltés, kiértékelés, magyarázatok |
| Tanulási terv | Csak API, mindenki adataival | Saját oldal, csak a saját adatokkal, dátum- és határidő-tudatos |
| Felület | Formázatlan HTML, nem volt CSS | Modern, egységes design, sötét téma, mobilbarát |
| Tesztek | Nem volt | 84 backend tesztesettel + 17 frontend egységteszt + 38 böngészős E2E teszt |
| Dokumentáció | 1 soros README | README, változásnapló, bugriport, API- és tesztelési dokumentáció |

---

## 2. Teendők a frissítés után (csapatnak)

1. ✅ **Megtörtént (2026. 11. 29.):** `git rm --cached tanuloportal.db` – az adatbázisfájl nincs verziókövetésben (BUG-25). A többiek gépén a következő pullnál a fájl törlődik; az app induláskor automatikusan létrehoz egy új, üres adatbázist, tehát mindenkinek újra kell regisztrálnia.
2. **AI-kulcs beállítása** (mindenkinek, aki az AI-t használja):
   ```bash
   dotnet user-secrets set "GroqSettings:ApiKey" "gsk_..."
   ```
3. **Indítás:** `dotnet run`, majd `http://localhost:5024`. A migrációkat az app indításkor magától futtatja.
4. Ha valakinek a régi adatbázisával indításkor hiba van: törölje a `tanuloportal.db` fájlt, és indítsa újra.

---

## 3. Backend – konfiguráció

### `Program.cs` (átírva)
- **Törölve:** a projektsablon `weatherforecast` kódja és a második, elérhetetlen `app.Run()` (BUG-11).
- **Új:** cookie-alapú hitelesítés (`AddAuthentication().AddCookie(...)`):
  - cookie neve `TanuloPortal.Auth`, `HttpOnly`, `SameSite=Strict` (CSRF-védelem), 7 napos csúszó lejárat;
  - API-hívásnál nincs átirányítás a login oldalra, hanem **401 / 403** a válasz (`OnRedirectToLogin`, `OnRedirectToAccessDenied`).
- **Új:** `app.UseAuthentication()` és `app.UseAuthorization()` a pipeline-ban.
- **Új:** az AI-szolgáltatás typed HttpClientként kerül regisztrálásra (`AddHttpClient<IAiService, AiService>`), alapcímmel és 90 mp időkorláttal (BUG-18). A beállítások `IOptions<GroqSettings>`-ből jönnek.
- **Új:** induláskor `db.Database.Migrate()`, vagyis az adatbázis automatikusan létrejön és frissül.
- **Új:** `PendingModelChangesWarning` figyelmen kívül hagyása, hogy egy kisebb snapshot-eltérés ne állítsa le az appot (BUG-12).
- **Változás:** a Swagger és az OpenAPI csak fejlesztői módban érhető el (BUG-31).
- **Új:** `public partial class Program { }` a sor végén, a `WebApplicationFactory` alapú tesztekhez.

### `Properties/launchSettings.json` (új)
- A `dotnet run` **Development** módban indul a `http://localhost:5024` címen, és megnyitja a böngészőt (BUG-31).

### `TanuloPortal.csproj`
- `UserSecretsId`: így használható a `dotnet user-secrets` az API-kulcshoz.
- `DefaultItemExcludes` += `Tesztelés/**`: a tesztprojektek kódja nem fordul bele a webalkalmazásba. Ez kötelező, mert a `Tesztelés` mappa a projektmappán belül van.

### `appsettings.json`
- `GroqSettings:ApiKey` értéke `""` lett a félrevezető `"API_KEY"` helyett (BUG-19). A valódi kulcs helye a user-secrets.

### `.gitignore`
- Új kizárások: `*.db`, `*.db-shm`, `*.db-wal`, `.vs/`, `*.user`, `appsettings.Local.json`, `node_modules/`, `test-results/`, `playwright-report/` (BUG-25).

### `TanuloPortal.http`
- A nem létező `weatherforecast` helyett valódi példakérések: regisztráció, bejelentkezés, `me`, feladatok, órarend, AI-kvíz, kijelentkezés.

---

## 4. Backend – modellek és adatbázis

### `Models/TaskItem.cs`
- **Új mezők:** `DueDate` (határidő, `DateTime?`) és `UserId` (tulajdonos), BUG-15, BUG-32.
- XML-dokumentáció az engedélyezett `Status` / `Priority` értékekhez.

### `Models/TimeTableItem.cs`
- **Új mező:** `UserId`.
- A validációs attribútumok átkerültek a `TimeTableInput`-ba (a bemenetet az ellenőrzi). Az alapértelmezett szín `#6366F1` (a design főszíne).

### `Models/TaskInput.cs` (új)
- A kliens által küldhető feladatadatok: `Title`, `Description`, `Status`, `Priority`, `DueDate`.
- Validáció magyar üzenetekkel: kötelező cím (max. 200), leírás max. 2000, `Status` ∈ {planned, in-progress, completed}, `Priority` ∈ {Low, Normal, High}.
- Az `Id` és a `UserId` szándékosan **nincs** benne, így nincs overposting (BUG-16).

### `Models/TimeTableInput.cs` (új)
- A kliens által küldhető óraadatok, validációval: tantárgy kötelező, nap 1–7, időpont `ÓÓ:PP` regexszel, terem és oktató hosszkorláttal, szín `#RRGGBB`.

### `Models/UserRegister.cs`
- DataAnnotations: felhasználónév 3–30 karakter, engedélyezett karakterek; érvényes e-mail; jelszó legalább 6 karakter (BUG-14).

### `Models/UserLogin.cs`
- `[Required]` attribútumok magyar üzenettel. A `Username` mezőbe e-mail-cím is írható.

### `Models/GroqSettings.cs` (új)
- Az `appsettings` / user-secrets `GroqSettings` szekciójának típusos megfelelője (`ApiKey`, `Model`).

### `Models/AiDtos.cs`
- `QuizQuestionDto` új, opcionális mezője: `Explanation` (magyarázat a helyes válaszhoz).
- A `QuizRequest.QuestionCount` alapértéke 5.

### `Models/StudyPlan.cs`
- Nem változott.

### `Models/User.cs`
- Nem változott (formázás).

### `Data/AppDbContext.cs`
- Új `OnModelCreating`:
  - egyedi index a `Users.Username` és a `Users.Email` mezőn (BUG-30);
  - index a `Tasks.UserId` és a `TimetableItems.UserId` mezőn;
  - `TimeTableItem` → `ToTable("TimetableItems")`, mert a meglévő tábla ezen a néven jött létre (BUG-12).

### `Extensions/ClaimsPrincipalExtensions.cs` (új)
- `User.GetUserId()`: a bejelentkezett felhasználó azonosítója a cookie claimjéből.

### `Migrations/20261127120000_AddUserOwnership.cs` + `.Designer.cs` (új)
Lépések:
1. `Tasks.UserId` (INTEGER, NOT NULL, alapérték 0), `Tasks.DueDate` (TEXT, NULL), `TimetableItems.UserId`.
2. **Adatmentés:** a meglévő, gazdátlan feladatok és órák az **első regisztrált felhasználóhoz** kerülnek (`UPDATE … SET UserId = (SELECT MIN(Id) FROM Users)`), így nem vesznek el.
3. **Adatjavítás:** `UPDATE Tasks SET Priority = 'High' WHERE Priority = 'Hihg'` (BUG-10).
4. Indexek: `IX_Tasks_UserId`, `IX_TimetableItems_UserId`, egyedi `IX_Users_Email` és `IX_Users_Username`.
5. `Down()`: minden lépés visszavonható.

Az SQL-lépéseket régi adatokat tartalmazó SQLite adatbázison ellenőriztem.

### `Migrations/AppDbContextModelSnapshot.cs`
- Frissítve az új modellre, a helyes `TanuloPortal.Models.TimeTableItem` entitásnévvel (BUG-12).

---

## 5. Backend – controllerek

### `Controllers/AuthController.cs`
- **`POST register`:**
  - automatikus validáció (`UserRegister` attribútumok);
  - a felhasználónév levágott szóközökkel, az e-mail **kisbetűsítve** tárolódik;
  - külön hibaüzenet foglalt névre és foglalt e-mailre (**409 Conflict**, korábban 400);
  - `DbUpdateException` elkapása az egyedi index miatti versenyhelyzetre.
- **`POST login`:**
  - belépés **felhasználónévvel vagy e-mail-címmel**;
  - sikeres belépéskor cookie-s munkamenet indul (`SignInAsync`) a felhasználó azonosítójával, nevével és e-mail-címével;
  - ha a jelszó-hash formátuma elavult, újra-hash-elés (`SuccessRehashNeeded`);
  - a válasz a felhasználó adatait is tartalmazza;
  - a hibaválasz egységesen `{ message }` formátumú.
- **`POST logout`** (új): kilépteti a felhasználót.
- **`GET me`** (új, `[Authorize]`): a bejelentkezett felhasználó adatai. Ha a cookie egy már nem létező felhasználóra mutat, kilépteti és 401-et ad.

### `Controllers/TasksController.cs`
- `[Authorize]` az egész controlleren (BUG-13).
- Minden művelet csak a saját feladatokon dolgozik (`UserId` szűrés), más feladatára **404** (BUG-15).
- `POST` és `PUT` a `TaskInput`-ot fogadja; a szerver másolja át a mezőket, levágja a szóközöket, és beállítja az alapértékeket (BUG-16).
- **Új:** `GET /api/tasks/{id}`. A `CreatedAtAction` erre mutat, így a `Location` fejléc helyes (korábban a listára mutatott).
- **Rendezés:** előbb a nyitott feladatok, határidő szerint (a határidő nélküliek utánuk), a kész feladatok a végén.
- A `PUT` már nem `EntityState.Modified`-dal ment, hanem betölti a saját feladatot és módosítja; így a `DbUpdateConcurrencyException` ág sem kell.

### `Controllers/TimeTableController.cs`
- `[Authorize]` és felhasználónkénti szűrés.
- `TimeTableInput` bemenet.
- **Új ellenőrzések** (BUG-26):
  - a befejezés legyen a kezdés után (400);
  - ütközés a felhasználó ugyanazon a napján lévő óráival (409, az ütköző óra nevével és idejével). Szerkesztésnél az óra önmagával nem ütközik.
- **Új:** `GET /api/timetable/{id}`, erre mutat a `CreatedAtAction`.
- Üres terem vagy oktató `null`-ként tárolódik, hiányzó színnél az alapérték érvényes.

### `Controllers/AiController.cs`
- `[Authorize]`.
- Egységes hibakezelés (`RunAsync<T>`): az `AiServiceException` üzenete és státuszkódja megy a kliensnek, minden más kivételt a szerver **naplóz**, a kliens pedig általános üzenetet kap (BUG-17).
- `generate-quiz`: a téma hossza legfeljebb 200 karakter.
- `generate-quiz-from-file`:
  - legfeljebb **10 MB** (`RequestSizeLimit` és ellenőrzés);
  - sérült vagy jelszóval védett fájlnál érthető 400-as hibaüzenet;
  - a visszatérési típus `ActionResult<QuizResponse>` (Swaggerben is látszik).
- `generate-study-plan`: a bejelentkezett felhasználó azonosítóját adja át a szolgáltatásnak (BUG-29).

---

## 6. Backend – szolgáltatások

### `Services/AiService.cs` (átírva)
- Typed `HttpClient` (`IHttpClientFactory`), `IOptions<GroqSettings>`, `ILogger` (BUG-18).
- Egyetlen közös `SendChatAsync` metódus a korábbi két, szinte azonos (`SendGroqQuizRequestAsync`, `SendGroqStudyPlanRequestAsync`) helyett.
- **Hibakezelés** (BUG-19), mindegyik magyar `AiServiceException` üzenettel:
  - hiányzó vagy placeholder kulcs → 503 „nincs beállítva”;
  - 401/403 → „Érvénytelen Groq API-kulcs”;
  - 429 → „Túl sok AI-kérés”;
  - időtúllépés → 504;
  - hálózati hiba → 502;
  - a Groq nyers hibaválasza csak a szervernaplóba kerül.
- **Kvíz prompt:** pontosan 4 válaszlehetőség, változó helyes-válasz pozíció, egymondatos magyarázat.
- **Tanulási terv** (BUG-29, BUG-32):
  - csak a megadott felhasználó feladatai és órái kerülnek a promptba;
  - a prompt tartalmazza a mai dátumot és napot, valamint a feladatok határidejét;
  - ha nincs nyitott feladat, 400-as hibaüzenet jön, felesleges AI-hívás nélkül;
  - a „kész” állapot szűrése a valódi `completed` értékre javítva.

### `Services/AiResponseParser.cs` (új, BUG-21)
- `ExtractJson`: kiveszi a JSON objektumot a modell válaszából (akár ```json blokkból is).
- `ParseQuiz`: kiszűri a hiányos kérdéseket (üres kérdés, 2-nél kevesebb vagy üres opció, érvénytelen index), és a kért számra korlátoz. Ha nem marad kérdés, érthető hibát ad.
- `ParseStudyPlan`: kiszűri az üres elemeket, sorrendbe rakja és újraszámozza őket, a perceket 5–600 közé szorítja, az üres tippeket kidobja.
- Statikus, tiszta függvények, így egységtesztekkel ellenőrizhetők.

### `Services/AiServiceException.cs` (új)
- Felhasználónak szóló hibaüzenet + HTTP státuszkód.

### `Services/IAiService.cs`
- `GenerateStudyPlanAsync(int userId, StudyPlanRequest request)`: új `userId` paraméter.

### `Services/DocumentTextExtractor.cs`
- `.md` támogatás, és a támogatott kiterjesztések listája egy helyen (`SupportedExtensions`).
- A fájl memóriába másolása (kereshető stream a PDF/OpenXML olvasóknak).
- TXT: kódolás felismerése a BOM alapján.
- DOCX: bekezdésenkénti feldolgozás, a szavak nem folynak össze (BUG-20).

---

## 7. Frontend

A teljes frontend újraíródott. Keretrendszer és build lépés nincs, minden statikus fájl a `wwwroot`-ban van.

### Architektúra – a szkriptek betöltési sorrendje

| Fájl | Szerep |
|---|---|
| `js/utils.js` | **Tiszta**, DOM-független segédfüggvények (dátumok, validáció, szűrés, statisztika, kvízpontozás, terv-csoportosítás, HTML-escape). A böngészőben `window.TP`-n, Node.js-ben `module.exports`-on érhető el, így egységtesztelhető. |
| `js/common.js` | Böngészős közös rész: `apiRequest` (JSON-kezelés, 401-nél átirányítás a belépésre, magyar hibaüzenetek a validációs válaszokból is), `toast` értesítések, `showMessage`, `setLoading` (gomb spinnerrel), SVG-ikonkészlet, téma kezelése, jelszó megjelenítése. |
| `js/layout.js` | Az oldalkeret (oldalsáv a menüvel, felhasználó, téma- és kilépés gomb, mobil felső sáv) generálása. **Bejelentkezés-ellenőrzés** a szerver `GET /api/auth/me` végpontjával. A `TP.whenReady(user => …)` csak bejelentkezett felhasználónál indítja az oldal kódját. |
| oldal-szkript | `auth.js`, `dashboard.js`, `tasks.js`, `timetable.js`, `quiz.js`, `studyplan.js` |

Az oldalak a `<body>` attribútumaival jelzik a viselkedést: `data-requires-login="true"` (védett), `data-guest-only="true"` (bejelentkezettet továbbirányít), `data-landing="true"` (nyitóoldal).

**Biztonság:** minden felhasználói adat `escapeHtml`-en vagy `textContent`-en keresztül kerül az oldalra (XSS-védelem, E2E teszt ellenőrzi).

### `css/style.css` (új, BUG-24)
- Design tokenek (CSS változók): indigó–lila színátmenetes márkaszín, borostyán kiemelés, lekerekítések, árnyékok.
- **Sötét téma** (`[data-theme="dark"]`): a választás `localStorage`-ban marad meg, és a fejben lévő kis szkript már betöltéskor alkalmazza (nincs villanás).
- Komponensek: gombok, űrlapmezők, kártyák, jelvények (állapot, prioritás, lejárt), értesítések, haladásjelző, tabok, fájlfeltöltő zóna, kvízopciók (helyes/hibás), pontszám-gyűrű, idővonal, heti órarend-rács.
- **Reszponzív:** 860 px alatt az oldalsáv becsúszó menü lesz (hamburger gomb), a rácsok egy oszlopba rendeződnek.

### `img/favicon.svg` (új)
- Logó: diplomasapka színátmenetes háttéren. Ez a favicon és az oldalsáv logója is.

### `index.html` (új, BUG-22)
- Nyitóoldal: bemutatkozó szöveg, előnézeti kártya, négy funkciókártya. Vendégnek „Regisztráció / Bejelentkezés”, bejelentkezett felhasználónak „Irányítópult” gomb.

### `bejelentkezes.html` + `regisztracio.html` (újraírva)
- Kétoszlopos elrendezés: bal oldalt márkás panel a funkciókkal, jobb oldalt az űrlap. Mobilon csak az űrlap látszik.
- Jelszó megjelenítése gomb. Regisztrációnál jelszóerősség-jelző és jelszó-megerősítés.
- Siker után a belépés oldalra irányít, előre kitöltött felhasználónévvel és sikerüzenettel. Lejárt munkamenetnél tájékoztató üzenet jelenik meg.

### `js/auth.js` (újraírva, BUG-08)
- Bejelentkezés (felhasználónév vagy e-mail), regisztráció kliensoldali validációval (`TP.validateRegistration`) és jelszóerősséggel.

### `fooldal.html` + `js/dashboard.js` (újraírva)
- Napszaknak megfelelő üdvözlés névvel, gyorsgombok.
- Négy statisztika-kártya (összes, folyamatban, kész, lejárt), haladásjelző (kész %).
- „Mai óráid” (a mai nap órái időrendben) és „Közelgő feladatok” (határidő, majd prioritás szerint, lejárt jelöléssel).

### `feladatok.html` + `js/tasks.js` (újraírva)
- Űrlap: cím, leírás, állapot, prioritás (javított `High`, BUG-10), **határidő**.
- Lista: kör alakú „kész” gomb (egy kattintás), állapot- és prioritásjelvények, határidő emberi megfogalmazással („2 nap múlva”, „Tegnap járt le”, piros jelvény ha lejárt).
- **Keresés** (cím és leírás), **szűrés** állapot és prioritás szerint, számláló.
- Szerkesztés ugyanabban az űrlapban („Mégse” gombbal), törlés megerősítéssel, értesítések.

### `orarend.html` + `js/timetable.js` (új, BUG-23)
- Heti rács (H–P, illetve kapcsolóval H–V; ha van hétvégi óra, automatikusan bekapcsol), a mai nap kiemelve.
- Órák színes kártyákon (idő, tantárgy, terem, oktató). Kattintásra vagy Enterre szerkeszthetők.
- Űrlap: tantárgy, nap, kezdés, befejezés, terem, oktató, szín (8 előre megadott szín vagy egyéni).
- Kliensoldali időrend- és ütközésvizsgálat (`TP.validateTimeTableItem`), heti összesítő (órák száma, összes idő).

### `kviz.html` + `js/quiz.js` (új, BUG-09)
- Két tab: **Témából** (téma + kérdésszám) és **Tananyagból** (fájlválasztás kattintással vagy húzással, típus- és 10 MB-os méretellenőrzés).
- Töltés közben spinner és tájékoztató szöveg.
- Kérdések rádiógombokkal. Ha maradt megválaszolatlan kérdés, a kiértékelés előtt megerősítést kér.
- Kiértékelés: pontszám-gyűrű, „x / y helyes válasz”, biztató üzenet, a helyes válasz zölddel, a hibás pirossal, magyarázat kérdésenként, „Új kvíz” gomb.

### `tanulasi-terv.html` + `js/studyplan.js` (új, BUG-23)
- Tájékoztató arról, hány nyitott feladat és óra alapján készül a terv.
- Beállítások: fókusz szövegesen, időtáv csúszkával (1–30 nap), kész feladatok bevonása.
- Eredmény: stratégia-összefoglaló, napokra csoportosított idővonal (idősáv, becsült idő, prioritás, indoklás), napi összidő, tippek.

---

## 8. Tesztelés mappa

Részletek: [Tesztelési dokumentáció](Tesztelesi_dokumentacio.md)

### `Tesztelés/Backend teszt/` (xUnit, .NET 10)
| Fájl | Tartalom |
|---|---|
| `TanuloPortal.Tests.csproj` | xUnit, Microsoft.AspNetCore.Mvc.Testing, hivatkozás a fő projektre |
| `TestWebApplicationFactory.cs` | A valódi appot indítja memóriában, saját ideiglenes SQLite adatbázissal és hamis AI-val |
| `FakeAiService.cs` | Hamis AI: rögzíti a hívásokat, kérésre hibát dob |
| `TestHelpers.cs` | Regisztráció + belépés egy hívással, JSON-segédek |
| `AuthTests.cs` | 15 eset: regisztráció, validáció, ütközések, belépés névvel és e-maillel, cookie, `me`, kijelentkezés |
| `TasksTests.cs` | 17 eset: jogosultság, teljes CRUD, alapértékek, validáció, overposting, elkülönítés, rendezés |
| `TimeTableTests.cs` | 17 eset: CRUD, rendezés, napi szűrés, validáció, ütközés, szomszédos órák, elkülönítés |
| `AiControllerTests.cs` | 15 eset: jogosultság, validáció, hibakezelés, fájlfeltöltés, a tanulási terv a saját felhasználóval |
| `AiResponseParserTests.cs` | 13 eset: JSON kinyerés, hibás kérdések szűrése, korlátozás, terv újraszámozása |
| `DocumentTextExtractorTests.cs` | 7 eset: TXT/MD UTF-8, DOCX bekezdések, nem támogatott típusok |

### `Tesztelés/Frontend teszt/` (Node.js + Playwright)
| Fájl | Tartalom |
|---|---|
| `package.json` | npm szkriptek: `test:unit`, `test:e2e`, `test:e2e:mock` |
| `playwright.config.js` | Két mód: valódi .NET backend (alapértelmezett) vagy mock szerver; asztali és mobil profil |
| `mock-server.js` | Függőség nélküli Node.js szerver, amely memóriában utánozza az API-t, így a frontend .NET nélkül is kipróbálható |
| `unit/utils.test.js` | 17 egységteszt a `utils.js` függvényeire |
| `e2e/helpers.js` | Gyors regisztráció és belépés API-n keresztül, adatlétrehozó segédek |
| `e2e/auth.spec.js` | 9 teszt: nyitóoldal, regisztráció, belépés, validáció, védett oldalak, kijelentkezés |
| `e2e/navigation.spec.js` | 3 teszt: menü, irányítópult-statisztikák, sötét téma |
| `e2e/tasks.spec.js` | 10 teszt: felvétel, BUG-10 regresszió, szerkesztés, kész jelölés, szűrés, törlés, elkülönítés, XSS |
| `e2e/timetable.spec.js` | 6 teszt: felvétel, ütközés, időrend, szerkesztés, törlés, hétvége |
| `e2e/quiz.spec.js` | 6 teszt: témából, kiértékelés, megerősítés, hibaüzenet, fájlból, nem támogatott fájl |
| `e2e/studyplan.spec.js` | 2 teszt: terv megjelenítése napok szerint, hibaüzenet |
| `e2e/mobil.spec.js` | 2 teszt: hamburger menü, mobil belépés |

Az E2E tesztek az AI-válaszokat a böngészőben adják meg (`page.route`), így nem kell hozzájuk API-kulcs.

---

## 9. Dokumentáció

| Fájl | Tartalom |
|---|---|
| `README.md` (gyökér, új) | Projektleírás, funkciók, technológiák, telepítés, AI-beállítás, struktúra, tesztek, hibaelhárítás |
| `docs/README.md` | A dokumentumok jegyzéke |
| `docs/Valtozasnaplo.md` | Ez a dokumentum |
| `docs/Bugriport.md` | A 2.0-ban javított 25 hiba (BUG-08 – BUG-32) részletesen: reprodukálás, ok, javítás, ellenőrző teszt; előtte a fejlesztés közben talált BUG-01 – BUG-07 |
| `docs/API_dokumentacio.md` | Minden végpont, bemenet, szabály, válasz és hibakód |
| `docs/Tesztelesi_dokumentacio.md` | Tesztstratégia, futtatás, tesztesetek, eredmények |

---

## 10. Fájllista

**Új fájlok**
```
Properties/launchSettings.json
Extensions/ClaimsPrincipalExtensions.cs
Models/TaskInput.cs
Models/TimeTableInput.cs
Models/GroqSettings.cs
Services/AiResponseParser.cs
Services/AiServiceException.cs
Migrations/20261127120000_AddUserOwnership.cs
Migrations/20261127120000_AddUserOwnership.Designer.cs
wwwroot/index.html
wwwroot/orarend.html
wwwroot/tanulasi-terv.html
wwwroot/css/style.css
wwwroot/img/favicon.svg
wwwroot/js/utils.js
wwwroot/js/layout.js
wwwroot/js/dashboard.js
wwwroot/js/timetable.js
wwwroot/js/quiz.js
wwwroot/js/studyplan.js
Tesztelés/Backend teszt/*  (10 fájl)
Tesztelés/Frontend teszt/* (12 fájl)
README.md
docs/Valtozasnaplo.md
docs/Bugriport.md
docs/API_dokumentacio.md
docs/Tesztelesi_dokumentacio.md
```

**Módosított fájlok**
```
.gitignore
Program.cs
TanuloPortal.csproj
TanuloPortal.http
appsettings.json
Data/AppDbContext.cs
Models/TaskItem.cs, TimeTableItem.cs, User.cs, UserLogin.cs, UserRegister.cs, AiDtos.cs
Controllers/AuthController.cs, TasksController.cs, TimeTableController.cs, AiController.cs
Services/AiService.cs, IAiService.cs, DocumentTextExtractor.cs
Migrations/AppDbContextModelSnapshot.cs
wwwroot/bejelentkezes.html, regisztracio.html, fooldal.html, feladatok.html, kviz.html
wwwroot/js/auth.js, common.js, tasks.js
docs/README.md
```

**Törölve a verziókövetésből:** `tanuloportal.db` (`git rm --cached tanuloportal.db`, megtörtént)
