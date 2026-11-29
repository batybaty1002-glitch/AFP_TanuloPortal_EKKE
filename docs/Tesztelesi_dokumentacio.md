# Tesztelési dokumentáció – TanulóPortál

| | |
|---|---|
| **Verzió** | 2.0 |
| **Dátum** | 2026. 11. 27. |
| **Tesztmappa** | `Tesztelés/Backend teszt`, `Tesztelés/Frontend teszt` |

## 1. Tesztstratégia

A tesztelés három szinten történik:

| Szint | Eszköz | Mit ellenőriz | Futás helye |
|---|---|---|---|
| **Backend integrációs tesztek** | xUnit + `WebApplicationFactory` | A valódi ASP.NET Core alkalmazást indítja memóriában, saját ideiglenes SQLite adatbázissal, és HTTP-kérésekkel teszteli az API-t: hitelesítés, jogosultság, validáció, CRUD, adatelkülönítés, hibakezelés | .NET 10 SDK |
| **Backend egységtesztek** | xUnit | Az AI-válasz feldolgozó (`AiResponseParser`) és a dokumentum-szövegkinyerő (`DocumentTextExtractor`) önállóan | .NET 10 SDK |
| **Frontend egységtesztek** | Node.js beépített tesztfuttató (`node:test`) | A `wwwroot/js/utils.js` tiszta függvényei: dátumok, validáció, szűrés, statisztika, kvízpontozás, XSS-escape | Node.js 18+ (külső csomag nélkül) |
| **Frontend E2E tesztek** | Playwright | Valódi böngészőben a felhasználói folyamatok: regisztráció, belépés, feladatok, órarend, kvíz, tanulási terv, mobil nézet | Node.js + Chromium |

**Az AI kiváltása a tesztekben:** a tesztek nem hívják a valódi Groq API-t (nem kell hozzájuk internet vagy API-kulcs, és az eredmény determinisztikus). A backend tesztek a `FakeAiService`-t használják, az E2E tesztek a böngészőben adják meg az AI-válaszokat (`page.route`).

## 2. Tesztek futtatása

### 2.1 Backend tesztek

```bash
# a projekt gyökeréből
dotnet test "Tesztelés/Backend teszt"

# részletes kimenettel
dotnet test "Tesztelés/Backend teszt" --logger "console;verbosity=detailed"

# csak egy osztály
dotnet test "Tesztelés/Backend teszt" --filter "FullyQualifiedName~TasksTests"
```

VS Code-ban a C# Dev Kit bővítmény **Testing** paneljén (lombik ikon) a tesztek egyenként is futtathatók.

### 2.2 Frontend tesztek

```bash
cd "Tesztelés/Frontend teszt"
npm install                      # egyszer
npx playwright install chromium  # egyszer (letölti a tesztböngészőt)

npm run test:unit                # egységtesztek (~1 mp)
npm run test:e2e                 # E2E a valódi backend ellen: elindítja a `dotnet run`-t egy külön e2e-test.db adatbázissal
npm run test:e2e:mock            # E2E .NET nélkül, a Node.js mock szerverrel
npm run test:e2e:headed          # E2E látható böngészőablakkal
npm run report                   # HTML jelentés megnyitása az utolsó futásról
```

Megjegyzés: a `test:e2e` első futásakor a .NET projekt lefordul, ez 1–2 percig is eltarthat.

**Mock szerver:** a `node mock-server.js` paranccsal a frontend .NET nélkül is kipróbálható a `http://localhost:5198` címen. Az adatokat memóriában tárolja, az AI-végpontok mintaválaszt adnak.

## 3. Eredmények

| Tesztcsomag | Tesztesetek | Eredmény | Megjegyzés |
|---|---|---|---|
| Frontend egységtesztek | 17 | ✅ **17 / 17 sikeres** | Node.js 22, 2026. 11. 27. |
| Frontend E2E – asztali (Chrome) | 36 | ✅ **36 / 36 sikeres** | mock szerver módban, 2026. 11. 27. |
| Frontend E2E – mobil (Pixel 7) | 2 | ✅ **2 / 2 sikeres** | mock szerver módban, 2026. 11. 27. |
| Backend (xUnit) | 54 tesztmetódus, **84 eset** | ⏳ **futtatandó** | A fejlesztői környezetben nem volt .NET SDK, ezért ezeket a csapatnak kell lefuttatnia: `dotnet test "Tesztelés/Backend teszt"` |
| Frontend E2E – valódi backenddel | 38 | ⏳ **futtatandó** | `npm run test:e2e` (.NET SDK kell hozzá) |

