# TanulóPortál – Rendszerterv

*Műszaki terv a tanulástámogató webalkalmazás rendszeréhez.*

<!-- kv -->
| **Projekt** | TanulóPortál webalkalmazás (AFP_TanuloPortal_EKKE) |
|---|---|
| **Dokumentumverzió** | 2.0 |
| **Első kiadás** | 2026. november 12. (1.0) |
| **Utolsó frissítés** | 2026. december 1. (2.0) |
| **Felhasználás** | Tantárgyi dokumentáció |
| **Csapatlétszám** | 4 |
| **Forráskód** | https://github.com/batybaty1002-glitch/AFP_TanuloPortal_EKKE |
| **Kapcsolódó dokumentumok** | Funkcionális specifikáció, Bugriport, Tesztelési dokumentáció, API dokumentáció, Változásnapló (mind a `docs` mappában) |

A dokumentum célja a TanulóPortál webalkalmazás működésének, felépítésének és ellenőrizhető követelményeinek részletes, beadásra kész leírása. A terv az ASP.NET Core backend (REST API, SQLite adatbázis, külső AI-szolgáltatás) és a HTML/CSS/JS frontend elkülönített, csapaton belüli fejlesztését alapozza meg.

**Dokumentumtörténet**

| Verzió | Dátum | Változás |
|---|---|---|
| 1.0 | 2026. 11. 12. | Első változat a kiinduló kódállapot alapján. |
| 2.0 | 2026. 12. 01. | Frissítés a 2.0-s kódhoz: cookie-alapú hitelesítés, felhasználónkénti adatok, határidő, órarend- és tanulásiterv-felület, új migráció, új végpontok, automatizált tesztek. Új ábrák: architektúra, ER-diagram, szekvenciadiagram. A 7.4 fejezet hiányosságai javítva. |
| 2.1 | 2026. 12. 01. | A projektátvizsgálás javításai (BUG-33 – BUG-45): kis- és nagybetűtől független felhasználónév, új adatjavító migráció, 404-es oldal, hivatalos PdfPig csomag, felesleges csomagok eltávolítva, szerveroldali korlátok (fókusz, határidő), tesztszámok frissítve. |

# 1. Projektcél és tervezési alapelvek

## 1.1 Célkitűzés

- A TanulóPortál egy böngészőben futó webalkalmazás, amely egy helyen segíti a hallgatók tanulását. Regisztráció és bejelentkezés után a hallgató tanulási feladatokat tervezhet és követhet nyomon (állapottal, prioritással, határidővel), kezelheti a heti órarendjét, mesterséges intelligenciával gyakorló kvízt készíthet egy témából vagy feltöltött tananyagból, és személyre szabott tanulási tervet kérhet. Az irányítópult statisztikákkal mutatja az előrehaladást.
- A rendszer oktatási projekt. A működő alkalmazás mellett értékelhető szempont a háromrétegű felépítés (frontend, REST API, adatbázis), az adatbázis-kezelés Entity Framework Core migrációkkal, egy külső AI API (Groq) integrációja, valamint az automatizált tesztelés.
- A projekt hatóköre tudatosan egyszerű: nincs szerepkör-kezelés (tanár/admin), és a kvízeredmények tartós mentése sem része a jelenlegi verziónak.

## 1.2 Tervezési alapelvek

- A **backend** felelős az adatok validálásáért, a jelszavak biztonságos tárolásáért, a hitelesítésért és a jogosultság-ellenőrzésért, az adatbázis-műveletekért és az AI-szolgáltatás hívásáért.
- A **frontend** kizárólag a megjelenítésért és a felhasználói interakcióért felel. Külön frontend-keretrendszer vagy build-lépés nincs (natív HTML, CSS és JavaScript).
- A frontend és a backend **JSON alapú REST végpontokon** kommunikál. A végpontok fejlesztői módban a Swagger felületen kipróbálhatók, így a két terület egymástól függetlenül fejleszthető és tesztelhető.
- Ugyanaz az alkalmazás szolgálja ki a statikus oldalakat és az API-t (azonos origin), ezért a munkamenet egyszerű, `HttpOnly` cookie-val kezelhető.
- **Minden felhasználói adat a tulajdonosához kötött** (`UserId`). A szerver minden lekérdezést a bejelentkezett felhasználóra szűr.
- A kliens által küldött adatokat **külön bemeneti osztályok** (DTO-k) fogadják, így a kliens nem írhatja át az azonosítót vagy a tulajdonost.
- Az AI-hívás egy külön szolgáltatásrétegben él (`IAiService` / `AiService`), a modell válaszát pedig egy önálló, tesztelhető feldolgozó (`AiResponseParser`) ellenőrzi.
- Az AI API-kulcsa **nem a forráskódban és nem a repóban** van: a fejlesztők a `dotnet user-secrets` tárolóban adják meg (`GroqSettings:ApiKey`).

## 1.3 Hatókör

| Hatókörben | Hatókörön kívül |
|---|---|
| Regisztráció, bejelentkezés felhasználónévvel vagy e-mail-címmel, cookie-alapú munkamenet, kijelentkezés | Tanári / adminisztrátori szerepkör, jogosultsági szintek |
| Tanulási feladatok létrehozása, listázása, módosítása, törlése; állapot, prioritás, határidő; keresés és szűrés | Feladatok megosztása más felhasználókkal, e-mail vagy push emlékeztetők |
| Heti órarend grafikus nézete, órák felvétele, szerkesztése, törlése, ütközésvizsgálat | Integráció külső naptárral (Google Naptár, iCal, Neptun) |
| AI-kvíz generálása témából vagy feltöltött tananyagból (.pdf, .pptx, .docx, .txt, .md), kitöltés és kiértékelés | Kvízeredmények, előzmények és statisztikák tartós mentése |
| AI-alapú tanulási terv a feladatok és az órarend alapján | Képalapú (szkennelt) dokumentumok szövegfelismerése (OCR) |
| Irányítópult statisztikákkal, sötét téma, reszponzív (mobilbarát) felület | Mobil natív alkalmazás, valós idejű többfelhasználós funkciók |
| Swagger / OpenAPI dokumentáció, automatizált tesztek | Jelszó-visszaállítás e-mailben |

