# Bugriport – TanulóPortál

| | |
|---|---|
| **Projekt** | AFP_TanuloPortal_EKKE |
| **Vizsgált verzió** | a `main` ág 2026. november 27-i állapota (javítás előtt) |
| **Javított verzió** | 2.0 (ld. [Változásnapló](Valtozasnaplo.md)) |
| **Vizsgálat módja** | teljes kódátnézés (backend, migrációk, frontend), majd a javítások után automatizált tesztek |
| **Dátum** | 2026. 11. 27. |

## Súlyossági szintek

| Szint | Jelentés |
|---|---|
| 🔴 **Kritikus** | Egy fő funkció nem használható, vagy súlyos biztonsági, adatvédelmi hiba |
| 🟠 **Magas** | Fontos funkció hiányzik vagy hibásan működik, biztonsági kockázat |
| 🟡 **Közepes** | Hibás működés, amely megkerülhető, vagy rossz felhasználói élményt okoz |
| ⚪ **Alacsony** | Kisebb hiba, kódminőségi vagy kozmetikai probléma |

## Összesítés

| Súlyosság | Darab | Javítva |
|---|---|---|
| 🔴 Kritikus | 5 | 5 |
| 🟠 Magas | 6 | 6 |
| 🟡 Közepes | 9 | 9 |
| ⚪ Alacsony | 5 | 5 |
| **Összesen** | **25** | **25** |

## Hibalista

| ID | Súlyosság | Terület | Rövid leírás | Állapot |
|---|---|---|---|---|
| BUG-01 | 🔴 Kritikus | Frontend | A regisztráció gombja nem csinál semmit | ✅ Javítva |
| BUG-02 | 🔴 Kritikus | Frontend | Az AI-kvíz oldal nem működik (nincs mögötte JavaScript) | ✅ Javítva |
| BUG-03 | 🟡 Közepes | Frontend | Elírt prioritásérték: `Hihg` a `High` helyett | ✅ Javítva |
| BUG-04 | ⚪ Alacsony | Backend | Elérhetetlen sablonkód és dupla `app.Run()` a `Program.cs`-ben | ✅ Javítva |
| BUG-05 | 🟡 Közepes | Adatbázis | A migrációs snapshot eltérő entitásnevet tartalmaz (`TimetableItem`) | ✅ Javítva |
| BUG-06 | 🔴 Kritikus | Biztonság | Nincs valódi munkamenet: az API és az oldalak bejelentkezés nélkül is elérhetők | ✅ Javítva |
| BUG-07 | 🟠 Magas | Backend | Nincs szerveroldali validáció a regisztrációnál (üres jelszó is elfogadott) | ✅ Javítva |
| BUG-08 | 🔴 Kritikus | Adatvédelem | A feladatok és az órarend nincsenek felhasználóhoz kötve: mindenki mindent lát | ✅ Javítva |
| BUG-09 | 🟠 Magas | Biztonság | Overposting: a kliens átírhatja az entitás bármely mezőjét | ✅ Javítva |
| BUG-10 | 🟡 Közepes | Biztonság | Belső kivételüzenetek kiszivárognak a kliensnek | ✅ Javítva |
| BUG-11 | ⚪ Alacsony | Backend | `new HttpClient()` példányonként (socket-kimerülés veszélye) | ✅ Javítva |
| BUG-12 | 🟡 Közepes | Backend | Hiányzó vagy placeholder API-kulcsnál érthetetlen hiba | ✅ Javítva |
| BUG-13 | ⚪ Alacsony | Backend | DOCX feldolgozásnál a bekezdések szövege egybefolyik | ✅ Javítva |
| BUG-14 | 🟡 Közepes | Backend | Az AI válasza nincs ellenőrizve (hibás helyes-válasz index) | ✅ Javítva |
| BUG-15 | 🟡 Közepes | Frontend | Nincs `index.html`: a gyökércím (`/`) 404-et ad | ✅ Javítva |
| BUG-16 | 🟠 Magas | Frontend | Az órarendhez és a tanulási tervhez nincs felület | ✅ Javítva |
| BUG-17 | 🟡 Közepes | Frontend | Egyáltalán nincs stíluslap (formázatlan oldalak) | ✅ Javítva |
| BUG-18 | 🟡 Közepes | Repó | Az adatbázisfájl verziókövetésben van, a `.gitignore` hiányos | ✅ Javítva |
| BUG-19 | 🟡 Közepes | Backend | Órarend: nincs időrend- és ütközésvizsgálat | ✅ Javítva |
| BUG-20 | ⚪ Alacsony | Frontend | Helyesírási hibák a felületen | ✅ Javítva |
| BUG-21 | ⚪ Alacsony | Frontend | A kvízoldal „Kijelentkezés” linkje nem léptetett ki | ✅ Javítva |
| BUG-22 | 🟠 Magas | Adatvédelem | A tanulási terv minden felhasználó feladatait elküldte az AI-nak | ✅ Javítva |
| BUG-23 | 🟠 Magas | Adatbázis | A felhasználónév és az e-mail egyedisége csak az alkalmazásban van ellenőrizve | ✅ Javítva |
| BUG-24 | 🟡 Közepes | Backend | Nincs `launchSettings.json`: a `dotnet run` Production módban, váratlan porton indul | ✅ Javítva |
| BUG-25 | 🟠 Magas | Backend | A tanulási terv nem tudja a mai napot, és nem veszi figyelembe a határidőket | ✅ Javítva |