> **Kitöltendő a csapat által:** a backend és a valódi backenddel futó E2E tesztek lefutása után írjátok be ide a dátumot és az eredményt (pl. „84 / 84 sikeres – 2026. 11. 28.”). Ha valamelyik teszt elbukik, rögzítsétek a [Bugriportban](Bugriport.md) új azonosítóval.

### Az E2E tesztek fejlesztése során talált és javított hibák
- A tesztírás közben két felületi elrendezési hiba derült ki: a rácsban lévő kártyák függőlegesen elcsúsztak, és a heti órarend nem fért ki egy keskeny oszlopban (lemaradt a péntek). Mindkettő javítva lett: a rácsokban nincs extra margó, az órarend teljes szélességű lett. Ezek a javítások már az első kiadásban benne vannak, ezért külön BUG-azonosítót nem kaptak.
- Három E2E teszt kezdetben a teszt saját hibája miatt bukott el: a „Prioritás” és az „Állapot” címke a szűrőmezőkre is illeszkedett. A tesztek pontos címkeegyezést kaptak.

## 4. Tesztesetek

### Backend tesztesetek


**AuthTests.cs**

| # | Teszt | Esetek | Eredmény |
|---|---|---|---|
| 1 | `Register_ValidData_ReturnsOk` | 1 | ⏳ futtatandó |
| 2 | `Register_DuplicateUsername_ReturnsConflict` | 1 | ⏳ futtatandó |
| 3 | `Register_DuplicateEmail_CaseInsensitive_ReturnsConflict` | 1 | ⏳ futtatandó |
| 4 | `Register_InvalidData_ReturnsBadRequest` | 5 | ⏳ futtatandó |
| 5 | `Login_WithUsername_SetsAuthCookie` | 1 | ⏳ futtatandó |
| 6 | `Login_WithEmail_Works` | 1 | ⏳ futtatandó |
| 7 | `Login_WrongPassword_ReturnsUnauthorized` | 1 | ⏳ futtatandó |
| 8 | `Login_UnknownUser_ReturnsUnauthorized` | 1 | ⏳ futtatandó |
| 9 | `Me_WithoutLogin_ReturnsUnauthorized` | 1 | ⏳ futtatandó |
| 10 | `Me_AfterLogin_ReturnsCurrentUser` | 1 | ⏳ futtatandó |
| 11 | `Logout_ClearsSession` | 1 | ⏳ futtatandó |

**TasksTests.cs**

| # | Teszt | Esetek | Eredmény |
|---|---|---|---|
| 1 | `Endpoints_WithoutLogin_ReturnUnauthorized` | 4 | ⏳ futtatandó |
| 2 | `NewUser_HasEmptyTaskList` | 1 | ⏳ futtatandó |
| 3 | `Create_Read_Update_Delete_FullFlow` | 1 | ⏳ futtatandó |
| 4 | `Create_DefaultsStatusAndPriority` | 1 | ⏳ futtatandó |
| 5 | `Create_InvalidData_ReturnsBadRequest` | 5 | ⏳ futtatandó |
| 6 | `Create_TooLongTitle_ReturnsBadRequest` | 1 | ⏳ futtatandó |
| 7 | `Client_CannotOverrideIdOrOwner` | 1 | ⏳ futtatandó |
| 8 | `Users_CannotSeeOrModifyEachOthersTasks` | 1 | ⏳ futtatandó |
| 9 | `GetTasks_OpenTasksFirst_ThenByDueDate` | 1 | ⏳ futtatandó |
| 10 | `Update_NonExistingTask_ReturnsNotFound` | 1 | ⏳ futtatandó |

**TimeTableTests.cs**

| # | Teszt | Esetek | Eredmény |
|---|---|---|---|
| 1 | `Get_WithoutLogin_ReturnsUnauthorized` | 1 | ⏳ futtatandó |
| 2 | `Create_Update_Delete_FullFlow` | 1 | ⏳ futtatandó |
| 3 | `Create_WithoutColor_UsesDefault` | 1 | ⏳ futtatandó |
| 4 | `Get_IsOrderedByDayThenTime` | 1 | ⏳ futtatandó |
| 5 | `GetByDay_FiltersAndValidates` | 1 | ⏳ futtatandó |
| 6 | `Create_InvalidData_ReturnsBadRequest` | 7 | ⏳ futtatandó |
| 7 | `Create_InvalidColor_ReturnsBadRequest` | 1 | ⏳ futtatandó |
| 8 | `Create_OverlappingLesson_ReturnsConflict` | 1 | ⏳ futtatandó |
| 9 | `Create_AdjacentLessons_AreAllowed` | 1 | ⏳ futtatandó |
| 10 | `Update_SameLesson_DoesNotConflictWithItself` | 1 | ⏳ futtatandó |
| 11 | `Users_HaveSeparateTimetables_AndNoCrossConflicts` | 1 | ⏳ futtatandó |