# 2. Felhasználók és rendszerkörnyezet

## 2.1 Szerepkörök

| Szerepkör | Cél | Hozzáférés |
|---|---|---|
| Névtelen látogató | Ismerkedés, regisztráció vagy bejelentkezés | Nyitóoldal, regisztrációs és bejelentkezési oldal; `POST /api/auth/register`, `POST /api/auth/login` |
| Bejelentkezett hallgató | Tanulás tervezése, feladatok és órarend kezelése, kvíz és tanulási terv készítése | Minden oldal (főoldal, feladatok, órarend, AI-kvíz, tanulási terv) és minden `[Authorize]` végpont, **kizárólag a saját adataival** |
| Groq AI szolgáltatás (külső rendszer) | Kvízkérdések és tanulási terv generálása JSON formátumban | Kizárólag a backend éri el, API-kulccsal; a böngészőből nem hívható közvetlenül |

## 2.2 Futási környezet

- **Kliens:** modern böngésző (Chrome, Firefox, Edge), JavaScript és fetch API támogatással, engedélyezett cookie-kkal.
- **Szerver:** .NET 10 alapú ASP.NET Core alkalmazás. A `Properties/launchSettings.json` szerint a `dotnet run` fejlesztői (Development) módban, a `http://localhost:5024` címen indul.
- **Adatbázis:** SQLite fájl (`tanuloportal.db`) a projektmappában. Az alkalmazás induláskor automatikusan létrehozza, és a legfrissebb migrációra frissíti (`Database.Migrate()`). A fájl nincs verziókövetésben (`.gitignore`), minden fejlesztőnek saját példánya van.
- **Külső szolgáltatás:** Groq API (`https://api.groq.com/openai/v1/`), modell: `openai/gpt-oss-120b`. Működéséhez internetkapcsolat és érvényes API-kulcs szükséges. Kulcs nélkül az alkalmazás elindul, csak az AI-funkciók adnak hibaüzenetet.
- **Fejlesztőeszközök:** Visual Studio / VS Code, .NET 10 SDK, Entity Framework Core eszközök (`dotnet-ef`, csak új migráció készítéséhez). A frontend tesztekhez Node.js 18+ szükséges.
- **Verziókezelés:** Git és GitHub. A dokumentumok a `docs` mappában, a tesztek a `Tesztelés` mappában találhatók.

## 2.3 Minőségi célok

| Terület | Mérhető cél |
|---|---|
| Használhatóság | A fő műveletek (feladat felvétele, kész jelölése, módosítása, törlése; óra felvétele) egy űrlapból vagy egy kattintással elérhetők. Minden művelet után egyértelmű siker- vagy hibaüzenet jelenik meg. A felület 390 px szélességű mobilnézetben is használható. |
| Megbízhatóság | Érvénytelen kérés (hiányzó vagy hibás mező, tartományon kívüli érték, nem támogatott fájl, foglalt név, órarendi ütközés) nem módosítja az adatokat, és a felhasználó érthető magyar hibaüzenetet kap. |
| Biztonság | Hash-elt jelszavak (`PasswordHasher`), `HttpOnly` + `SameSite=Strict` munkamenet-cookie, `[Authorize]` minden adatvégponton, felhasználónkénti adatelkülönítés, XSS-védelem a felületen, a belső hibarészletek nem jutnak ki a kliensre, API-kulcs a user-secrets tárolóban. |
| Teljesítmény | Az AI-t nem érintő API-hívások válaszideje localhoston 200 ms alatt marad. Az AI-hívások ideje a külső szolgáltatástól függ (időkorlát: 90 mp), ezért a felület töltésjelzőt mutat. |
| Karbantarthatóság | A vezérlők, modellek, adatréteg, szolgáltatások és a frontend modulok külön mappában, külön felelősséggel élnek. A közös kliensoldali logika egy helyen van (`utils.js`, `common.js`, `layout.js`). |
| Tesztelhetőség | 101 backend teszteset (xUnit), 17 frontend egységteszt és 40 böngészős E2E teszt. Az AI-szolgáltatás interfész mögött van, a tesztek hamis implementációval futnak. |
| Bővíthetőség | Új funkció (pl. kvízeredmények mentése vagy szerepkörök) új modell, migráció és vezérlő hozzáadásával megvalósítható a meglévő szerkezet átírása nélkül. |

# 3. Rendszerarchitektúra és technológiai stack

A felhasználó a böngészőben megjelenő HTML oldalakat használja, amelyeket ugyanaz az ASP.NET Core alkalmazás szolgál ki statikus fájlként. A JavaScript-modulok JSON (fájlfeltöltésnél multipart) kéréseket küldenek az `/api/...` végpontokra, a böngésző automatikusan mellékeli a munkamenet-cookie-t. A hitelesítési middleware ellenőrzi a cookie-t, a vezérlők pedig az Entity Framework Core-on keresztül olvasnak és írnak a SQLite adatbázisban. AI-funkciónál a vezérlő az `AiService`-t hívja: ez promptot készít, elküldi a Groq API-nak, a választ az `AiResponseParser` ellenőrzi és alakítja át, majd az eredmény visszakerül a frontendhez.