---

## Részletes leírások

### BUG-01 – A regisztráció gombja nem csinál semmit
- **Súlyosság:** 🔴 Kritikus · **Fájlok:** `wwwroot/regisztracio.html`, `wwwroot/js/auth.js`
- **Reprodukálás:** 1. Nyisd meg a `regisztracio.html` oldalt. 2. Töltsd ki az űrlapot. 3. Kattints a „Regisztráció” gombra.
- **Elvárt:** a felhasználó létrejön, és erről üzenet jelenik meg.
- **Tényleges:** semmi nem történik, nem megy ki kérés.
- **Ok:** a gomb `type="button"` volt, ezért nem küldte el az űrlapot. Az `auth.js` viszont a `submit` eseményre várt, és `button[type="submit"]`-et keresett (ez `null` lett volna).
- **Javítás:** az új regisztrációs oldalon a gomb `type="submit"`, az `auth.js`-t pedig újraírtam: kliensoldali validáció, jelszó-megerősítés, és siker esetén átirányítás a belépésre, előre kitöltött felhasználónévvel.
- **Ellenőrző teszt:** `Frontend teszt/e2e/auth.spec.js` – „regisztráció űrlapon, majd bejelentkezés és irányítópult”.

### BUG-02 – Az AI-kvíz oldal nem működik
- **Súlyosság:** 🔴 Kritikus · **Fájl:** `wwwroot/kviz.html`
- **Reprodukálás:** add meg a témát a kvíz oldalon, majd kattints a „Kvíz generálása” gombra.
- **Elvárt:** megjelennek a kérdések.
- **Tényleges:** semmi nem történik. Az oldal egyetlen szkriptet sem tölt be, a gombhoz nincs eseménykezelő, nincs megjelenítés, kiértékelés és fájlfeltöltés sem.
- **Javítás:** új `js/quiz.js`: két mód (témából / tananyagból), fájlválasztás húzással is, típus- és méretellenőrzés, kérdések megjelenítése, kiértékelés pontszámmal, a helyes és a hibás válaszok kiemelése, magyarázat.
- **Ellenőrző tesztek:** `e2e/quiz.spec.js` (6 teszt).

