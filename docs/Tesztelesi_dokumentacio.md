# Tesztelési dokumentáció – TanulóPortál

| | |
|---|---|
| **Projekt** | TanulóPortál webalkalmazás (AFP_TanuloPortal_EKKE) |
| **Dokumentumverzió** | 2.3 |
| **Utolsó frissítés** | 2026. 12. 06. |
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
| 2.3 | 2026. 12. 06. | Új tesztek a Dokumentumtárhoz (F-15) és az Időzítőhöz (F-16): `DocumentsTests` (12 tesztmetódus, 19 eset; 120 backend eset összesen), `documents.spec.js` (10) és `timer.spec.js` (8) E2E teszt (58 összesen). A mock szerver kiegészült a dokumentumtár végpontjaival. A lefedettség és a manuális ellenőrzőlista kiegészült az új funkciókkal; a nem lefedett területek közé kerültek a csapat új, teszt nélküli felületi bővítései. Eredmények: frontend egységtesztek 17 / 17, E2E a mock szerverrel 56 / 58 (két régi teszt a felület változása miatt elbukik, ld. 3.1). A backend tesztek és a valódi backenddel futó E2E tesztek új futtatása kitöltendő. |

## 1. Tesztstratégia

A tesztelés három szinten (egység-, integrációs és végponttól végpontig tartó, azaz E2E teszt), négy tesztcsomagban történik:

| Szint | Eszköz | Mit ellenőriz | Futás helye |
|---|---|---|---|
| **Backend integrációs tesztek** | xUnit + `WebApplicationFactory` | A valódi ASP.NET Core alkalmazást indítja memóriában, saját ideiglenes SQLite adatbázissal, és HTTP-kérésekkel teszteli az API-t: hitelesítés, jogosultság, validáció, CRUD, adatelkülönítés, hibakezelés | .NET 10 SDK |
| **Backend egységtesztek** | xUnit | Az AI-válasz feldolgozó (`AiResponseParser`) és a dokumentum-szövegkinyerő (`DocumentTextExtractor`) önállóan | .NET 10 SDK |
| **Frontend egységtesztek** | Node.js beépített tesztfuttató (`node:test`) | A `wwwroot/js/utils.js` tiszta függvényei: dátumok, validáció, szűrés, statisztika, kvízpontozás, XSS-escape | Node.js 18+ (külső csomag nélkül) |
| **Frontend E2E tesztek** | Playwright | Valódi böngészőben a felhasználói folyamatok: regisztráció, belépés, feladatok, órarend, dokumentumtár, kvíz, tanulási terv, időzítő, mobil nézet | Node.js + Chromium |

**Az AI kiváltása a tesztekben:** a tesztek nem hívják a valódi Groq API-t (nem kell hozzájuk internet vagy API-kulcs, és az eredmény determinisztikus). A backend tesztek a `FakeAiService`-t használják, az E2E tesztek a böngészőben adják meg az AI-válaszokat (`page.route`).

**Az idő kiváltása az időzítő tesztjeiben:** az időzítő tesztjei a Playwright óráját (`page.clock`) használják, így a perceket nem kell kivárni, az idő előretekerhető, és az eredmény determinisztikus.

**Feltöltött fájlok a backend tesztekben:** a `DocumentsTests` a valódi `DocumentStorageService`-t használja, ezért a tesztfájlok a projekt `App_Data/uploads` mappájába kerülnek. A fájlos tesztek a végén törlik a dokumentumot, így a fájl sem marad meg (a mappa nincs verziókövetésben).

### 1.1 Tesztkörnyezet

| Elem | Automatizált tesztek (fejlesztő) | Csapat gépe (kitöltendő) |
|---|---|---|
| Operációs rendszer | Linux (konténer) | Windows |
| .NET SDK | – (nem volt telepítve, a backend tesztek ezért nem futottak) | .NET 10 (`net10.0`) |
| Node.js | 22.23 | 26.14.0 |
| Böngésző | Google Chrome for Testing 158 (Playwright, asztali profil és Pixel 7 mobil emuláció) | Chromium 159 (Playwright „Chrome for Testing”, asztali és Pixel 7 profil); manuálisan: Chrome, Edge, Firefox |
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

**Mock szerver:** a `node mock-server.js` paranccsal a frontend .NET nélkül is kipróbálható a `http://localhost:5198` címen. Az adatokat (a dokumentumtárba feltöltött fájlokat is) memóriában tárolja, az AI-végpontok mintaválaszt adnak.

