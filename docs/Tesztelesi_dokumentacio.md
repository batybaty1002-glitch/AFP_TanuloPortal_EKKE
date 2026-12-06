# Tesztelési dokumentáció – TanulóPortál

| | |
|---|---|
| **Projekt** | TanulóPortál webalkalmazás (AFP_TanuloPortal_EKKE) |
| **Dokumentumverzió** | 2.2 |
| **Utolsó frissítés** | 2026. 12. 01. |
| **Tesztmappa** | `Tesztelés/Backend teszt`, `Tesztelés/Frontend teszt` |
| **Automatizált tesztek felelőse** | Kocsis Dominik |
| **Manuális tesztek felelőse** | Vas Olivér |
| **Kapcsolódó dokumentumok** | [Funkcionális specifikáció](Funkcionalis_specifikacio.md) (F-azonosítók), [Bugriport](Bugriport.md) (BUG-azonosítók), [Rendszerterv](Rendszerterv.md) |

**Dokumentumtörténet**

| Verzió | Dátum | Változás |
|---|---|---|
| 2.0 | 2026. 11. 27. | Első változat: tesztstratégia, futtatás, tesztesetek, eredmények. |
| 2.1 | 2026. 12. 01. | Felelősök: automatizált tesztek – Kocsis Dominik, manuális tesztek – Vas Olivér. Eredmények: backend 84 / 84, E2E a valódi backenddel 38 / 38 sikeres. Tesztkörnyezet; az E2E hivatkozások egységes sorszámozása; a lefedettség a Funkcionális specifikáció F-azonosítói szerint; a hibák regressziós tesztjei (BUG → teszt); nem lefedett területek; a manuális ellenőrzőlista jegyzőkönyvként kitölthető. |
| 2.2 | 2026. 12. 01. | A projektátvizsgálás (BUG-33 – BUG-45) javításainak tesztjei: 17 új backend teszteset (101 összesen, köztük a PDF- és PPTX-kinyerés és a 404-es kezelés), 2 új E2E teszt (40 összesen). Az összesítés nem számolja kétszer az E2E teszteket. Az E2E futás ideiglenes adatbázist használ. Eredmények: backend 101 / 101, E2E a valódi backenddel 40 / 40 sikeres. |

## 1. Tesztstratégia

A tesztelés három szinten (egység-, integrációs és végponttól végpontig tartó, azaz E2E teszt), négy tesztcsomagban történik:

| Szint | Eszköz | Mit ellenőriz | Futás helye |
|---|---|---|---|
| **Backend integrációs tesztek** | xUnit + `WebApplicationFactory` | A valódi ASP.NET Core alkalmazást indítja memóriában, saját ideiglenes SQLite adatbázissal, és HTTP-kérésekkel teszteli az API-t: hitelesítés, jogosultság, validáció, CRUD, adatelkülönítés, hibakezelés | .NET 10 SDK |
| **Backend egységtesztek** | xUnit | Az AI-válasz feldolgozó (`AiResponseParser`) és a dokumentum-szövegkinyerő (`DocumentTextExtractor`) önállóan | .NET 10 SDK |
| **Frontend egységtesztek** | Node.js beépített tesztfuttató (`node:test`) | A `wwwroot/js/utils.js` tiszta függvényei: dátumok, validáció, szűrés, statisztika, kvízpontozás, XSS-escape | Node.js 18+ (külső csomag nélkül) |
| **Frontend E2E tesztek** | Playwright | Valódi böngészőben a felhasználói folyamatok: regisztráció, belépés, feladatok, órarend, kvíz, tanulási terv, mobil nézet | Node.js + Chromium |

**Az AI kiváltása a tesztekben:** a tesztek nem hívják a valódi Groq API-t (nem kell hozzájuk internet vagy API-kulcs, és az eredmény determinisztikus). A backend tesztek a `FakeAiService`-t használják, az E2E tesztek a böngészőben adják meg az AI-válaszokat (`page.route`).

### 1.1 Tesztkörnyezet