![Ábra – A rendszer architektúrája (rétegek és kommunikáció)](kepek/architektura.png "width=11")

## 3.1 Technológiai döntések

| Technológia | Feladat | Indoklás |
|---|---|---|
| C# / ASP.NET Core (.NET 10) | Backend, REST API, statikus fájlok kiszolgálása | Erősen típusos, jól strukturálható vezérlő–modell–szolgáltatás felépítés, beépített DI, validáció és hitelesítés |
| Entity Framework Core 10 + SQLite | Adatelérés, migrációk | Nem kell külön adatbázis-szerver, a séma migrációkkal verziókezelt, az adatbázis egyetlen fájl |
| ASP.NET Core Cookie Authentication | Munkamenet, `[Authorize]` | Beépített, biztonságos (`HttpOnly`, `SameSite`) megoldás; azonos originnél egyszerűbb a JWT-nél |
| ASP.NET Identity `PasswordHasher` | Jelszó hash-elés és ellenőrzés | Bevált, sózott hash-algoritmus, saját kriptográfia írása nélkül |
| `IHttpClientFactory` (typed client) | HTTP-hívások a Groq felé | Helyes `HttpClient`-életciklus, központi alapcím és időkorlát |
| Swashbuckle (Swagger) | API-dokumentáció (OpenAPI) és kipróbálás, csak fejlesztői módban | A végpontok a böngészőből tesztelhetők, segíti a frontend és a backend egyeztetését |
| Groq API (`openai/gpt-oss-120b`) | Kvízkérdések és tanulási terv generálása | Gyors, OpenAI-kompatibilis API, JSON-kimenet kérhető (`response_format: json_object`), ingyenes fejlesztői keret |
| PdfPig | Szövegkinyerés PDF-ből | Tisztán .NET-es, nyílt forrású könyvtár (hivatalos stabil kiadás), külső eszköz nélkül |
| DocumentFormat.OpenXml | Szövegkinyerés .docx és .pptx fájlból | A Microsoft hivatalos Open XML SDK-ja |
| HTML5 / CSS3 / JavaScript (fetch) | Felület, űrlapok, API-hívások | Natív böngészőtámogatás, nincs szükség build-eszközre vagy keretrendszerre |
| xUnit + WebApplicationFactory | Backend integrációs és egységtesztek | A valódi alkalmazás memóriában, saját teszt-adatbázissal fut |
| Node.js test runner + Playwright | Frontend egység- és E2E tesztek | Valódi böngészőben ellenőrzi a felhasználói folyamatokat |
| Git / GitHub | Verziókezelés, csapatmunka | Közös repó, a dokumentumok a `docs` mappában követhetők |

Megjegyzés: a Groq-hívás közvetlenül `HttpClient`-tel történik, külön AI-csomag nélkül. A korábban felvett, de nem használt `OpenAI` és `Microsoft.AspNetCore.OpenApi` csomag a 2.1-ben kikerült a projektből (BUG-42).

## 3.2 Telepítés és futtatás

1. A GitHub repó letöltése: `git clone https://github.com/batybaty1002-glitch/AFP_TanuloPortal_EKKE.git`
2. A Groq API-kulcs megadása a projektmappában: `dotnet user-secrets set "GroqSettings:ApiKey" "<kulcs>"` (csak az AI-funkciókhoz szükséges).
3. Az alkalmazás indítása: `dotnet run`. Az adatbázis első indításkor automatikusan létrejön, illetve frissül, külön `dotnet ef database update` nem kell.
4. A böngészőben a `http://localhost:5024` cím megnyitása (a böngésző automatikusan megnyílik).

Ha a régi adatbázissal migrációs hiba lép fel, a `tanuloportal.db` törlése után az alkalmazás új, üres adatbázist hoz létre.

## 3.3 Projektstruktúra

```
AFP_TanuloPortal_EKKE/
├── Controllers/        AuthController, TasksController, TimeTableController, AiController
├── Data/               AppDbContext
├── Extensions/         ClaimsPrincipalExtensions (bejelentkezett felhasználó azonosítója)
├── Migrations/         5 EF Core migráció + modell-snapshot
├── Models/             entitások (User, TaskItem, TimeTableItem) és DTO-k
├── Services/           AiService, AiResponseParser, AiServiceException, DocumentTextExtractor
├── Properties/         launchSettings.json
├── wwwroot/            HTML oldalak (köztük a 404.html), css/style.css, js/*.js, img/favicon.svg
├── Tesztelés/          Backend teszt (xUnit), Frontend teszt (Node.js + Playwright)
├── docs/               dokumentáció és ábrák (kepek/)
└── Program.cs          szolgáltatások és middleware beállítása
```

# 4. Adatmodell és állapotkezelés

## 4.1 Adatbázis-entitások

Az `AppDbContext` három táblát kezel. A feladatok és az órarendi elemek a `UserId` mezőn keresztül tartoznak a felhasználóhoz (1 : N kapcsolat). A kapcsolat logikai: a mező indexelt, és a szerver minden lekérdezést erre szűr, de adatbázis-szintű idegenkulcs-kényszer nincs (ld. 7.4).

![Ábra – Az adatbázis ER-diagramja](kepek/er-diagram.png)