## 3. Eredmények

| Tesztcsomag | Tesztesetek | Eredmény | Megjegyzés |
|---|---|---|---|
| Frontend egységtesztek | 17 | ✅ **17 / 17 sikeres** | Node.js 22.23, fejlesztői gép (Linux), 2026. 12. 06. |
| Frontend E2E – mock szerverrel | 58 (56 asztali + 2 mobil) | ⚠️ **56 / 58 sikeres** | Fejlesztői gép (Linux, Chrome for Testing 158), 2026. 12. 06., futási idő: 1,3 perc. Elbukik: E2E 13 és 29 (ld. 3.1). Az új tesztek (41–58) mind sikeresek. |
| Backend (xUnit) | 79 tesztmetódus, **120 eset** | ⏳ **kitöltendő** | Az új `DocumentsTests` (19 eset) még nem futott, mert a fejlesztői gépen nincs .NET. Előző futás: 101 / 101 sikeres a csapat gépén (Windows, .NET 10), 2026. 12. 01., futási idő: 10,5 mp |
| Frontend E2E – valódi backenddel | 58 (56 asztali + 2 mobil) | ⏳ **kitöltendő** | Előző futás: 40 / 40 sikeres a csapat gépén (Windows, Node.js 26.14, Chromium 159, .NET 10), 2026. 12. 01., futási idő: 50,1 mp |

**Összesítés:** a tesztkészlet **195 különböző tesztből** áll: 120 backend teszteset, 17 frontend egységteszt és 58 E2E teszt. A 2026. 12. 06-i állapotban két régi E2E teszt elbukik (3.1), a backend tesztek és a valódi backenddel futó E2E tesztek új futtatása még hiányzik. Az E2E tesztek ugyanazok, akár a mock szerverrel, akár a valódi backenddel futnak, ezért csak egyszer számítanak (a futások száma ennél több). A tesztek újrafuttatása után a táblázatot frissíteni kell. Ha valamelyik teszt elbukik, rögzítsétek a [Bugriportban](Bugriport.md) új azonosítóval.

### 3.1 A 2026. 12. 06-i futás elbukott tesztjei

| E2E # | Teszt | Ok | Teendő |
|---|---|---|---|
| 13 | üres lista üzenet, majd új feladat felvétele | A Feladataim oldalra új „Határidő szűrő” került, ezért a teszt `getByLabel("Határidő")` hívása két mezőre is illeszkedik (a teszt hibája, nem az alkalmazásé) | A tesztben pontos címkeegyezés (`exact: true`) |
| 29 | kvíz generálása témából, kitöltés és kiértékelés | A kvíz már egyszerre csak egy kérdést mutat („Előző” / „Következő” lapozás), a teszt viszont minden kérdést egyszerre próbál megválaszolni (a teszt elavult, nem az alkalmazás hibás) | A teszt frissítése a kérdésenkénti lapozáshoz |

A javításig a két teszt eredménye ❌. Mindkét esetben a felület szándékos változása miatt elavult a teszt, ezért új BUG-azonosítót nem kaptak.

**A backend tesztek futtatásának kimenete (2026. 12. 01., az új tesztek előtt):**

```
[xUnit.net 00:00:09.13]   Finished:    TanuloPortal.Tests
  TanuloPortal.Tests test net10.0 succeeded (10,6s)

Test summary: total: 101; failed: 0; succeeded: 101; skipped: 0; duration: 10,5s
Build succeeded in 20,9s
```

**Az E2E tesztek futtatásának kimenete a valódi backenddel (2026. 12. 01., az új tesztek előtt):**

```
> tanuloportal-frontend-teszt@1.0.0 test:e2e
> playwright test
  …
  ✓ 40 [mobil] › e2e\mobil.spec.js:22:5 › Mobil nézet › a bejelentkezési oldal mobilon is használható

  40 passed (50.1s)
```