| Elem | Automatizált tesztek (fejlesztő) | Csapat gépe (kitöltendő) |
|---|---|---|
| Operációs rendszer | Linux (konténer) | Windows |
| .NET SDK | – (nem volt telepítve, a backend tesztek ezért nem futottak) | .NET 10 (`net10.0`) |
| Node.js | 22.x | 26.14.0 |
| Böngésző | Google Chrome (Playwright, asztali profil és Pixel 7 mobil emuláció) | Chromium 159 (Playwright „Chrome for Testing”, asztali és Pixel 7 profil); manuálisan: Chrome, Edge, Firefox |
| Backend az E2E tesztekhez | Node.js mock szerver (`mock-server.js`) | valódi ASP.NET Core backend (`npm run test:e2e`, `http://localhost:5199`) |
| Adatbázis | ideiglenes SQLite fájl tesztosztályonként (backend), memória (mock) | ideiglenes SQLite (backend), futásonként új ideiglenes adatbázis a rendszer temp mappájában (E2E) |
| AI-szolgáltatás | kiváltva (`FakeAiService`, `page.route`) | kiváltva; a valódi Groq-hívás csak a manuális ellenőrzőlistában |
| Tesztelő | Claude (AI-asszisztens) | Kocsis Dominik (automatizált tesztek) |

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
npm run test:e2e                 # E2E a valódi backend ellen: elindítja a `dotnet run`-t egy új, ideiglenes adatbázissal
npm run test:e2e:mock            # E2E .NET nélkül, a Node.js mock szerverrel
npm run test:e2e:headed          # E2E látható böngészőablakkal
npm run report                   # HTML jelentés megnyitása az utolsó futásról
```

Megjegyzés: a `test:e2e` első futásakor a .NET projekt lefordul, ez 1–2 percig is eltarthat. Az E2E adatbázis minden futáskor új fájl a rendszer ideiglenes mappájában (`%TEMP%\tanuloportal-e2e`), így a tesztek nem hagynak nyomot a projektmappában. (A 2.1 előtti változat a projekt gyökerébe írt `e2e-test.db` fájlt; ha ilyen maradt, a `-shm` és `-wal` párjával együtt törölhető.)

**Mock szerver:** a `node mock-server.js` paranccsal a frontend .NET nélkül is kipróbálható a `http://localhost:5198` címen. Az adatokat memóriában tárolja, az AI-végpontok mintaválaszt adnak.

## 3. Eredmények

| Tesztcsomag | Tesztesetek | Eredmény | Megjegyzés |
|---|---|---|---|
| Tesztcsomag | Tesztesetek | Eredmény | Megjegyzés |
|---|---|---|---|
| Frontend egységtesztek | 17 | ✅ **17 / 17 sikeres** | Node.js 22, 2026. 12. 01. |
| Frontend E2E – mock szerverrel | 40 (38 asztali + 2 mobil) | ✅ **40 / 40 sikeres** | Fejlesztői gép (Linux, Chrome), 2026. 12. 01., futási idő: 29,9 mp |
| Backend (xUnit) | 67 tesztmetódus, **101 eset** | ✅ **101 / 101 sikeres** | A csapat gépén (Windows, .NET 10), 2026. 12. 01.; `dotnet test "Tesztelés/Backend teszt"`, futási idő: 10,5 mp |
| Frontend E2E – valódi backenddel | 40 (38 asztali + 2 mobil) | ✅ **40 / 40 sikeres** | A csapat gépén (Windows, Node.js 26.14, Chromium 159, .NET 10), 2026. 12. 01.; `npm run test:e2e`, futási idő: 50,1 mp |

**Összesítés:** a tesztkészlet **158 különböző tesztből** áll: 101 backend teszteset, 17 frontend egységteszt és 40 E2E teszt, és **mind sikeres**. Az E2E tesztek ugyanazok, akár a mock szerverrel, akár a valódi backenddel futnak, ezért csak egyszer számítanak (a futások száma ennél több). A tesztek újrafuttatása után a táblázatot frissíteni kell. Ha valamelyik teszt elbukik, rögzítsétek a [Bugriportban](Bugriport.md) új azonosítóval.

**A backend tesztek futtatásának kimenete (2026. 12. 01.):**

```
[xUnit.net 00:00:09.13]   Finished:    TanuloPortal.Tests
  TanuloPortal.Tests test net10.0 succeeded (10,6s)

Test summary: total: 101; failed: 0; succeeded: 101; skipped: 0; duration: 10,5s
Build succeeded in 20,9s
```

**Az E2E tesztek futtatásának kimenete a valódi backenddel (2026. 12. 01.):**

```
> tanuloportal-frontend-teszt@1.0.0 test:e2e
> playwright test
  …
  ✓ 40 [mobil] › e2e\mobil.spec.js:22:5 › Mobil nézet › a bejelentkezési oldal mobilon is használható

  40 passed (50.1s)
```