| Entitás / tábla | Mező | Leírás |
|---|---|---|
| User (`Users`) | Id | Egyedi azonosító (INTEGER, elsődleges kulcs) |
| | Username | Felhasználónév, 3–30 karakter (`A–Z`, `a–z`, `0–9`, `.`, `-`, `_`); **egyedi index**, kis- és nagybetűtől függetlenül is (`lower(Username)`) |
| | Email | E-mail-cím kisbetűsítve tárolva, max. 100 karakter; **egyedi index** |
| | PasswordHash | A jelszó hash-e (az egyszerű szöveges jelszó nem tárolódik) |
| TaskItem (`Tasks`) | Id | Egyedi azonosító |
| | Title | A feladat címe (kötelező, max. 200 karakter) |
| | Description | A feladat leírása (max. 2000 karakter, alapérték: üres) |
| | Status | Állapot: `planned` (Tervezett, alapérték) / `in-progress` (Folyamatban) / `completed` (Kész) |
| | Priority | Prioritás: `Low` / `Normal` (alapérték) / `High` |
| | DueDate | Határidő (dátum, opcionális, 2000 és 2100 között) |
| | UserId | A tulajdonos azonosítója (indexelt) |
| TimeTableItem (`TimetableItems`) | Id | Egyedi azonosító |
| | SubjectName | Tantárgy neve (kötelező, max. 100 karakter) |
| | DayOfWeek | A nap sorszáma: 1 (hétfő) – 7 (vasárnap) |
| | StartTime / EndTime | Kezdés és befejezés `ÓÓ:PP` formátumban; a befejezés a kezdés után |
| | Room / Teacher | Terem (max. 50) és oktató (max. 100), opcionális |
| | Color | Megjelenítési szín `#RRGGBB` formátumban, alapérték: `#6366F1` |
| | UserId | A tulajdonos azonosítója (indexelt) |

## 4.2 Migrációk

| Migráció | Tartalom |
|---|---|
| `20261027182525_InitialCreate` | `Tasks` tábla |
| `20261102142250_AddUserEntity` | `Users` tábla |
| `20261125102831_AddTimeTableItems` | `TimetableItems` tábla |
| `20261127120000_AddUserOwnership` | `UserId` a `Tasks` és `TimetableItems` táblákba, `DueDate` a feladatokhoz, egyedi indexek a `Users.Username` és `Users.Email` mezőn. A korábbi, gazdátlan adatok az első felhasználóhoz kerülnek, a hibás `Hihg` prioritás `High`-ra javul. |
| `20261201120000_NormalizeUserData` | Kis- és nagybetűtől független egyedi index a felhasználónévre (`IX_Users_Username_NoCase`). Ha egy régi adatbázisban két név csak betűméretben tér el, a későbbi fiók neve `_Id` utótagot kap. A régi `H:PP` alakú órarendi időpontok `0H:PP` alakra egészülnek ki. A modellt nem változtatja (csak adat és index). |

## 4.3 Tárolási stratégia

- A tartós adatok (felhasználók, feladatok, órarend) a SQLite fájlban vannak, és az alkalmazás újraindítása után is megmaradnak.
- A generált kvíz és tanulási terv **nem kerül adatbázisba**: a backend a válaszban küldi vissza, a böngésző megjeleníti, és az oldal elhagyásával elvész.
- A feltöltött tananyagot a szerver csak a kérés idejére, memóriában dolgozza fel, lemezre nem menti.
- A **munkamenet** a `TanuloPortal.Auth` nevű `HttpOnly` cookie-ban van, amelyet a JavaScript nem tud kiolvasni. Lejárata 7 nap, használat közben megújul. A felhasználó adatait a felület a `GET /api/auth/me` végponttól kérdezi le.
- A téma (világos/sötét) beállítása a böngésző `localStorage`-ában marad meg.

## 4.4 Adatátviteli objektumok (DTO-k)

| Típus | Tartalom |
|---|---|
| UserRegister | Username, Email (`név@domain.tld` formátum), Password (validációs attribútumokkal) |
| UserLogin | Username (felhasználónév vagy e-mail), Password |
| TaskInput | Title, Description, Status, Priority (hiányzó vagy `null` érték esetén alapérték), DueDate (2000–2100), Id és UserId nélkül |
| TimeTableInput | SubjectName, DayOfWeek, StartTime, EndTime, Room, Teacher, Color |
| QuizRequest | Topic (a kvíz témája), QuestionCount (kérdések száma, alapérték: 5) |
| QuizQuestionDto | Question, Options (válaszlehetőségek), CorrectAnswerIndex (0-tól), Explanation (magyarázat, opcionális) |
| QuizResponse | Questions: QuizQuestionDto lista |
| StudyPlanRequest | FocusNote (fókusz, max. 500 karakter), IncludeCompletedTasks (alapérték: false), MaxDays (1–30, alapérték: 7) |
| StudyPlanItem | Order, TaskId, TaskTitle, Priority, RecommendedDay, RecommendedTimeSlot, EstimatedMinutes, Reason |
| StudyPlanResponse | Summary, Plan (StudyPlanItem lista), Tips (tippek) |
| GroqSettings | ApiKey, Model (konfigurációs szekció) |

# 5. Komponens- és szolgáltatástervezés

## 5.1 Modulok felelőssége