**AiControllerTests.cs**

| # | Teszt | Esetek | Eredmény |
|---|---|---|---|
| 1 | `Quiz_WithoutLogin_ReturnsUnauthorized` | 1 | ⏳ futtatandó |
| 2 | `Quiz_ValidRequest_ReturnsQuestions` | 1 | ⏳ futtatandó |
| 3 | `Quiz_InvalidRequest_ReturnsBadRequest` | 4 | ⏳ futtatandó |
| 4 | `Quiz_AiServiceError_ReturnsItsStatusAndMessage` | 1 | ⏳ futtatandó |
| 5 | `Quiz_UnexpectedError_ReturnsGeneric500WithoutInternalDetails` | 1 | ⏳ futtatandó |
| 6 | `QuizFromFile_TextFile_ExtractsTextAndReturnsQuiz` | 1 | ⏳ futtatandó |
| 7 | `QuizFromFile_UnsupportedExtension_ReturnsBadRequest` | 1 | ⏳ futtatandó |
| 8 | `QuizFromFile_EmptyText_ReturnsBadRequest` | 1 | ⏳ futtatandó |
| 9 | `QuizFromFile_NoFile_ReturnsBadRequest` | 1 | ⏳ futtatandó |
| 10 | `StudyPlan_UsesCurrentUsersId` | 1 | ⏳ futtatandó |
| 11 | `StudyPlan_InvalidDays_ReturnsBadRequest` | 2 | ⏳ futtatandó |

**AiResponseParserTests.cs**

| # | Teszt | Esetek | Eredmény |
|---|---|---|---|
| 1 | `ExtractJson_RemovesMarkdownFence` | 1 | ⏳ futtatandó |
| 2 | `ExtractJson_InvalidInput_ReturnsEmptyObject` | 3 | ⏳ futtatandó |
| 3 | `ParseQuiz_ValidJson_ReturnsQuestions` | 1 | ⏳ futtatandó |
| 4 | `ParseQuiz_DropsInvalidQuestions` | 1 | ⏳ futtatandó |
| 5 | `ParseQuiz_LimitsToRequestedCount` | 1 | ⏳ futtatandó |
| 6 | `ParseQuiz_NoUsableQuestions_ThrowsAiServiceException` | 3 | ⏳ futtatandó |
| 7 | `ParseStudyPlan_RenumbersAndClamps` | 1 | ⏳ futtatandó |
| 8 | `ParseStudyPlan_InvalidJson_ThrowsAiServiceException` | 1 | ⏳ futtatandó |

**DocumentTextExtractorTests.cs**

| # | Teszt | Esetek | Eredmény |
|---|---|---|---|
| 1 | `Txt_And_Md_AreReadAsUtf8` | 3 | ⏳ futtatandó |
| 2 | `Docx_ParagraphsAreSeparated` | 1 | ⏳ futtatandó |
| 3 | `UnsupportedExtension_Throws` | 3 | ⏳ futtatandó |

### Frontend egységtesztek (`unit/utils.test.js`)