A Playwright a tesztfájlokat ábécérendben futtatja, ezért a kimenet sorszámai eltérnek a 4. fejezet táblázatának sorszámaitól. A dokumentumban mindenhol a 4. fejezet számozása (E2E #) érvényes.

A backend tesztek sikeres futása egyben azt is igazolja, hogy a projekt (a `TanuloPortal.csproj` és a tesztprojekt is) hiba nélkül lefordul, az 5 migráció egy üres adatbázison helyesen lefut (minden tesztosztály új adatbázist hoz létre), és a modell egyezik a migrációkkal (2.2 óta eltérés esetén az alkalmazás el sem indul, BUG-34).

### Az E2E tesztek fejlesztése során talált és javított hibák
- A tesztírás közben két felületi elrendezési hiba derült ki: a rácsban lévő kártyák függőlegesen elcsúsztak, és a heti órarend nem fért ki egy keskeny oszlopban (lemaradt a péntek). Mindkettő javítva lett: a rácsokban nincs extra margó, az órarend teljes szélességű lett. Ezek a javítások már az első kiadásban benne vannak, ezért külön BUG-azonosítót nem kaptak.
- Három E2E teszt kezdetben a teszt saját hibája miatt bukott el: a „Prioritás” és az „Állapot” címke a szűrőmezőkre is illeszkedett. A tesztek pontos címkeegyezést kaptak.

## 4. Tesztesetek

### Backend tesztesetek

A 2.2-ben bekerült tesztek: AuthTests 12–13 (és a 4. új esete), TasksTests 11–13, AiControllerTests 12–13, DocumentTextExtractorTests 4–5 és a teljes FallbackTests.

**AuthTests.cs**

| # | Teszt | Esetek | Eredmény |
|---|---|---|---|
| 1 | `Register_ValidData_ReturnsOk` | 1 | ✅ sikeres |
| 2 | `Register_DuplicateUsername_ReturnsConflict` | 1 | ✅ sikeres |
| 3 | `Register_DuplicateEmail_CaseInsensitive_ReturnsConflict` | 1 | ✅ sikeres |
| 4 | `Register_InvalidData_ReturnsBadRequest` | 6 | ✅ sikeres |
| 5 | `Login_WithUsername_SetsAuthCookie` | 1 | ✅ sikeres |
| 6 | `Login_WithEmail_Works` | 1 | ✅ sikeres |
| 7 | `Login_WrongPassword_ReturnsUnauthorized` | 1 | ✅ sikeres |
| 8 | `Login_UnknownUser_ReturnsUnauthorized` | 1 | ✅ sikeres |
| 9 | `Me_WithoutLogin_ReturnsUnauthorized` | 1 | ✅ sikeres |
| 10 | `Me_AfterLogin_ReturnsCurrentUser` | 1 | ✅ sikeres |
| 11 | `Logout_ClearsSession` | 1 | ✅ sikeres |
| 12 | `Register_DuplicateUsername_DifferentCase_ReturnsConflict` | 1 | ✅ sikeres |
| 13 | `Login_UsernameIsCaseInsensitive` | 1 | ✅ sikeres |

**TasksTests.cs**

| # | Teszt | Esetek | Eredmény |
|---|---|---|---|
| 1 | `Endpoints_WithoutLogin_ReturnUnauthorized` | 4 | ✅ sikeres |
| 2 | `NewUser_HasEmptyTaskList` | 1 | ✅ sikeres |
| 3 | `Create_Read_Update_Delete_FullFlow` | 1 | ✅ sikeres |
| 4 | `Create_DefaultsStatusAndPriority` | 1 | ✅ sikeres |
| 5 | `Create_InvalidData_ReturnsBadRequest` | 5 | ✅ sikeres |
| 6 | `Create_TooLongTitle_ReturnsBadRequest` | 1 | ✅ sikeres |
| 7 | `Client_CannotOverrideIdOrOwner` | 1 | ✅ sikeres |
| 8 | `Users_CannotSeeOrModifyEachOthersTasks` | 1 | ✅ sikeres |
| 9 | `GetTasks_OpenTasksFirst_ThenByDueDate` | 1 | ✅ sikeres |
| 10 | `Update_NonExistingTask_ReturnsNotFound` | 1 | ✅ sikeres |
| 11 | `Create_NullStatusAndPriority_UsesDefaults` | 1 | ✅ sikeres |
| 12 | `Create_DueDateOutOfRange_ReturnsBadRequest` | 2 | ✅ sikeres |
| 13 | `Create_MalformedJson_ReturnsHungarianValidationError` | 1 | ✅ sikeres |

**TimeTableTests.cs**

| # | Teszt | Esetek | Eredmény |
|---|---|---|---|
| 1 | `Get_WithoutLogin_ReturnsUnauthorized` | 1 | ✅ sikeres |
| 2 | `Create_Update_Delete_FullFlow` | 1 | ✅ sikeres |
| 3 | `Create_WithoutColor_UsesDefault` | 1 | ✅ sikeres |
| 4 | `Get_IsOrderedByDayThenTime` | 1 | ✅ sikeres |
| 5 | `GetByDay_FiltersAndValidates` | 1 | ✅ sikeres |
| 6 | `Create_InvalidData_ReturnsBadRequest` | 7 | ✅ sikeres |
| 7 | `Create_InvalidColor_ReturnsBadRequest` | 1 | ✅ sikeres |
| 8 | `Create_OverlappingLesson_ReturnsConflict` | 1 | ✅ sikeres |
| 9 | `Create_AdjacentLessons_AreAllowed` | 1 | ✅ sikeres |
| 10 | `Update_SameLesson_DoesNotConflictWithItself` | 1 | ✅ sikeres |
| 11 | `Users_HaveSeparateTimetables_AndNoCrossConflicts` | 1 | ✅ sikeres |

**AiControllerTests.cs**

| # | Teszt | Esetek | Eredmény |
|---|---|---|---|
| 1 | `Quiz_WithoutLogin_ReturnsUnauthorized` | 1 | ✅ sikeres |
| 2 | `Quiz_ValidRequest_ReturnsQuestions` | 1 | ✅ sikeres |
| 3 | `Quiz_InvalidRequest_ReturnsBadRequest` | 4 | ✅ sikeres |
| 4 | `Quiz_AiServiceError_ReturnsItsStatusAndMessage` | 1 | ✅ sikeres |
| 5 | `Quiz_UnexpectedError_ReturnsGeneric500WithoutInternalDetails` | 1 | ✅ sikeres |
| 6 | `QuizFromFile_TextFile_ExtractsTextAndReturnsQuiz` | 1 | ✅ sikeres |
| 7 | `QuizFromFile_UnsupportedExtension_ReturnsBadRequest` | 1 | ✅ sikeres |
| 8 | `QuizFromFile_EmptyText_ReturnsBadRequest` | 1 | ✅ sikeres |
| 9 | `QuizFromFile_NoFile_ReturnsBadRequest` | 1 | ✅ sikeres |
| 10 | `StudyPlan_UsesCurrentUsersId` | 1 | ✅ sikeres |
| 11 | `StudyPlan_InvalidDays_ReturnsBadRequest` | 2 | ✅ sikeres |
| 12 | `Quiz_NullTopic_ReturnsHungarianMessage` | 1 | ✅ sikeres |
| 13 | `StudyPlan_TooLongFocusNote_ReturnsBadRequest` | 1 | ✅ sikeres |

**AiResponseParserTests.cs**

| # | Teszt | Esetek | Eredmény |
|---|---|---|---|
| 1 | `ExtractJson_RemovesMarkdownFence` | 1 | ✅ sikeres |
| 2 | `ExtractJson_InvalidInput_ReturnsEmptyObject` | 3 | ✅ sikeres |
| 3 | `ParseQuiz_ValidJson_ReturnsQuestions` | 1 | ✅ sikeres |
| 4 | `ParseQuiz_DropsInvalidQuestions` | 1 | ✅ sikeres |
| 5 | `ParseQuiz_LimitsToRequestedCount` | 1 | ✅ sikeres |
| 6 | `ParseQuiz_NoUsableQuestions_ThrowsAiServiceException` | 4 | ✅ sikeres |
| 7 | `ParseStudyPlan_RenumbersAndClamps` | 1 | ✅ sikeres |
| 8 | `ParseStudyPlan_InvalidJson_ThrowsAiServiceException` | 1 | ✅ sikeres |

**DocumentTextExtractorTests.cs**

| # | Teszt | Esetek | Eredmény |
|---|---|---|---|
| 1 | `Txt_And_Md_AreReadAsUtf8` | 3 | ✅ sikeres |
| 2 | `Docx_ParagraphsAreSeparated` | 1 | ✅ sikeres |
| 3 | `UnsupportedExtension_Throws` | 3 | ✅ sikeres |
| 4 | `Pdf_TextIsExtracted` | 1 | ✅ sikeres |
| 5 | `Pptx_TextOfEverySlideIsExtracted` | 1 | ✅ sikeres |

**FallbackTests.cs** (új)

| # | Teszt | Esetek | Eredmény |
|---|---|---|---|
| 1 | `Root_ServesIndexHtml` | 1 | ✅ sikeres |
| 2 | `StaticFiles_AreServed` | 3 | ✅ sikeres |
| 3 | `UnknownPage_Returns404Html` | 1 | ✅ sikeres |
| 4 | `UnknownApiEndpoint_Returns404Json` | 1 | ✅ sikeres |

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

Az új tesztek (39, 40) a lista végére kerültek, hogy a korábbi sorszámok és a rájuk mutató hivatkozások ne változzanak. Az „Eredmény” oszlop a valódi backenddel végzett utolsó futást mutatja (2026. 12. 01., 40 / 40).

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
| 14 | tasks.spec.js | a „Magas” prioritás helyesen „High” értékkel mentődik (BUG-10 regresszió) | ✅ sikeres |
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
| 39 | auth.spec.js | a jelszó megjeleníthető és újra elrejthető | ✅ sikeres |
| 40 | navigation.spec.js | ismeretlen címre a 404-es oldal jelenik meg | ✅ sikeres |

## 5. Lefedettség követelmények szerint

Az F-azonosítók a [Funkcionális specifikációra](Funkcionalis_specifikacio.md) hivatkoznak. A backend tesztek sorszáma az adott tesztosztály táblázatára, az E2E tesztek sorszáma (E2E #) a 4. fejezet egységes, 1–40-ig tartó számozására vonatkozik.

| Funkció | Backend teszt | Frontend egységteszt | E2E # |
|---|---|---|---|
| F-01 Regisztráció validációval | AuthTests 1–4, 12 | `validateRegistration`, `passwordStrength` | 2, 4, 5, 39 |
| F-02 Bejelentkezés (név / e-mail), hibás jelszó | AuthTests 5–8, 13 | – | 2, 3, 6, 39 |
| F-03 Munkamenet, kijelentkezés, védett oldalak | AuthTests 9–11 · TasksTests 1 · TimeTableTests 1 · AiControllerTests 1 | – | 7, 8, 9 |
| F-04 Listázás, keresés, szűrés, rendezés | TasksTests 2, 9 | `filterTasks`, `upcomingTasks`, `dueLabel`, `isOverdue` | 13, 18 |
| F-05 Új feladat, validáció | TasksTests 3–7, 11–13 | – | 13, 14, 15 |
| F-06 Módosítás, kész jelölés | TasksTests 3, 10 | – | 16, 17 |
| F-07 Törlés | TasksTests 3 | – | 19, 20 |
| Adatelkülönítés felhasználónként | TasksTests 8 · TimeTableTests 11 · AiControllerTests 10 | – | 21 |
| Overposting védelem | TasksTests 7 | – | – |
| F-08 Órarend CRUD, rendezés, napi szűrés | TimeTableTests 2–5 | `dayOfWeekIndex` | 23, 26, 27, 28 |
| F-08 Órarend validáció, ütközés | TimeTableTests 6–10 | `overlaps`, `validateTimeTableItem`, `isValidTime` | 24, 25 |
| F-09 AI-kvíz témából | AiControllerTests 2–5, 12 | `scoreQuiz`, `scoreMessage` | 29–32 |
| F-10 AI-kvíz fájlból | AiControllerTests 6–9 · DocumentTextExtractorTests 1–5 | – | 33, 34 |
| AI-válasz ellenőrzése | AiResponseParserTests 1–8 | – | – |
| F-11 Hibaüzenetek, XSS, belső részletek elrejtése | AiControllerTests 4, 5 · TasksTests 13 · FallbackTests 3, 4 | `extractErrorMessage`, `escapeHtml` | 22, 32, 36, 40 |
| F-12 Irányítópult | – | `taskStats`, `upcomingTasks`, `greeting`, `initials` | 10, 11 |
| F-13 Tanulási terv | AiControllerTests 10, 11, 13 | `groupPlanByDay`, `formatMinutes` | 35, 36 |
| F-14 Sötét téma, mobilnézet | – | – | 12, 37, 38 |
| Statikus oldalak, nyitóoldal, 404 | FallbackTests 1–4 | – | 1, 40 |

## 6. Hibák regressziós tesztjei

Az alábbi tesztek a [Bugriport](Bugriport.md) javított hibáinak újbóli előfordulását szűrik ki. Ha egy ilyen teszt elbukik, a hiba visszatért.

| Hiba | Rövid leírás | Ellenőrző teszt(ek) |
|---|---|---|
| BUG-02 | Érvénytelen kérdésszám (0) | AiControllerTests 3 (`questionCount` 0 és 11) |
| BUG-08 | A regisztráció gombja nem működött | E2E 2 |
| BUG-09 | A kvízoldal nem működött | E2E 29–34 |
| BUG-10 | `Hihg` prioritás | TasksTests 5 (`"Hihg"` eset) · E2E 14 |
| BUG-13 | Nem volt munkamenet, nyitott API | AuthTests 9–11 · TasksTests 1 · TimeTableTests 1 · AiControllerTests 1 · E2E 7, 9 |
| BUG-14 | Nem volt validáció regisztrációnál | AuthTests 4 |
| BUG-15 | Az adatok nem voltak felhasználóhoz kötve | TasksTests 8 · TimeTableTests 11 · E2E 21 |
| BUG-16 | Overposting | TasksTests 7 |
| BUG-17 | Belső hibaüzenet kiszivárgása | AiControllerTests 5 |
| BUG-19 | Érthetetlen hiba hiányzó API-kulcsnál | AiControllerTests 4 · E2E 32 |
| BUG-20 | DOCX bekezdések egybefolytak | DocumentTextExtractorTests 2 |
| BUG-21 | Ellenőrizetlen AI-válasz | AiResponseParserTests 3–8 |
| BUG-22 | Nem volt nyitóoldal (`/` → 404) | E2E 1 |
| BUG-23 | Nem volt órarend- és tanulásiterv-felület | E2E 23–28, 35, 36 |
| BUG-26 | Nem volt időrend- és ütközésvizsgálat | TimeTableTests 6, 8, 9, 10 · E2E 24, 25 |
| BUG-28 | A kvízoldalról nem lehetett kilépni | E2E 9, 10 (a közös oldalsáv minden oldalon) |
| BUG-29 | A tanulási terv mások adatait is felhasználta | AiControllerTests 10 |
| BUG-30 | Egyediség csak alkalmazásszinten | AuthTests 2, 3 |
| BUG-33 | Kis- és nagybetű-érzékeny felhasználónév | AuthTests 12, 13 |
| BUG-34 | Elnyomott „függőben lévő modellváltozás” figyelmeztetés | minden backend teszt indulása |
| BUG-35 | PDF- és PPTX-kinyerés | DocumentTextExtractorTests 4, 5 |
| BUG-36 | Angol hibaüzenetek | TasksTests 11, 13 · AiControllerTests 12 |
| BUG-37 | Korlátlan fókuszszöveg | AiControllerTests 13 |
| BUG-39 | Pont nélküli e-mail-domain | AuthTests 4 (`valaki@domain` eset) |
| BUG-40 | Határidő értékhatára | TasksTests 12 |
| BUG-41 | Nem volt 404-es oldal | FallbackTests 1–4 · E2E 40 |
| BUG-45 | Jelszó-megjelenítő | E2E 39 |

A többi hibához (pl. BUG-01, BUG-03 – BUG-07: környezeti és konfigurációs hibák; BUG-11, BUG-12, BUG-18, BUG-24, BUG-25, BUG-27, BUG-31, BUG-32, BUG-38, BUG-42 – BUG-44) nincs külön automatizált teszt: ezek kódátnézéssel, illetve a manuális ellenőrzőlistával ellenőrizhetők.

## 7. Nem lefedett területek

Ezeket a részeket jelenleg egyik automatizált teszt sem ellenőrzi. Érdemes velük kezdeni, ha a csapat bővíti a teszteket.

| Terület | Miért nincs teszt | Javaslat |
|---|---|---|
| Valódi Groq API-hívás (`AiService.SendChatAsync`, a hibakódok leképezése: 401 → 503, 429, időtúllépés → 504) | A tesztek szándékosan kiváltják az AI-t | Egységteszt hamis `HttpMessageHandler`-rel; manuálisan: ellenőrzőlista 5–7. pont |
| A prompt tartalma (pl. a tanulási terv csak a saját feladatokat és a mai dátumot tartalmazza-e) | Az `AiService` a hamis AI miatt nem fut | Egységteszt, ami a hamis handlerrel elkapja a kimenő kérés törzsét |
| Az `AddUserOwnership` és a `NormalizeUserData` migráció régi adatokkal | Kézzel, SQLite-on ellenőrizve (a régi adatok az első felhasználóhoz kerülnek, `Hihg` → `High`; ütköző nevek `_Id` utótagot kapnak, `8:00` → `08:00`), automatizált teszt nincs | Integrációs teszt, ami egy korábbi migrációig felépíti az adatbázist, adatot tölt be, majd lefuttatja a többit |
| 10 MB-os fájlméret-korlát, 200 karakteres téma-korlát | – | Egy-egy AiControllerTests eset |
| Böngészők közti eltérések (Firefox, Edge, Safari) | Az E2E csak Chromiumon fut | `playwright.config.js`: `firefox` és `webkit` projekt hozzáadása |
| Terhelés, egyidejű használat | Iskolai projektnél nem cél | – |

## 8. Manuális tesztelési ellenőrzőlista (élesítés előtt)

Kitöltendő jegyzőkönyv. **Felelős:** Vas Olivér · Végrehajtás dátuma: 2026.12.01. · Böngésző: Google Chrome

| # | Kapcsolódó funkció | Lépés | Elvárt eredmény | Tényleges eredmény | OK? |
|---|---|---|---|---|---|
| 1 | – | `dotnet run`, majd a `http://localhost:5024` megnyitása | A nyitóoldal betölt, a konzolban nincs hiba | A nyitóoldal betölt, a konzolban nincs hiba| ✅ |
| 2 | F-01, F-02 | Regisztráció, majd bejelentkezés | Az irányítópult a felhasználó nevével jelenik meg | Az irányítópult a felhasználó nevével jelenik meg| ✅ |
| 3 | F-05, F-12 | Feladat felvétele határidővel | Megjelenik a listában és az irányítópulton | Megjelenik a listában és az irányítópulton| ✅ |
| 4 | F-08, F-12 | Óra felvétele a mai napra | Megjelenik az órarendben és a „Mai óráid” blokkban | Megjelenik az órarendben és a „Mai óráid” blokkban| ✅ |
| 5 | F-09 | AI-kvíz témából (beállított API-kulccsal) | Valódi kérdések jönnek, a kiértékelés működik | Valódi kérdések jönnek, a kiértékelés működik| ✅ |
| 6 | F-10 | AI-kvíz egy saját PDF és egy PPTX jegyzetből | A kérdések a jegyzet tartalmára vonatkoznak | A kérdések a jegyzet tartalmára vonatkoznak| ✅ |
| 7 | F-13 | Tanulási terv | Napokra bontott terv, a foglalt órákat elkerüli, a mai naptól indul | Napokra bontott terv generálódott a mai dátummal kezdődően, az órarendi elfoglaltságokat kihagyva.| ✅ |
| 8 | F-11 | AI-kvíz API-kulcs nélkül (`dotnet user-secrets remove "GroqSettings:ApiKey"`, újraindítás) | „Az AI szolgáltatás nincs beállítva…” üzenet, a többi funkció működik | Megjelent az ’Az AI szolgáltatás nincs beállítva...’ hibaüzenet, az alkalmazás többi része hiba nélkül használható maradt.| ✅ |
| 9 | F-03 | Kijelentkezés, majd a `feladatok.html` címre lépés | Visszairányít a belépésre | Visszairányít a kezdőoldalra| ✅ |
| 10 | F-03 | Második felhasználóval belépés | Az első felhasználó adatai nem látszanak | Az első felhasználó adatai nem látszanak| ✅ |
| 11 | F-14 | Mobil nézet (böngésző fejlesztői eszköz, 390 px) | A menü hamburger gombbal nyílik, minden használható | Minden megfelelőenműködik , mobilon teljes mértékben kezelhető| ✅ |
| 12 | F-14 | Sötét téma be/ki | Minden oldal olvasható marad | Minden oldal olvasható marad| ✅ |
| 13 | – | Ugyanez Firefoxban és Edge-ben (1–4. lépés) | Azonos működés | Azonos működés| ✅ |