| Fájl / modul | Felelősség | Fő elemek |
|---|---|---|
| `Program.cs` | Alkalmazás indítása, szolgáltatások és middleware | DbContext (SQLite), cookie-hitelesítés, typed HttpClient az AI-hoz, automatikus migráció, magyar validációs válasz, Swagger (csak fejlesztői módban), statikus fájlok, 404-es kezelés (oldal / JSON) |
| `Controllers/AuthController.cs` | Regisztráció, bejelentkezés, munkamenet | register, login, logout, me; `PasswordHasher<User>`, `SignInAsync` |
| `Controllers/TasksController.cs` | Feladatok CRUD a saját adatokon | GET (lista, egy elem), POST, PUT, DELETE; `TaskInput` |
| `Controllers/TimeTableController.cs` | Órarend CRUD, ütközésvizsgálat | GET (lista, nap, egy elem), POST, PUT, DELETE; `TimeTableInput` |
| `Controllers/AiController.cs` | AI-végpontok, bemenet-ellenőrzés, egységes hibakezelés | generate-quiz, generate-quiz-from-file, generate-study-plan |
| `Services/AiService.cs` | Prompt összeállítása, Groq API hívása | GenerateQuizAsync, GenerateQuizFromTextAsync (max. 15 000 karakter), GenerateStudyPlanAsync (csak a saját adatok, mai dátum, határidők) |
| `Services/AiResponseParser.cs` | Az AI válaszának ellenőrzése és átalakítása | ExtractJson, ParseQuiz (hibás kérdések kiszűrése), ParseStudyPlan (újraszámozás, időkorlátok) |
| `Services/AiServiceException.cs` | Felhasználónak szóló hiba státuszkóddal | 400 / 429 / 502 / 503 / 504 |
| `Services/DocumentTextExtractor.cs` | Szöveg kinyerése feltöltött fájlból | PDF, PPTX, DOCX (bekezdésenként), TXT/MD |
| `Data/AppDbContext.cs`, `Migrations/` | Adatelérés és séma | DbSet: Tasks, Users, TimeTableItems; indexek |
| `Extensions/ClaimsPrincipalExtensions.cs` | A bejelentkezett felhasználó azonosítója | `User.GetUserId()` |
| `wwwroot/*.html` | Oldalak | index, bejelentkezes, regisztracio, fooldal, feladatok, orarend, kviz, tanulasi-terv |
| `wwwroot/css/style.css` | Megjelenés | Világos/sötét téma, reszponzív elrendezés, komponensek |
| `wwwroot/js/utils.js` | Tiszta segédfüggvények (egységtesztelhető) | dátum, validáció, szűrés, statisztika, kvízpontozás, HTML-escape |
| `wwwroot/js/common.js` | Közös kliensoldali segédek | apiRequest (401 → belépés), toast, showMessage, setLoading, ikonok |
| `wwwroot/js/layout.js` | Oldalkeret és oldalvédelem | oldalsáv, `GET /api/auth/me` ellenőrzés, `TP.whenReady`, téma, kijelentkezés |
| `wwwroot/js/auth.js` | Bejelentkezés és regisztráció | űrlapok, kliensoldali validáció, jelszóerősség |
| `wwwroot/js/dashboard.js`, `tasks.js`, `timetable.js`, `quiz.js`, `studyplan.js` | Oldalspecifikus logika | irányítópult, feladatok, órarend, kvíz, tanulási terv |

## 5.2 API végpontok

Részletes leírás: `docs/API_dokumentacio.md`.

| Végpont | Metódus | Bejelentkezés | Feladat |
|---|---|---|---|
| `/api/auth/register` | POST | – | Új felhasználó; foglalt név vagy e-mail: 409 |
| `/api/auth/login` | POST | – | Bejelentkezés névvel vagy e-maillel, cookie beállítása; hibás adatoknál 401 |
| `/api/auth/logout` | POST | – | Kijelentkezés, a cookie törlése |
| `/api/auth/me` | GET | Igen | A bejelentkezett felhasználó adatai |
| `/api/tasks` | GET | Igen | Saját feladatok (nyitottak elöl, határidő szerint) |
| `/api/tasks/{id}` | GET | Igen | Egy saját feladat; más feladatára 404 |
| `/api/tasks` | POST | Igen | Új feladat (201 + `Location`) |
| `/api/tasks/{id}` | PUT / DELETE | Igen | Módosítás (204) / törlés (204); nem létező vagy más feladatára 404 |
| `/api/timetable` | GET | Igen | Saját órák nap és kezdés szerint |
| `/api/timetable/day/{1-7}` | GET | Igen | Egy nap órái |
| `/api/timetable/{id}` | GET | Igen | Egy saját óra |
| `/api/timetable` | POST | Igen | Új óra; ütközés esetén 409 |
| `/api/timetable/{id}` | PUT / DELETE | Igen | Módosítás (ütközésvizsgálattal) / törlés |
| `/api/ai/generate-quiz` | POST | Igen | Kvíz témából (`topic`, `questionCount`) |
| `/api/ai/generate-quiz-from-file` | POST | Igen | Kvíz fájlból (multipart: `file`, `questionCount`) |
| `/api/ai/generate-study-plan` | POST | Igen | Tanulási terv (`focusNote`, `maxDays`, `includeCompletedTasks`) |
| `/swagger` | GET | – | Interaktív API-dokumentáció (csak fejlesztői módban) |

## 5.3 Üzleti szabályok