| # | Teszt | Eredmény |
|---|---|---|
| 1 | escapeHtml – a HTML speciális karaktereit kódolja (XSS védelem) | ✅ sikeres |
| 2 | toDateInputValue – ISO dátumból yyyy-mm-dd | ✅ sikeres |
| 3 | daysUntil és dueLabel – határidő számítása | ✅ sikeres |
| 4 | isOverdue – csak a nem kész, lejárt határidejű feladat késik | ✅ sikeres |
| 5 | dayOfWeekIndex – vasárnap 7, hétfő 1 | ✅ sikeres |
| 6 | időpont-kezelés – isValidTime és timeToMinutes | ✅ sikeres |
| 7 | overlaps – órarendi ütközés felismerése | ✅ sikeres |
| 8 | validateTimeTableItem – kötelező mezők, időrend, ütközés | ✅ sikeres |
| 9 | validateRegistration – regisztrációs adatok ellenőrzése | ✅ sikeres |
| 10 | passwordStrength – erősebb jelszó magasabb pontszám | ✅ sikeres |
| 11 | filterTasks – keresés, állapot és prioritás szerinti szűrés | ✅ sikeres |
| 12 | taskStats – statisztikák számítása | ✅ sikeres |
| 13 | upcomingTasks – nyitott feladatok határidő, majd prioritás szerint | ✅ sikeres |
| 14 | scoreQuiz és scoreMessage – kvíz kiértékelése | ✅ sikeres |
| 15 | groupPlanByDay és formatMinutes – tanulási terv csoportosítása | ✅ sikeres |
| 16 | initials és greeting | ✅ sikeres |
| 17 | extractErrorMessage – API hibaválaszok értelmezése | ✅ sikeres |

### Frontend E2E tesztek (Playwright)

| # | Fájl | Teszt | Eredmény |
|---|---|---|---|
| 1 | auth.spec.js | a nyitóoldal betölt és a regisztrációra visz | ✅ sikeres |
| 2 | auth.spec.js | regisztráció űrlapon, majd bejelentkezés és irányítópult | ✅ sikeres |
| 3 | auth.spec.js | bejelentkezés e-mail-címmel is működik | ✅ sikeres |
| 4 | auth.spec.js | kliensoldali validáció: eltérő jelszavak | ✅ sikeres |
| 5 | auth.spec.js | foglalt felhasználónév hibaüzenetet ad | ✅ sikeres |
| 6 | auth.spec.js | hibás jelszóval nem lehet belépni | ✅ sikeres |
| 7 | auth.spec.js | védett oldal bejelentkezés nélkül a belépésre irányít | ✅ sikeres |
| 8 | auth.spec.js | bejelentkezett felhasználót a belépési oldal továbbirányítja | ✅ sikeres |
| 9 | auth.spec.js | kijelentkezés után a védett oldalak nem érhetők el | ✅ sikeres |
| 10 | navigation.spec.js | az oldalsáv menüpontjai a megfelelő oldalra visznek | ✅ sikeres |
| 11 | navigation.spec.js | az irányítópult statisztikái a feladatokból számolódnak | ✅ sikeres |
| 12 | navigation.spec.js | sötét téma be- és kikapcsolható, és megmarad újratöltés után | ✅ sikeres |
| 13 | tasks.spec.js | üres lista üzenet, majd új feladat felvétele | ✅ sikeres |
| 14 | tasks.spec.js | a „Magas” prioritás helyesen „High” értékkel mentődik (BUG-03 regresszió) | ✅ sikeres |
| 15 | tasks.spec.js | cím nélkül nem lehet feladatot menteni | ✅ sikeres |
| 16 | tasks.spec.js | feladat szerkesztése | ✅ sikeres |
| 17 | tasks.spec.js | gyors késznek jelölés és visszaállítás | ✅ sikeres |
| 18 | tasks.spec.js | keresés és szűrés | ✅ sikeres |
| 19 | tasks.spec.js | feladat törlése megerősítéssel | ✅ sikeres |
| 20 | tasks.spec.js | a törlés megszakítható | ✅ sikeres |
| 21 | tasks.spec.js | a felhasználók csak a saját feladataikat látják | ✅ sikeres |
| 22 | tasks.spec.js | XSS: a feladat címében lévő HTML szövegként jelenik meg | ✅ sikeres |
| 23 | timetable.spec.js | új óra felvétele a megfelelő napra | ✅ sikeres |
| 24 | timetable.spec.js | ütköző óra felvétele hibát jelez | ✅ sikeres |
| 25 | timetable.spec.js | a befejezésnek a kezdés után kell lennie | ✅ sikeres |
| 26 | timetable.spec.js | óra szerkesztése kattintással | ✅ sikeres |
| 27 | timetable.spec.js | óra törlése | ✅ sikeres |
| 28 | timetable.spec.js | hétvégi órák esetén a hétvége automatikusan látszik | ✅ sikeres |
| 29 | quiz.spec.js | kvíz generálása témából, kitöltés és kiértékelés | ✅ sikeres |
| 30 | quiz.spec.js | hiányzó válasz esetén megerősítést kér | ✅ sikeres |
| 31 | quiz.spec.js | üres téma esetén hibaüzenet, kérés nélkül | ✅ sikeres |
| 32 | quiz.spec.js | a szerver hibaüzenete megjelenik (pl. hiányzó API-kulcs) | ✅ sikeres |
| 33 | quiz.spec.js | kvíz feltöltött tananyagból | ✅ sikeres |
| 34 | quiz.spec.js | nem támogatott fájltípus elutasítása | ✅ sikeres |
| 35 | studyplan.spec.js | terv generálása és megjelenítése napok szerint csoportosítva | ✅ sikeres |
| 36 | studyplan.spec.js | hiba esetén üzenet jelenik meg | ✅ sikeres |
| 37 | mobil.spec.js | a menü a hamburger gombbal nyitható | ✅ sikeres |
| 38 | mobil.spec.js | a bejelentkezési oldal mobilon is használható | ✅ sikeres |