### BUG-03 – Elírt prioritásérték (`Hihg`)
- **Súlyosság:** 🟡 Közepes · **Fájl:** `wwwroot/feladatok.html`
- **Reprodukálás:** vegyél fel egy feladatot „Magas” prioritással.
- **Tényleges:** az adatbázisba `Hihg` érték kerül. A lista „Hihg”-et ír ki, a tanulási terv nem tekinti magas prioritásúnak.
- **Javítás:** az opció értéke `High`. A backend most már csak `Low` / `Normal` / `High` értéket fogad el (`TaskInput` validáció). Az `AddUserOwnership` migráció a már elmentett `Hihg` értékeket `High`-ra javítja.
- **Ellenőrző tesztek:** `e2e/tasks.spec.js` („BUG-03 regresszió”), `TasksTests.Create_InvalidData_ReturnsBadRequest("Cím","planned","Hihg")`.

### BUG-04 – Elérhetetlen sablonkód a `Program.cs`-ben
- **Súlyosság:** ⚪ Alacsony · **Fájlok:** `Program.cs`, `TanuloPortal.http`
- **Leírás:** az első `app.Run()` után ott maradt a projektsablon `weatherforecast` végpontja és egy második `app.Run()`. Ezek soha nem futottak le, de félrevezetők voltak. A `.http` fájl is erre a nem létező végpontra mutatott.
- **Javítás:** a sablonkódot töröltem, a `.http` fájlba valódi példakérések kerültek.

### BUG-05 – Eltérés a migrációs snapshotban
- **Súlyosság:** 🟡 Közepes · **Fájl:** `Migrations/AppDbContextModelSnapshot.cs`
- **Leírás:** a snapshot `TanuloPortal.Models.TimetableItem` entitást és `TimetableItems` táblát tartalmazott, a kódban viszont `TimeTableItem` osztály és `TimeTableItems` DbSet van. A következő `dotnet ef migrations add` felesleges átnevezést vagy táblatörlést generált volna, az EF Core 9+ pedig induláskor *PendingModelChangesWarning* hibával leállhat.
- **Javítás:** az `AppDbContext` explicit `ToTable("TimetableItems")` beállítást kapott (a meglévő tábla neve marad). Az új snapshot és az `AddUserOwnership` migráció a helyes entitásnevet tartalmazza.

### BUG-06 – Nincs valódi munkamenet és jogosultságkezelés
- **Súlyosság:** 🔴 Kritikus · **Fájlok:** `AuthController.cs`, minden controller, `js/auth.js`
- **Leírás:** a `login` végpont csak egy „Sikeres bejelentkezés!” szöveget adott vissza, munkamenet nélkül. A frontend a felhasználónevet `sessionStorage`-ba tette, de a védelem egy `data-requires-login` attribútumot figyelt, ami egyik oldalon sem volt beállítva. Így minden oldal és minden API-végpont bejelentkezés nélkül is elérhető volt (pl. `GET /api/tasks`).
- **Javítás:** cookie-alapú hitelesítés (`HttpOnly`, `SameSite=Strict`, 7 napos csúszó lejárat), `[Authorize]` minden adatvégponton, új végpontok: `GET /api/auth/me` és `POST /api/auth/logout`. A frontend (`layout.js`) a szervertől kérdezi le a bejelentkezett felhasználót, és ha nincs, a belépésre irányít.
- **Ellenőrző tesztek:** `AuthTests` (Me, Logout), `TasksTests.Endpoints_WithoutLogin_ReturnUnauthorized`, `e2e/auth.spec.js` („védett oldal bejelentkezés nélkül…”, „kijelentkezés után…”).

### BUG-07 – Hiányzó validáció a regisztrációnál
- **Súlyosság:** 🟠 Magas · **Fájl:** `Models/UserRegister.cs`
- **Leírás:** üres felhasználónévvel, hibás e-mail-címmel vagy üres jelszóval is lehetett regisztrálni.
- **Javítás:** DataAnnotations magyar hibaüzenetekkel (felhasználónév 3–30 karakter és engedélyezett karakterek, érvényes e-mail, jelszó legalább 6 karakter), plusz kliensoldali ellenőrzés és jelszóerősség-jelző.
- **Ellenőrző tesztek:** `AuthTests.Register_InvalidData_ReturnsBadRequest` (5 eset), `utils.test.js` – `validateRegistration`.