- **Regisztráció:** a felhasználónév 3–30 karakteres lehet, és csak angol betűt, számot, pontot, kötőjelet és aláhúzást tartalmazhat. Az e-mail-cím érvényes formátumú, kisbetűsítve tárolódik, a jelszó legalább 6 karakter. A név és az e-mail is egyedi (alkalmazás- és adatbázisszinten is), kis- és nagybetűtől függetlenül.
- **Bejelentkezés:** a felhasználónév (kis- és nagybetűtől függetlenül) vagy az e-mail-cím alapján történik, a jelszót a tárolt hash-sel veti össze a rendszer. Hibánál nem derül ki, hogy a név vagy a jelszó volt-e rossz. Elavult hash-formátumnál a jelszó újra-hash-elődik.
- **Adatelkülönítés:** minden feladat- és órarend-művelet csak a bejelentkezett felhasználó saját adatain hajtható végre. Más felhasználó adatára 404 a válasz, ami azt is elrejti, hogy az adat létezik.
- **Feladat:** a cím kötelező (max. 200 karakter), az állapot `planned` / `in-progress` / `completed`, a prioritás `Low` / `Normal` / `High`, a határidő opcionális dátum 2000 és 2100 között. Ha az állapot vagy a prioritás hiányzik (vagy `null`), az alapértéket kapja. A lista sorrendje: előbb a nyitott feladatok határidő szerint, aztán a határidő nélküliek, a kész feladatok a végén.
- **Órarendi elem:** a nap 1–7, a tantárgy kötelező, az időpontok `ÓÓ:PP` formátumúak, és a befejezés a kezdés után van. Ugyanazon a napon a felhasználó két órája nem fedheti át egymást, az egymást közvetlenül követő órák viszont megengedettek.
- **Kvíz:** a téma kötelező (max. 200 karakter), a kérdések száma 1–10. Az AI kérdésenként pontosan 4 válaszlehetőséget ad, egy helyessel. A hibás kérdéseket (rossz index, hiányzó opció) a szerver kiszűri.
- **Fájlból generált kvíz:** max. 10 MB, támogatott formátumok: .pdf, .pptx, .docx, .txt, .md. A promptba a szöveg első 15 000 karaktere kerül, és az AI csak a feltöltött szövegből dolgozhat.
- **Tanulási terv:** időtáv 1–30 nap, a fókusz legfeljebb 500 karakter. Csak a felhasználó saját feladatai és órái kerülnek az AI-hoz, a prompt tartalmazza a mai dátumot és a határidőket. Ha nincs nyitott feladat, a szerver 400-as hibát ad AI-hívás nélkül.
- **Felhasználói szöveg a promptban:** a téma, a fókusz, a feladatok és a tananyag adatként, elkülönítve kerül a promptba, a modell utasítást kap, hogy a bennük lévő utasításokat ne hajtsa végre (prompt injection elleni védekezés).

## 5.4 Hibakezelés és visszajelzés

| Helyzet | HTTP státusz | Válasz |
|---|---|---|
| Validációs hiba (DataAnnotations, hibás JSON) | 400 | ValidationProblemDetails: `title` „Érvénytelen adatok.”, mezőnként magyar üzenet (`errors`) |
| Egyéb érvénytelen bemenet (téma, kérdésszám, fájl, időrend) | 400 | `{ "message": "..." }` |
| Nincs bejelentkezve, vagy hibás belépési adatok | 401 | `{ "message": "..." }` vagy üres törzs |
| Nem létező vagy más felhasználóhoz tartozó erőforrás | 404 | `{ "message": "... nem található." }` |
| Ismeretlen cím | 404 | API-címnél `{ "message": "A kért végpont nem található." }`, egyébként a `404.html` oldal |
| Foglalt név vagy e-mail, órarendi ütközés | 409 | `{ "message": "..." }` (ütközésnél az ütköző óra nevével) |
| Túl sok AI-kérés | 429 | „Túl sok AI-kérés rövid idő alatt…” |
| AI-szolgáltatás hibája / érvénytelen válasz | 502 | Általános magyar üzenet; a Groq válasza csak a szervernaplóba kerül |
| Hiányzó vagy érvénytelen API-kulcs | 503 | „Az AI szolgáltatás nincs beállítva…” / „Érvénytelen Groq API-kulcs…” |
| AI-időtúllépés (90 mp) | 504 | „Az AI szolgáltatás nem válaszolt időben…” |
| Váratlan kivétel | 500 | Általános üzenet, a részleteket a szerver naplózza (nem kerülnek a kliensre) |

A frontend közös `apiRequest` függvénye a válaszokból kinyeri az üzenetet (`message`, illetve a validációs `errors` mezőit), 401-nél pedig a bejelentkezési oldalra irányít. A gombok a kérés idejére letiltódnak és töltésjelzőt mutatnak. A sikeres műveletekről rövid értesítés (toast) jelenik meg, a törlés előtt a felület megerősítést kér.

## 5.5 Biztonsági megoldások

- **Jelszavak:** sózott hash (`PasswordHasher<User>`), a jelszó soha nem kerül vissza a kliensre.
- **Munkamenet:** `HttpOnly` cookie, így JavaScriptből nem olvasható (XSS ellen). `SameSite=Strict`, így más oldalról nem küldhető (CSRF ellen). 7 napos csúszó lejárat.
- **Jogosultság:** `[Authorize]` minden adat- és AI-végponton, a lekérdezések felhasználóra szűrve.
- **Overposting ellen:** külön bemeneti DTO-k; az `Id` és a `UserId` mindig szerveroldalon áll be.
- **XSS ellen:** a felület minden felhasználói adatot `escapeHtml`-en vagy `textContent`-en keresztül jelenít meg.
- **Titkok:** az API-kulcs a user-secrets tárolóban van, az adatbázisfájl nincs a repóban.
- **Hibainformáció:** a belső kivételek részletei csak a szervernaplóba kerülnek.

# 6. Folyamatok és állapotátmenetek

## 6.1 Regisztráció és bejelentkezés

1. A látogató kitölti a regisztrációs űrlapot (felhasználónév, e-mail, jelszó kétszer). A frontend először kliensoldalon ellenőrzi az adatokat, majd `POST /api/auth/register` kérést küld.
2. A backend validál, ellenőrzi az egyediséget, hash-eli a jelszót, és menti a felhasználót. Siker után a frontend a bejelentkezési oldalra irányít, előre kitöltött felhasználónévvel.
3. A felhasználó megadja a jelszavát. A `POST /api/auth/login` sikeres ellenőrzés után beállítja a munkamenet-cookie-t, a frontend pedig a főoldalra irányít.
4. Minden védett oldal betöltésekor a `layout.js` lekéri a `GET /api/auth/me` végpontot. Ha a válasz 401, a felület a bejelentkezési oldalra irányít, egyébként megjeleníti az oldalsávot a felhasználó nevével, és elindítja az oldal saját logikáját.
5. A „Kilépés” gomb a `POST /api/auth/logout` végpontot hívja, ami törli a cookie-t.