## 5. Lefedettség követelmények szerint

| Követelmény | Backend teszt | Frontend teszt |
|---|---|---|
| Regisztráció validációval | AuthTests 1–4 | auth.spec 2, 4, 5 · utils `validateRegistration` |
| Bejelentkezés (név / e-mail), hibás jelszó | AuthTests 5–8 | auth.spec 2, 3, 6 |
| Munkamenet, kijelentkezés, védett oldalak | AuthTests 9–11 · Tasks 1 · TimeTable 1 · Ai 1 | auth.spec 7, 8, 9 |
| Feladat CRUD + validáció | TasksTests 2–7, 10 | tasks.spec 1–5, 7, 8 |
| Feladat szűrés, rendezés | TasksTests 9 | tasks.spec 6 · utils `filterTasks`, `upcomingTasks` |
| Adatelkülönítés felhasználónként | TasksTests 8 · TimeTableTests 11 · Ai `StudyPlan_UsesCurrentUsersId` | tasks.spec 9 |
| Overposting védelem | TasksTests 7 | – |
| Órarend CRUD, rendezés, napi szűrés | TimeTableTests 2–5 | timetable.spec 1, 4, 5, 6 |
| Órarend validáció, ütközés | TimeTableTests 6–10 | timetable.spec 2, 3 · utils `overlaps`, `validateTimeTableItem` |
| AI-kvíz témából | AiControllerTests 2–5 | quiz.spec 1–4 · utils `scoreQuiz` |
| AI-kvíz fájlból | AiControllerTests 6–9 · DocumentTextExtractorTests | quiz.spec 5, 6 |
| AI-válasz ellenőrzése | AiResponseParserTests | – |
| Tanulási terv | AiControllerTests 10–11 | studyplan.spec 1, 2 · utils `groupPlanByDay` |
| Irányítópult statisztika | – | navigation.spec 2 · utils `taskStats` |
| XSS-védelem | – | tasks.spec 10 · utils `escapeHtml` |
| Hibaüzenetek kiszivárgása | AiControllerTests 5 | – |
| Reszponzív / mobil | – | mobil.spec 1, 2 |
| Sötét téma | – | navigation.spec 3 |

## 6. Manuális tesztelési ellenőrzőlista (élesítés előtt)

| # | Lépés | Elvárt eredmény | OK? |
|---|---|---|---|
| 1 | `dotnet run`, majd a `http://localhost:5024` megnyitása | A nyitóoldal betölt | ☐ |
| 2 | Regisztráció, majd bejelentkezés | Az irányítópult a felhasználó nevével jelenik meg | ☐ |
| 3 | Feladat felvétele határidővel | Megjelenik a listában és az irányítópulton | ☐ |
| 4 | Óra felvétele a mai napra | Megjelenik az órarendben és a „Mai óráid” blokkban | ☐ |
| 5 | AI-kvíz témából (beállított API-kulccsal) | Valódi kérdések jönnek, a kiértékelés működik | ☐ |
| 6 | AI-kvíz egy saját PDF/DOCX jegyzetből | A kérdések a jegyzet tartalmára vonatkoznak | ☐ |
| 7 | Tanulási terv | Napokra bontott terv, a foglalt órákat elkerüli | ☐ |
| 8 | Kijelentkezés, majd a `feladatok.html` címre lépés | Visszairányít a belépésre | ☐ |
| 9 | Második felhasználóval belépés | Az első felhasználó adatai nem látszanak | ☐ |
| 10 | Mobil nézet (böngésző fejlesztői eszköz, 390 px) | A menü hamburger gombbal nyílik, minden használható | ☐ |
| 11 | Sötét téma be/ki | Minden oldal olvasható marad | ☐ |