### BUG-08 – Az adatok nincsenek felhasználóhoz kötve
- **Súlyosság:** 🔴 Kritikus · **Fájlok:** `TaskItem.cs`, `TimeTableItem.cs`, `TasksController.cs`, `TimeTableController.cs`
- **Leírás:** a feladatoknak és az órarendi elemeknek nem volt tulajdonosa, ezért minden felhasználó mindenki adatait látta, módosíthatta és törölhette.
- **Javítás:** új `UserId` mező indexszel (`AddUserOwnership` migráció). Minden lekérdezés a bejelentkezett felhasználóra szűr, más felhasználó adataira a válasz 404. A régi, gazdátlan adatok a migráció során az első regisztrált felhasználóhoz kerülnek.
- **Ellenőrző tesztek:** `TasksTests.Users_CannotSeeOrModifyEachOthersTasks`, `TimeTableTests.Users_HaveSeparateTimetables_AndNoCrossConflicts`, `e2e/tasks.spec.js` („a felhasználók csak a saját feladataikat látják”).

### BUG-09 – Overposting
- **Súlyosság:** 🟠 Magas · **Fájlok:** `TasksController.cs`, `TimeTableController.cs`
- **Leírás:** a `POST` és a `PUT` közvetlenül az entitást (`TaskItem`, `TimeTableItem`) fogadta, és `EntityState.Modified`-dal mentette. A kliens így bármely mezőt átírhatott (a `UserId` bevezetése után akár a tulajdonost is).
- **Javítás:** külön bemeneti osztályok (`TaskInput`, `TimeTableInput`). A szerver csak az engedélyezett mezőket másolja át, az `Id`-t és a `UserId`-t mindig maga állítja be.
- **Ellenőrző teszt:** `TasksTests.Client_CannotOverrideIdOrOwner`.

### BUG-10 – Belső hibaüzenetek kiszivárgása
- **Súlyosság:** 🟡 Közepes · **Fájl:** `AiController.cs`
- **Leírás:** hiba esetén a válasz tartalmazta az `ex.Message`-et (`details` mező), ami belső információt (pl. a Groq teljes hibaválaszát) adhatott ki.
- **Javítás:** új `AiServiceException` a felhasználónak szóló üzenettel és státuszkóddal. Minden más kivételt a szerver naplóz, a kliens csak általános üzenetet kap.
- **Ellenőrző teszt:** `AiControllerTests.Quiz_UnexpectedError_ReturnsGeneric500WithoutInternalDetails`.

### BUG-11 – `new HttpClient()` példányonként
- **Súlyosság:** ⚪ Alacsony · **Fájl:** `AiService.cs`
- **Leírás:** a scoped `AiService` minden kérésnél új `HttpClient`-et hozott létre. Nagy terhelésnél ez kimerítheti a socketeket.
- **Javítás:** typed HttpClient az `IHttpClientFactory`-n keresztül (`AddHttpClient<IAiService, AiService>`), alapcímmel és 90 másodperces időkorláttal.

### BUG-12 – Érthetetlen hiba hiányzó API-kulcsnál
- **Súlyosság:** 🟡 Közepes · **Fájlok:** `AiService.cs`, `appsettings.json`
- **Leírás:** az `appsettings.json` `"API_KEY"` placeholdert tartalmazott, ilyenkor a Groq 401-et adott, a kliens pedig nyers hibaszöveget kapott. Ha a kulcs teljesen hiányzott, az `AiService` konstruktora kivételt dobott, és minden AI-kérés 500-zal állt meg.
- **Javítás:** a kulcsot az alkalmazás csak a hívás pillanatában ellenőrzi. Hiányzó kulcsnál 503 „nincs beállítva” üzenet megy vissza, érvénytelen kulcsnál „Érvénytelen Groq API-kulcs”, túl sok kérésnél 429, időtúllépésnél 504, mindegyik magyar üzenettel. A kulcs helye a `dotnet user-secrets` (README).