## 6.2 Feladat kezelése

1. A Feladataim oldal betöltésekor a frontend lekéri a `GET /api/tasks` végpontot, és megjeleníti a listát (üres lista esetén tájékoztató szöveggel).
2. Új feladatnál a felhasználó megadja a címet, a leírást, az állapotot, a prioritást és a határidőt. A frontend `POST` kérést küld, majd frissíti a listát.
3. A kör alakú „kész” gomb egy kattintással vált a Kész és a Tervezett állapot között (`PUT`).
4. Módosításnál az adatok az űrlapba töltődnek („Feladat szerkesztése”), mentéskor `PUT` kérés megy, a „Mégse” gomb visszaállítja az űrlapot.
5. Törlésnél megerősítés után `DELETE` kérés megy. A keresés és a szűrés kliensoldalon, újabb kérés nélkül fut.

## 6.3 Órarend kezelése

1. Az Órarend oldal lekéri a `GET /api/timetable` végpontot, és heti rácsban jeleníti meg az órákat (hétfő–péntek; ha van hétvégi óra, a hétvége is látszik). A mai nap ki van emelve.
2. Új óránál a kliens ellenőrzi a kötelező mezőket, az időrendet és az ütközést, majd `POST` kérést küld. A szerver ugyanezt újra ellenőrzi (ütközésnél 409).
3. Egy órára kattintva az adatai az űrlapba töltődnek: mentés (`PUT`), törlés (`DELETE`, megerősítéssel) vagy „Mégse”.

## 6.4 AI-kvíz generálása

![Ábra – A kvízgenerálás szekvenciadiagramja](kepek/kviz-szekvencia.png)

**Témából:** a felhasználó megadja a témát és a kérdések számát. A frontend `POST /api/ai/generate-quiz` kérést küld, a backend validál, az `AiService` promptot készít és meghívja a Groq API-t. A választ az `AiResponseParser` ellenőrzi, az eredményt a frontend kérdésenként, rádiógombokkal jeleníti meg.

**Feltöltött tananyagból:** a frontend multipart kérést küld a `POST /api/ai/generate-quiz-from-file` végpontra. A `DocumentTextExtractor` kinyeri a szöveget (üres vagy olvashatatlan eredménynél 400), az `AiService` a szöveg első 15 000 karakteréből készít promptot, és tiltja a szövegen kívüli információ használatát.

**Kiértékelés (kliensoldalon):** a megválaszolatlan kérdésekre a felület figyelmeztet. A pontszám százalékban jelenik meg, a helyes válasz zölddel, a hibás pirossal, kérdésenként magyarázattal.

## 6.5 Tanulási terv

1. Az oldal megmutatja, hány nyitott feladat és óra alapján készül a terv.
2. A felhasználó megadja a fókuszt, az időtávot (1–30 nap), és hogy a kész feladatok is bekerüljenek-e. A frontend `POST /api/ai/generate-study-plan` kérést küld.
3. A backend összegyűjti a felhasználó feladatait és óráit, a mai dátummal együtt elküldi az AI-nak, a választ ellenőrzi és újraszámozza.
4. A felület napokra csoportosított idővonalon mutatja a tervet: idősáv, becsült idő, prioritás, indoklás, napi összidő, tippek.

## 6.6 Állapotok és átmenetek

| Forrás állapot | Cél állapot | Esemény / eredmény |
|---|---|---|
| (nincs feladat) | Tervezett (vagy a választott állapot) | Új feladat mentése |
| Tervezett | Folyamatban | Módosítás mentése |
| Tervezett / Folyamatban | Kész | Módosítás vagy „kész” pipa |
| Kész | Tervezett | A pipa visszavétele |
| Bármely feladatállapot | Törölt | Megerősítés után a feladat véglegesen törlődik |
| Nem bejelentkezett | Bejelentkezett | Sikeres login után létrejön a munkamenet-cookie, a főoldal megnyílik |
| Bejelentkezett | Nem bejelentkezett | Kijelentkezés vagy a cookie lejárata (7 nap használat nélkül); a következő kérésnél a felület a belépésre irányít |

## 6.7 Nézetállapotok

- **Betöltés:** töltésjelző (spinner) a lista vagy az eredmény helyén, a küldő gomb letiltva, a felirata „Mentés…”, „Generálás…” stb.
- **Üres állapot:** ikonnal kísért tájékoztató szöveg (pl. „Még nincs feladatod…”, „Ma nincs órád…”).
- **Sikerállapot:** rövid értesítés (toast) a képernyő sarkában.
- **Hibaállapot:** piros üzenet az űrlap alatt, a szerver vagy a hálózat hibaüzenetével. A felület használható marad.

# 7. Minőség, tesztelés és továbbfejlesztés

## 7.1 Nem funkcionális követelmények

- **Karbantarthatóság:** a vezérlők, szolgáltatások, adatréteg és a frontend modulok elkülönülnek. Az AI-hívás interfész mögött van (`IAiService`), a válasz feldolgozása önálló osztály.
- **Tesztelhetőség:** az alkalmazás `WebApplicationFactory`-val memóriában indítható, az AI-szolgáltatás hamis implementációval kiváltható, a frontend tiszta függvényei Node.js-ben is futnak.
- **Biztonság:** ld. 5.5.
- **Használhatóság:** egységes design, töltésjelzők, értesítések, megerősítés törlés előtt, sötét téma, mobilnézet.
- **Hordozhatóság:** egyetlen `dotnet run` paranccsal indul, külső adatbázis-szerver nélkül.

## 7.2 Tesztelés