A Playwright a tesztfájlokat ábécérendben futtatja, ezért a kimenet sorszámai eltérnek a 4. fejezet táblázatának sorszámaitól. A dokumentumban mindenhol a 4. fejezet számozása (E2E #) érvényes.

A backend tesztek sikeres futása egyben azt is igazolja, hogy a projekt (a `TanuloPortal.csproj` és a tesztprojekt is) hiba nélkül lefordul, az akkori 5 migráció egy üres adatbázison helyesen lefut (a 2.3-ban jött hozzá a hatodik, `AddStudyDocuments`) (minden tesztosztály új adatbázist hoz létre), és a modell egyezik a migrációkkal (2.2 óta eltérés esetén az alkalmazás el sem indul, BUG-34).

### Az E2E tesztek fejlesztése során talált és javított hibák
- A tesztírás közben két felületi elrendezési hiba derült ki: a rácsban lévő kártyák függőlegesen elcsúsztak, és a heti órarend nem fért ki egy keskeny oszlopban (lemaradt a péntek). Mindkettő javítva lett: a rácsokban nincs extra margó, az órarend teljes szélességű lett. Ezek a javítások már az első kiadásban benne vannak, ezért külön BUG-azonosítót nem kaptak.
- Három E2E teszt kezdetben a teszt saját hibája miatt bukott el: a „Prioritás” és az „Állapot” címke a szűrőmezőkre is illeszkedett. A tesztek pontos címkeegyezést kaptak.

## 4. Tesztesetek

### Backend tesztesetek

A 2.2-ben bekerült tesztek: AuthTests 12–13 (és a 4. új esete), TasksTests 11–13, AiControllerTests 12–13, DocumentTextExtractorTests 4–5 és a teljes FallbackTests. A 2.3-ban bekerült: a teljes DocumentsTests. Az „Eredmény” oszlop az utolsó futást mutatja (2026. 12. 01.); a DocumentsTests még nem futott.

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

**DocumentsTests.cs** (új, 2.3)

| # | Teszt | Esetek | Eredmény |
|---|---|---|---|
| 1 | `Endpoints_WithoutLogin_ReturnUnauthorized` | 7 | ⏳ kitöltendő |
| 2 | `NewUser_HasEmptyDocumentList` | 1 | ⏳ kitöltendő |
| 3 | `Upload_NoteOnly_Read_Update_Delete_FullFlow` | 1 | ⏳ kitöltendő |
| 4 | `Upload_WithFile_CanBeDownloaded_AndDeleteRemovesFile` | 1 | ⏳ kitöltendő |
| 5 | `Upload_WithoutTitle_ReturnsBadRequest` | 1 | ⏳ kitöltendő |
| 6 | `Upload_WithoutNoteAndFile_ReturnsBadRequest` | 1 | ⏳ kitöltendő |
| 7 | `Upload_UnsupportedFileType_ReturnsBadRequest` | 3 | ⏳ kitöltendő |
| 8 | `Update_WithEmptyTitle_ReturnsBadRequest` | 1 | ⏳ kitöltendő |
| 9 | `Update_NonExistingDocument_ReturnsNotFound` | 1 | ⏳ kitöltendő |
| 10 | `GetDocuments_FiltersBySubjectAndSearch_NewestFirst` | 1 | ⏳ kitöltendő |
| 11 | `Users_CannotSeeDownloadModifyOrDeleteEachOthersDocuments` | 1 | ⏳ kitöltendő |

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

Az új tesztek (39, 40, illetve a 2.3-ban 41–58) a lista végére kerültek, hogy a korábbi sorszámok és a rájuk mutató hivatkozások ne változzanak. Az „Eredmény” oszlop az 1–40. tesztnél a valódi backenddel végzett utolsó futást mutatja (2026. 12. 01., 40 / 40), a 41–58. tesztnél a mock szerveres futást (2026. 12. 06.). A 2026. 12. 06-i mock futáson a 13. és a 29. teszt elbukott (ld. 3.1).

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
| 13 | tasks.spec.js | üres lista üzenet, majd új feladat felvétele | ✅ sikeres (12. 01.) · ❌ 12. 06. (ld. 3.1) |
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
| 29 | quiz.spec.js | kvíz generálása témából, kitöltés és kiértékelés | ✅ sikeres (12. 01.) · ❌ 12. 06. (ld. 3.1) |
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
| 41 | documents.spec.js | az oldalsávból elérhető | ✅ sikeres (mock) |
| 42 | documents.spec.js | üres lista üzenet, majd jegyzet felvétele fájl nélkül | ✅ sikeres (mock) |
| 43 | documents.spec.js | fájl feltöltése és letöltése az eredeti néven | ✅ sikeres (mock) |
| 44 | documents.spec.js | cím nélkül, illetve jegyzet és fájl nélkül nem lehet menteni | ✅ sikeres (mock) |
| 45 | documents.spec.js | nem támogatott fájltípust nem fogad el | ✅ sikeres (mock) |
| 46 | documents.spec.js | dokumentum szerkesztése: a fájl nem cserélhető | ✅ sikeres (mock) |
| 47 | documents.spec.js | keresés és tantárgyszűrő | ✅ sikeres (mock) |
| 48 | documents.spec.js | dokumentum törlése megerősítéssel, és a törlés megszakítható | ✅ sikeres (mock) |
| 49 | documents.spec.js | a felhasználók csak a saját dokumentumaikat látják és tölthetik le | ✅ sikeres (mock) |
| 50 | documents.spec.js | XSS: a dokumentum címében lévő HTML szövegként jelenik meg | ✅ sikeres (mock) |
| 51 | timer.spec.js | az oldalsávból elérhető, alapállapotban 25 perces tanulással indul | ✅ sikeres (mock) |
| 52 | timer.spec.js | visszaszámol, szüneteltethető és folytatható | ✅ sikeres (mock) |
| 53 | timer.spec.js | a visszaállítás a szakasz teljes idejére áll vissza | ✅ sikeres (mock) |
| 54 | timer.spec.js | a tanulási szakasz végén rövid szünetet ajánl fel | ✅ sikeres (mock) |
| 55 | timer.spec.js | a beállított számú tanulási szakasz után hosszú szünet következik | ✅ sikeres (mock) |
| 56 | timer.spec.js | a mentett időtartamok újratöltés után is megmaradnak | ✅ sikeres (mock) |
| 57 | timer.spec.js | érvénytelen időtartam nem mentődik | ✅ sikeres (mock) |
| 58 | timer.spec.js | futó időzítő mellett a beállítás nem módosítható | ✅ sikeres (mock) |

## 5. Lefedettség követelmények szerint

Az F-azonosítók a [Funkcionális specifikációra](Funkcionalis_specifikacio.md) hivatkoznak. A backend tesztek sorszáma az adott tesztosztály táblázatára, az E2E tesztek sorszáma (E2E #) a 4. fejezet egységes, 1–58-ig tartó számozására vonatkozik.

| Funkció | Backend teszt | Frontend egységteszt | E2E # |
|---|---|---|---|
| F-01 Regisztráció validációval | AuthTests 1–4, 12 | `validateRegistration`, `passwordStrength` | 2, 4, 5, 39 |
| F-02 Bejelentkezés (név / e-mail), hibás jelszó | AuthTests 5–8, 13 | – | 2, 3, 6, 39 |
| F-03 Munkamenet, kijelentkezés, védett oldalak | AuthTests 9–11 · TasksTests 1 · TimeTableTests 1 · AiControllerTests 1 · DocumentsTests 1 | – | 7, 8, 9 |
| F-04 Listázás, keresés, szűrés, rendezés | TasksTests 2, 9 | `filterTasks`, `upcomingTasks`, `dueLabel`, `isOverdue` | 13, 18 |
| F-05 Új feladat, validáció | TasksTests 3–7, 11–13 | – | 13, 14, 15 |
| F-06 Módosítás, kész jelölés | TasksTests 3, 10 | – | 16, 17 |
| F-07 Törlés | TasksTests 3 | – | 19, 20 |
| Adatelkülönítés felhasználónként | TasksTests 8 · TimeTableTests 11 · AiControllerTests 10 · DocumentsTests 11 | – | 21, 49 |
| Overposting védelem | TasksTests 7 | – | – |
| F-08 Órarend CRUD, rendezés, napi szűrés | TimeTableTests 2–5 | `dayOfWeekIndex` | 23, 26, 27, 28 |
| F-08 Órarend validáció, ütközés | TimeTableTests 6–10 | `overlaps`, `validateTimeTableItem`, `isValidTime` | 24, 25 |
| F-09 AI-kvíz témából | AiControllerTests 2–5, 12 | `scoreQuiz`, `scoreMessage` | 29–32 |
| F-10 AI-kvíz fájlból | AiControllerTests 6–9 · DocumentTextExtractorTests 1–5 | – | 33, 34 |
| AI-válasz ellenőrzése | AiResponseParserTests 1–8 | – | – |
| F-11 Hibaüzenetek, XSS, belső részletek elrejtése | AiControllerTests 4, 5 · TasksTests 13 · FallbackTests 3, 4 | `extractErrorMessage`, `escapeHtml` | 22, 32, 36, 40, 50 |
| F-12 Irányítópult | – | `taskStats`, `upcomingTasks`, `greeting`, `initials` | 10, 11 |
| F-13 Tanulási terv | AiControllerTests 10, 11, 13 | `groupPlanByDay`, `formatMinutes` | 35, 36 |
| F-14 Sötét téma, mobilnézet | – | – | 12, 37, 38 |
| F-15 Dokumentumtár: feltöltés, letöltés, szerkesztés, törlés | DocumentsTests 2–4 | – | 41, 42, 43, 46, 48 |
| F-15 Dokumentumtár: validáció, fájltípus, szűrés és keresés | DocumentsTests 5–10 | – | 44, 45, 47 |
| F-16 Időzítő | – (csak a böngészőben fut) | – | 51–58 |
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
| 10 MB-os fájlméret-korlát, 200 karakteres téma-korlát; a dokumentumtár 20 MB-os korlátja | – | Egy-egy AiControllerTests, illetve DocumentsTests eset |
| A csapat 2.3-ban érkezett felületi bővítései: határidő-szűrő és rendezés (F-04), napi órarendnézet és „Következő órád” kártya (F-08), kérdésenkénti lapozás és megjelölés a kvízben (F-09), prioritás- és heti órarendi összesítő (F-12), heti naptárnézet a tanulási tervben (F-13) | A funkciók tesztek nélkül kerültek a kódba | Egy-egy E2E teszt a meglévő spec-fájlokban (a 13. és 29. teszt javításával együtt) |
| Az időzítő böngészős (rendszer-) értesítése | A tesztek nem adnak értesítési engedélyt, ezért csak a felületi (toast) értesítés fut | Manuálisan: ellenőrzőlista 17. pont |
| A dokumentumtár hiányzó tárolt fájlja (404) és a gyorsítótár-beállítás (`Cache-Control: no-cache`) a statikus fájlokon | – | Egy DocumentsTests, illetve egy FallbackTests eset |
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
| 11 | F-14 | Mobil nézet (böngésző fejlesztői eszköz, 390 px) | A menü hamburger gombbal nyílik, minden használható | Minden megfelelően működik, mobilon teljes mértékben kezelhető| ✅ |
| 12 | F-14 | Sötét téma be/ki | Minden oldal olvasható marad | Minden oldal olvasható marad| ✅ |
| 13 | – | Ugyanez Firefoxban és Edge-ben (1–4. lépés) | Azonos működés | Azonos működés| ✅ |
| 14 | F-15 | Dokumentum feltöltése egy saját PDF-fel és egy csak jegyzetes dokumentum felvétele | Mindkettő megjelenik a listában, a PDF a nevére kattintva letölthető és megnyitható | Mindkettő megjelenik a listában, a PDF a nevére kattintva letölthető és megnyitható | ✅ |
| 15 | F-15 | Dokumentum szerkesztése, majd törlése | A módosítás megmarad újratöltés után; törlés után a dokumentum eltűnik, és az `App_Data/uploads` mappából a fájl is törlődik | A módosítás megmarad újratöltés után; törlés után a dokumentum eltűnik, és az `App_Data/uploads` mappából a fájl is törlődik | ✅ |
| 16 | F-15 | Második felhasználóval belépés, az első felhasználó dokumentumának letöltési címe (`/api/documents/{id}/download`) | A lista üres, a letöltési cím 404-et ad | A lista üres, a letöltési cím 404-et ad | ✅ |
| 17 | F-16 | Időzítő: böngészős értesítések engedélyezése, 1 perces tanulási szakasz beállítása és lefuttatása | A szakasz végén rendszerértesítés jelenik meg, a felület rövid szünetet ajánl fel | A szakasz végén rendszerértesítés jelenik meg, a felület rövid szünetet ajánl fel | ✅ |
| 18 | F-16 | Időzítő: elindítás, majd másik fülre váltás 1–2 percre | Visszatéréskor a hátralévő idő pontos (nem állt meg a háttérben) | Visszatéréskor a hátralévő idő pontos (nem állt meg a háttérben) | ✅ |

A 14–18. lépés a 2.3-ban került be; végrehajtva: 2026.12.06., Vas Olivér, Google Chrome.