### BUG-13 – DOCX bekezdések egybefolynak
- **Súlyosság:** ⚪ Alacsony · **Fájl:** `DocumentTextExtractor.cs`
- **Leírás:** a `body.InnerText` szóköz nélkül fűzte össze a bekezdéseket („…bekezdés.Második…”), ami rontotta az AI-kvíz minőségét.
- **Javítás:** a feldolgozás bekezdésenként, sortöréssel történik. A fájlt az alkalmazás előbb memóriába másolja (a PDF/OpenXML olvasónak kereshető stream kell), és a `.md` formátum is támogatott.
- **Ellenőrző teszt:** `DocumentTextExtractorTests.Docx_ParagraphsAreSeparated`.

### BUG-14 – Az AI válasza nincs ellenőrizve
- **Súlyosság:** 🟡 Közepes · **Fájlok:** `AiService.cs` → új `AiResponseParser.cs`
- **Leírás:** a kód ellenőrzés nélkül deszerializálta a modell válaszát. Ha a helyes válasz indexe nem létező opcióra mutatott, vagy egy kérdés hiányos volt, a kvíz hibás lett. Érvénytelen JSON esetén nyers kivétel keletkezett.
- **Javítás:** új `AiResponseParser`: kiveszi a JSON-t (akár ```json blokkból is), kiszűri a hibás kérdéseket, korlátozza a kérdések számát, a tanulási tervet újraszámozza, a perceket 5 és 600 közé szorítja. Ha nincs használható eredmény, érthető hibát ad.
- **Ellenőrző tesztek:** `AiResponseParserTests` (13 eset).

### BUG-15 – Nincs `index.html`
- **Súlyosság:** 🟡 Közepes · **Fájl:** `wwwroot/`
- **Leírás:** a `UseDefaultFiles()` be volt kapcsolva, de alapértelmezett oldal nem létezett, így a `http://localhost:5024/` cím 404-et adott.
- **Javítás:** új nyitóoldal (`index.html`) a funkciók bemutatásával. Bejelentkezett felhasználónál „Irányítópult” gomb jelenik meg rajta.

### BUG-16 – Hiányzó felület az órarendhez és a tanulási tervhez
- **Súlyosság:** 🟠 Magas · **Fájlok:** új `orarend.html`, `tanulasi-terv.html`, `js/timetable.js`, `js/studyplan.js`
- **Leírás:** a backend végpontjai megvoltak, de a felhasználó nem tudta használni őket, és a menüben sem szerepeltek.
- **Javítás:** heti órarend nézet (felvétel, szerkesztés, törlés, ütközésfigyelés, színek, hétvége kapcsoló) és tanulásiterv-oldal (fókusz, időtáv, napokra bontott idővonal, tippek).

### BUG-17 – Nincs stíluslap
- **Súlyosság:** 🟡 Közepes · **Fájl:** új `wwwroot/css/style.css`
- **Javítás:** egységes, modern design: oldalsáv, kártyák, jelvények, világos és sötét téma, reszponzív (mobil) elrendezés, értesítések (toast).

### BUG-18 – Adatbázisfájl a repóban, hiányos `.gitignore`
- **Súlyosság:** 🟡 Közepes · **Fájl:** `.gitignore`
- **Leírás:** a `.gitignore` csak a `bin/` és az `obj/` mappát tartalmazta. A `tanuloportal.db` (felhasználók jelszó-hash-eivel) fel van töltve a repóba, ami csapatmunkában ütközéseket is okoz.
- **Javítás:** a `.gitignore` kizárja a `*.db`, `.vs/`, `node_modules/` és a tesztkimenetek fájljait. **Teendő:** a fájlt egyszer el kell távolítani a verziókövetésből: `git rm --cached tanuloportal.db`.

### BUG-19 – Órarend: nincs időrend- és ütközésvizsgálat
- **Súlyosság:** 🟡 Közepes · **Fájl:** `TimeTableController.cs`
- **Leírás:** el lehetett menteni olyan órát, amely előbb ér véget, mint ahogy kezdődik, vagy átfed egy másik órával. Az időpont formátuma sem volt ellenőrizve.
- **Javítás:** `ÓÓ:PP` formátumellenőrzés, a befejezés legyen a kezdés után, és ütközésvizsgálat a felhasználó adott napi óráira (409 Conflict, az ütköző óra nevével). Ugyanez kliensoldalon is lefut.
- **Ellenőrző tesztek:** `TimeTableTests` (17 eset), `e2e/timetable.spec.js`.

### BUG-20 – Helyesírási hibák
- **Súlyosság:** ⚪ Alacsony · **Fájlok:** `fooldal.html`, `feladatok.html`, `kviz.html`
- **Leírás:** „feladataidt”, „válaszottt”, `feladatatok` azonosító, „Például:” placeholder folytatás nélkül.
- **Javítás:** az új oldalak ellenőrzött szövegeket tartalmaznak.

### BUG-21 – A kvízoldal „Kijelentkezés” linkje nem léptetett ki
- **Súlyosság:** ⚪ Alacsony · **Fájl:** `kviz.html`
- **Leírás:** a linkről hiányzott az `id="kijelentkezes-link"`, és az oldal nem töltötte be az `auth.js`-t, így a munkamenet nem törlődött.
- **Javítás:** az oldalsávot minden oldalon a `layout.js` generálja, a „Kilépés” gomb pedig a szerveroldali `logout` végpontot hívja.

### BUG-22 – A tanulási terv mások adatait is elküldte az AI-nak
- **Súlyosság:** 🟠 Magas · **Fájl:** `AiService.cs`
- **Leírás:** a `GenerateStudyPlanAsync` az **összes** feladatot és órarendi elemet lekérdezte, és beletette az AI-nak küldött promptba. Ez adatvédelmi hiba.
- **Javítás:** a metódus `userId` paramétert kap, és csak a bejelentkezett felhasználó adataival dolgozik.
- **Ellenőrző teszt:** `AiControllerTests.StudyPlan_UsesCurrentUsersId`.

### BUG-23 – Egyediség csak alkalmazásszinten
- **Súlyosság:** 🟠 Magas · **Fájlok:** `AppDbContext.cs`, migráció
- **Leírás:** két egyidejű regisztráció ugyanazzal a névvel átjuthatott az ellenőrzésen. Az e-mail-cím összehasonlítása kis- és nagybetű-érzékeny volt.
- **Javítás:** egyedi adatbázis-index a `Username` és az `Email` mezőn. Az e-mail-címet a szerver kisbetűsítve tárolja és hasonlítja össze, ütközésnél 409 a válasz.
- **Ellenőrző teszt:** `AuthTests.Register_DuplicateEmail_CaseInsensitive_ReturnsConflict`.

### BUG-24 – Hiányzó `launchSettings.json`
- **Súlyosság:** 🟡 Közepes · **Fájl:** új `Properties/launchSettings.json`
- **Leírás:** a `dotnet run` Production környezetben, véletlenszerű vagy alapértelmezett porton indult, ami nem egyezett a `.http` fájlban szereplő `5024`-es porttal. A Swagger minden környezetben nyitva volt.
- **Javítás:** a `launchSettings.json` Development környezetet és fix portot (`http://localhost:5024`) állít be, és megnyitja a böngészőt. A Swagger csak fejlesztői módban érhető el.

### BUG-25 – A tanulási terv nem tudja a dátumot, és nem nézi a határidőt
- **Súlyosság:** 🟠 Magas · **Fájlok:** `AiService.cs`, `TaskItem.cs`
- **Leírás:** a prompt nem tartalmazta a mai dátumot, ezért az AI tetszőleges napra kezdhette a tervet. A feladatoknak határidejük sem volt.
- **Javítás:** a feladatok új `DueDate` mezőt kaptak, a prompt pedig tartalmazza a mai dátumot és napot, valamint a határidőket. Ha a felhasználónak nincs nyitott feladata, érthető 400-as hibaüzenet jön, felesleges AI-hívás nélkül.