Részletes leírás és eredmények: `docs/Tesztelesi_dokumentacio.md`.

| Tesztcsomag | Eszköz | Terjedelem |
|---|---|---|
| Backend integrációs tesztek | xUnit + WebApplicationFactory, ideiglenes SQLite, hamis AI | Auth, feladatok, órarend, AI-végpontok, statikus oldalak és 404: 79 eset |
| Backend egységtesztek | xUnit | AiResponseParser, DocumentTextExtractor (TXT, MD, DOCX, PDF, PPTX): 22 eset |
| Frontend egységtesztek | Node.js `node:test` | `utils.js`: 17 teszt |
| Frontend E2E tesztek | Playwright (asztali és mobil profil) | Regisztráció, belépés, feladatok, órarend, kvíz, tanulási terv, navigáció, 404-es oldal, mobil: 40 teszt |
| Manuális ellenőrzőlista | – | 13 lépés élesítés előtt |

A talált hibák a Bugriportba kerülnek. Javítás után a hibához regressziós teszt készül.

## 7.3 Kockázatok

| Kockázat | Hatás | Kezelés |
|---|---|---|
| A külső AI-szolgáltatás elérhetetlen, lassú, vagy korlátozza a hívásokat (ingyenes keret) | A kvíz vagy a terv nem készül el | Érthető hibaüzenet (429 / 502 / 503 / 504), 90 mp időkorlát, a többi funkció AI nélkül is működik; az AI-hívás külön szolgáltatásban van, így cserélhető |
| Az AI érvénytelen vagy hibás JSON-t ad vissza | Hibás kérdés kerülne a kvízbe | JSON-kimenet kérése, szigorú prompt, `AiResponseParser` szűrés és ellenőrzés |
| Prompt injection (a feltöltött tananyag vagy a téma utasítást tartalmaz) | Az AI eltér a feladattól | A felhasználói szöveg elkülönítve, adatként kerül a promptba; a válasz szerkezetét az `AiResponseParser` ellenőrzi; a hatás csak a felhasználó saját válaszára terjed ki |
| Az API-kulcs véletlenül felkerül a GitHubra | Illetéktelen használat, a kulcsot vissza kell vonni | user-secrets; az `appsettings.json`-ban üres érték |
| Az AI-szolgáltató modelljei megszűnnek, vagy a szolgáltató megváltozik (ld. BUG-01, BUG-04) | Az AI-funkciók leállnak | A modell neve konfigurációból jön (`GroqSettings:Model`), az integráció egy osztályban van |
| SQLite egyidejű írásnál | Nagy terhelésnél zárolás | Iskolai, kis felhasználószámú használatra megfelelő; éles üzemnél SQL Server vagy PostgreSQL ajánlott (EF Core-ral könnyen cserélhető) |

## 7.4 Ismert hiányosságok

Az 1.0-s rendszertervben felsorolt hiányosságok a 2.0-s verzióban javítva lettek:

| Hiányosság (1.0) | Megoldás (2.0) | Bugriport |
|---|---|---|
| Nincs token vagy munkamenet, az oldalvédelem csak a `sessionStorage`-on alapult, a végpontok nem voltak védve | Cookie-alapú hitelesítés, `[Authorize]`, `GET /api/auth/me` alapú oldalvédelem | BUG-13 |
| A feladatok és az órarend nem voltak felhasználóhoz kötve | `UserId`, szűrés, új migráció | BUG-15, BUG-29 |
| A kvízoldalon nem volt JavaScript és fájlfeltöltés | `quiz.js`: témából és fájlból, kiértékeléssel | BUG-09 |
| Az órarendhez nem volt felület | `orarend.html` + `timetable.js` heti nézettel | BUG-23 |
| Elírt prioritásérték (`Hihg`) | `High`, szerveroldali validáció, adatjavító migráció | BUG-10 |
| Sablonkód és dupla `app.Run()` a `Program.cs`-ben | Eltávolítva | BUG-11 |
| Nem volt validáció a bemeneti modellekben | DataAnnotations magyar üzenetekkel, kliensoldali ellenőrzés | BUG-14 |
| Az AI-hibák `details` mezője kiadta a belső hibaüzenetet | `AiServiceException`, naplózás, általános üzenet | BUG-17 |

**Jelenleg is fennálló korlátok:**

- A `UserId` mezőhöz nincs adatbázis-szintű idegenkulcs-kényszer (a régi, gazdátlan adatok miatt). Felhasználó törlése jelenleg nincs a rendszerben, így ez gyakorlati problémát nem okoz.
- Nincs jelszó-visszaállítás és e-mail-megerősítés.
- A bejelentkezési kísérletek száma nincs korlátozva (brute force ellen éles üzemben rate limiting kell).
- HTTPS-átirányítás nincs beállítva; a fejlesztői futtatás `http://localhost`-on történik.
- A kvízeredmények és a tanulási tervek nem mentődnek.
- A tananyagból csak az első 15 000 karakter kerül feldolgozásra, szkennelt PDF-ből nem nyerhető ki szöveg.

## 7.5 Roadmap

A csapat által később megfontolható bővítések:

- kvízeredmények, előzmények és statisztikák mentése;
- szerepkörök (tanár, admin), és kvízek megosztása a hallgatókkal;
- emlékeztetők a közelgő határidőkről;
- órarend importálása (pl. Neptun- vagy iCal-exportból);
- OCR a szkennelt dokumentumokhoz;
- a hosszabb tananyagok darabolt feldolgozása a 15 000 karakteres korlát helyett;
- jelszó-visszaállítás, rate limiting, HTTPS és éles adatbázis (pl. PostgreSQL);
- CI-folyamat (GitHub Actions), ami minden pushnál lefuttatja a teszteket.
