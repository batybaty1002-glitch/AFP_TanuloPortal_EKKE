# Bugriport – TanulóPortál

A fejlesztés, a végpont-tesztelés és a kódátvizsgálás során talált hibák nyilvántartása: leírás, reprodukálás, ok, javítás és ellenőrzés. Élő dokumentum: az új hibákat a dokumentum végén lévő útmutató szerint kell felvenni.

| | |
|---|---|
| **Projekt** | TanulóPortál webalkalmazás (AFP_TanuloPortal_EKKE) |
| **Dokumentumverzió** | 2.0 (az 1.0-s Word-bugriport és a 2.0-s kódátvizsgálás egyesítése) |
| **Utolsó frissítés** | 2026. 12. 01. |
| **Fejlesztői környezet** | ASP.NET Core (.NET 10), EF Core (SQLite), Swagger UI, Groq API |
| **Kapcsolódó dokumentumok** | [Változásnapló](Valtozasnaplo.md), [Tesztelési dokumentáció](Tesztelesi_dokumentacio.md), [Rendszerterv](Rendszerterv.md) |

## A hibák két szakasza

| Szakasz | Azonosítók | Mikor | Hogyan derült ki |
|---|---|---|---|
| **1. szakasz – fejlesztés közben** | BUG-01 – BUG-07 | 2026. november (1.0-s bugriport, 2026. 11. 25.) | A backend fejlesztése, az AI-végpont bekötése és a Swagger-tesztelés közben |
| **2. szakasz – kódátvizsgálás** | BUG-08 – BUG-32 | 2026. 11. 27. | A teljes projekt átnézése (backend, migrációk, frontend), majd a 2.0-s javítások után automatizált tesztek |

## Súlyossági szintek

| Szint | Jelentés |
|---|---|
| 🔴 **Kritikus** | Egy fő funkció nem használható, a projekt nem fordul le, vagy súlyos biztonsági, adatvédelmi hiba |
| 🟠 **Magas** | Fontos funkció hiányzik vagy hibásan működik, biztonsági kockázat |
| 🟡 **Közepes** | Hibás működés, amely megkerülhető, vagy rossz felhasználói élményt okoz |
| ⚪ **Alacsony** | Kisebb hiba, kódminőségi vagy kozmetikai probléma (az 1.0-s bugriportban: „Kisebb”) |

**Állapotok:** Nyitott · Folyamatban · Javítva · Megfigyelés alatt · Lezárva

## Összesítés

| Súlyosság | Darab | Javítva | Megfigyelés alatt |
|---|---|---|---|
| 🔴 Kritikus | 8 | 8 | 0 |
| 🟠 Magas | 6 | 6 | 0 |
| 🟡 Közepes | 12 | 11 | 1 |
| ⚪ Alacsony | 6 | 6 | 0 |
| **Összesen** | **32** | **31** | **1** |

## Hibalista

| ID | Súlyosság | Terület | Rövid leírás | Állapot |
|---|---|---|---|---|
| BUG-01 | 🔴 Kritikus | AI-integráció | OpenAI kvóta elfogyott (HTTP 429) | ✅ Javítva |
| BUG-02 | ⚪ Alacsony | Backend / Swagger | Rossz alapértelmezett adat a Swaggerben (HTTP 400) | ✅ Javítva |
| BUG-03 | 🔴 Kritikus | Konfiguráció | Rossz formátumú API-kulcs a konfigurációban (HTTP 400) | ✅ Javítva |
| BUG-04 | 🔴 Kritikus | AI-integráció | Kivezetett modellnevek a Gemini v1beta végponton (HTTP 404) | ✅ Javítva |
| BUG-05 | 🟡 Közepes | Külső szolgáltatás | Szerveroldali túlterheltség csúcsidőben (HTTP 503) | 👁 Megfigyelés alatt |
| BUG-06 | 🟡 Közepes | Fejlesztői környezet | Hiányzó globális `dotnet-ef` eszköz migráció futtatásakor | ✅ Javítva |
| BUG-07 | 🔴 Kritikus | Backend / build | Fordítási hiba (CS0246) a `TimeTableItem` kis- és nagybetű-ütközése miatt | ✅ Javítva |
| BUG-08 | 🔴 Kritikus | Frontend | A regisztráció gombja nem csinál semmit | ✅ Javítva |
| BUG-09 | 🔴 Kritikus | Frontend | Az AI-kvíz oldal nem működik (nincs mögötte JavaScript) | ✅ Javítva |
| BUG-10 | 🟡 Közepes | Frontend | Elírt prioritásérték: `Hihg` a `High` helyett | ✅ Javítva |
| BUG-11 | ⚪ Alacsony | Backend | Elérhetetlen sablonkód és dupla `app.Run()` a `Program.cs`-ben | ✅ Javítva |
| BUG-12 | 🟡 Közepes | Adatbázis | A migrációs snapshot eltérő entitásnevet tartalmaz (`TimetableItem`) | ✅ Javítva |
| BUG-13 | 🔴 Kritikus | Biztonság | Nincs valódi munkamenet: az API és az oldalak bejelentkezés nélkül is elérhetők | ✅ Javítva |
| BUG-14 | 🟠 Magas | Backend | Nincs szerveroldali validáció a regisztrációnál (üres jelszó is elfogadott) | ✅ Javítva |
| BUG-15 | 🔴 Kritikus | Adatvédelem | A feladatok és az órarend nincsenek felhasználóhoz kötve: mindenki mindent lát | ✅ Javítva |
| BUG-16 | 🟠 Magas | Biztonság | Overposting: a kliens átírhatja az entitás bármely mezőjét | ✅ Javítva |
| BUG-17 | 🟡 Közepes | Biztonság | Belső kivételüzenetek kiszivárognak a kliensnek | ✅ Javítva |
| BUG-18 | ⚪ Alacsony | Backend | `new HttpClient()` példányonként (socket-kimerülés veszélye) | ✅ Javítva |
| BUG-19 | 🟡 Közepes | Backend | Hiányzó vagy placeholder API-kulcsnál érthetetlen hiba | ✅ Javítva |
| BUG-20 | ⚪ Alacsony | Backend | DOCX feldolgozásnál a bekezdések szövege egybefolyik | ✅ Javítva |
| BUG-21 | 🟡 Közepes | Backend | Az AI válasza nincs ellenőrizve (hibás helyes-válasz index) | ✅ Javítva |
| BUG-22 | 🟡 Közepes | Frontend | Nincs `index.html`: a gyökércím (`/`) 404-et ad | ✅ Javítva |
| BUG-23 | 🟠 Magas | Frontend | Az órarendhez és a tanulási tervhez nincs felület | ✅ Javítva |
| BUG-24 | 🟡 Közepes | Frontend | Egyáltalán nincs stíluslap (formázatlan oldalak) | ✅ Javítva |
| BUG-25 | 🟡 Közepes | Repó | Az adatbázisfájl verziókövetésben van, a `.gitignore` hiányos | ✅ Javítva |
| BUG-26 | 🟡 Közepes | Backend | Órarend: nincs időrend- és ütközésvizsgálat | ✅ Javítva |
| BUG-27 | ⚪ Alacsony | Frontend | Helyesírási hibák a felületen | ✅ Javítva |
| BUG-28 | ⚪ Alacsony | Frontend | A kvízoldal „Kijelentkezés” linkje nem léptetett ki | ✅ Javítva |
| BUG-29 | 🟠 Magas | Adatvédelem | A tanulási terv minden felhasználó feladatait elküldte az AI-nak | ✅ Javítva |
| BUG-30 | 🟠 Magas | Adatbázis | A felhasználónév és az e-mail egyedisége csak az alkalmazásban van ellenőrizve | ✅ Javítva |
| BUG-31 | 🟡 Közepes | Backend | Nincs `launchSettings.json`: a `dotnet run` Production módban, váratlan porton indul | ✅ Javítva |
| BUG-32 | 🟠 Magas | Backend | A tanulási terv nem tudja a mai napot, és nem veszi figyelembe a határidőket | ✅ Javítva |


---

## Részletes leírások

## 1. szakasz – fejlesztés közben talált hibák (BUG-01 – BUG-07)

> Az 1. szakasz hibái a 2026. november 25-i, 1.0-s Word-bugriportból származnak. A szöveget változatlan tartalommal vettük át; csak a fájlneveket igazítottuk a projekt tényleges szerkezetéhez, és megjegyzést fűztünk ahhoz, ami azóta megváltozott.

### BUG-01 – OpenAI kvóta elfogyott (HTTP 429)
- **Súlyosság:** 🔴 Kritikus · **Érintett fájlok:** `Services/AiService.cs`, `appsettings.json`
- **Talált:** 2026. november, backend fejlesztő (az AI-végpont bekötésekor)
- **Leírás:** az eredetileg bekötött OpenAI API minden kvízgenerálási hívásnál HTTP 429 (`insufficient_quota`) hibával leállt, mert a fejlesztői fiókhoz nem tartozott ingyenes keret.
- **Reprodukálás:** 1. Állítsd be az OpenAI végpontot és kulcsot az `appsettings.json` fájlban. 2. Indítsd el a backendet, és küldj kérést a `POST /api/ai/generate-quiz` végpontra. 3. Figyeld meg a visszakapott státuszkódot és hibaüzenetet.
- **Elvárt:** a szolgáltatás eléri az AI-szolgáltatót, és HTTP 200-zal visszaadja a generált kvízkérdéseket.
- **Tényleges:** a hívás HTTP 429 Too Many Requests hibával, `insufficient_quota` üzenettel leállt.
- **Javítás:** az OpenAI integráció helyett a szolgáltatás a Google Gemini REST API-ját hívta sima `HttpClient`-tel, mert ott volt ingyenes fejlesztői csomag. *Megjegyzés:* később a projekt a **Groq API**-ra állt át (`openai/gpt-oss-120b`), és a 2.0-ban a 429-es választ az alkalmazás érthető magyar üzenettel kezeli (ld. BUG-19).
- **Állapot:** ✅ Javítva (2026. november)

### BUG-02 – Rossz alapértelmezett adat a Swaggerben (HTTP 400)
- **Súlyosság:** ⚪ Alacsony („Kisebb”) · **Érintett fájlok:** `Controllers/AiController.cs`, `Models/AiDtos.cs` (`QuizRequest`)
- **Talált:** 2026. november, backend fejlesztő (Swagger-tesztelés közben)
- **Leírás:** a Swagger UI alapértelmezésként 0-t küldött a kérdések számára (`questionCount`), amit a vezérlő validációja helyesen elutasított, mivel csak 1 és 10 közötti értéket enged.
- **Reprodukálás:** 1. Nyisd meg a Swagger felületet (`/swagger`). 2. Válaszd a `POST /api/ai/generate-quiz` végpontot, és kattints a „Try it out” gombra. 3. Küldd el a kérést az alapértelmezett `"questionCount": 0` értékkel.
- **Elvárt:** a Swagger mintaértéke érvényes tartományba (1–10) esik, így a kérés átmegy.
- **Tényleges:** a backend HTTP 400 Bad Request hibát adott a tartományon kívüli érték miatt.
- **Javítás:** a kérés törzsében a `questionCount` érvényes számra (pl. 5) került, és a `QuizRequest` alapértéke 5 lett (a 2.0-s kódban is így van).
- **Állapot:** ✅ Javítva (2026. november)

### BUG-03 – Rossz formátumú API-kulcs a konfigurációban (HTTP 400)
- **Súlyosság:** 🔴 Kritikus · **Érintett fájl:** `appsettings.json`
- **Talált:** 2026. november, backend fejlesztő (első éles API-híváskor)
- **Leírás:** az első éles Google Gemini hívásnál a rendszer `API_KEY_INVALID` hibát adott. Kiderült, hogy az `appsettings.json` fájlba egy `IAQ` kezdetű azonosító került a rendes, `AIzaSy` kezdetű Google AI Studio kulcs helyett.
- **Reprodukálás:** 1. Tegyél `IAQ` kezdetű kulcsot az `appsettings.json` fájlba. 2. Indítsd el a szervert, és küldj kérést a `POST /api/ai/generate-quiz` végpontra.
- **Elvárt:** az API elfogadja a kulcsot, és legenerálja a kvízt.
- **Tényleges:** a szolgáltató HTTP 400 Bad Request választ küldött `API_KEY_INVALID` hibával.
- **Javítás:** a hibás azonosító helyére a Google AI Studióban generált `AIzaSy` kezdetű kulcs került, majd a szerver újraindult. *Megjegyzés:* a 2.0 óta a kulcs helye a `dotnet user-secrets` (nem az `appsettings.json`), érvénytelen kulcsnál pedig az alkalmazás „Érvénytelen Groq API-kulcs” üzenetet ad (ld. BUG-19).
- **Állapot:** ✅ Javítva (2026. november)

### BUG-04 – Kivezetett modellnevek a Gemini v1beta végponton (HTTP 404)
- **Súlyosság:** 🔴 Kritikus · **Érintett fájlok:** `Services/AiService.cs`, `appsettings.json`
- **Talált:** 2026. november, backend fejlesztő
- **Leírás:** a régebbi modellnevekre (`gemini-1.5-flash`, `gemini-2.0-flash`) a v1beta végpont NotFound hibát adott, mert ezeket a modellverziókat a szolgáltató már kivezette.
- **Reprodukálás:** 1. Állítsd be az URL-ben a `gemini-1.5-flash` vagy a `gemini-2.0-flash` modellnevet. 2. Küldj POST kérést a kvízgeneráló végpontra.
- **Elvárt:** a végpont megtalálja a modellt, és visszaküldi a generált választ.
- **Tényleges:** a kérés HTTP 404 NotFound hibával elutasításra került.
- **Javítás:** a hibaüzenet alapján a konfiguráció a szolgáltató által akkor támogatott `gemini-3.8-flash` modellre frissült. *Megjegyzés:* a jelenlegi Groq-integrációban a modell neve konfigurációból jön (`GroqSettings:Model`), így egy modell kivezetésekor kódmódosítás nélkül cserélhető.
- **Állapot:** ✅ Javítva (2026. november)

### BUG-05 – Szerveroldali túlterheltség csúcsidőben (HTTP 503)
- **Súlyosság:** 🟡 Közepes · **Érintett:** külső szolgáltató (ingyenes keret), `Services/AiService.cs`
- **Talált:** 2026. november, backend fejlesztő
- **Leírás:** csúcsidőben a kvízgenerálási kérés kb. egy percig töltött, majd ServiceUnavailable („high demand”) hibával leállt. Ez az ingyenes csomag korlátja: akkor fordul elő, amikor sokan használják a szolgáltató szervereit.
- **Reprodukálás:** 1. Küldj kvízgenerálási kérést nagy terhelésű időszakban a `POST /api/ai/generate-quiz` végpontra. 2. Várd meg, amíg a hívás időtúllépéssel vagy szerverhibával visszatér (~60 mp).
- **Elvárt:** a kérés néhány másodpercen belül lefut, és visszatér a kérdésekkel.
- **Tényleges:** kb. 1 perc töltés után HTTP 503 ServiceUnavailable hibával megszakadt a kérés.
- **Javítás:** kódmódosítást nem igényel, újrapróbálkozással megoldódik. *A 2.0-ban:* az AI-hívásnak 90 mp-es időkorlátja van, a felület töltésjelzőt mutat, a külső hibákra pedig magyar üzenet jelenik meg (502 / 504), így a felhasználó tudja, hogy később újra kell próbálnia.
- **Állapot:** 👁 Megfigyelés alatt (külső korlát)

### BUG-06 – Hiányzó globális `dotnet-ef` eszköz migráció futtatásakor
- **Súlyosság:** 🟡 Közepes · **Érintett:** fejlesztői környezet (.NET CLI), `Migrations/`
- **Talált:** 2026. 11. 25., backend fejlesztő
- **Leírás:** a heti órarend táblájának létrehozásakor a `dotnet ef migrations add AddTimeTableItems` parancs hibával leállt, mert a fejlesztői gépen nem volt telepítve a globális `dotnet-ef` eszköz.
- **Reprodukálás:** 1. Nyiss PowerShell terminált a projekt gyökérkönyvtárában. 2. Futtasd a `dotnet ef migrations add AddTimeTableItems` parancsot.
- **Elvárt:** az Entity Framework Core létrehozza a migrációs fájlokat a `Migrations` mappában.
- **Tényleges:** „Could not execute because the specified command or file was not found (dotnet-ef does not exist)”.
- **Javítás:** a `dotnet tool install --global dotnet-ef` paranccsal települt az eszköz, majd lefutott a migráció létrehozása és a `dotnet ef database update`. *Megjegyzés:* a 2.0 óta az alkalmazás induláskor maga futtatja a migrációkat, így a `dotnet-ef` csak új migráció **készítéséhez** kell, a futtatáshoz nem.
- **Állapot:** ✅ Javítva (2026. 11. 25.)

### BUG-07 – Fordítási hiba (CS0246) a `TimeTableItem` kis- és nagybetű-ütközése miatt
- **Súlyosság:** 🔴 Kritikus · **Érintett fájlok:** `Models/TimeTableItem.cs`, `Data/AppDbContext.cs`, `Controllers/TimeTableController.cs`
- **Talált:** 2026. 11. 25., backend fejlesztő
- **Leírás:** az órarend backendjének megírásakor a `dotnet run` 6 darab CS0246 („The type or namespace name TimeTableItem could not be found”) fordítási hibával leállt. A Windows NTFS fájlrendszer kis- és nagybetű-érzéketlensége és a Git gyorsítótára miatt a korábban kis `t`-vel létrehozott `TimetableItem.cs` fájlnév ütközött a kódban használt `TimeTableItem` névvel.
- **Reprodukálás:** 1. Hozz létre egy modellt `TimetableItem.cs` néven, majd nevezd át `TimeTableItem.cs`-re Windows alatt. 2. Hivatkozz rá az `AppDbContext` és a `TimeTableController` osztályban. 3. Futtasd a `dotnet build` vagy a `dotnet run` parancsot.
- **Elvárt:** a projekt hiba nélkül lefordul.
- **Tényleges:** 6 darab CS0246 hiba az `AppDbContext.cs` és a `TimeTableController.cs` fájlban.
- **Javítás:** a régi fájlváltozat törlésre került a `Models` mappából (`Remove-Item`), majd a `Models/TimeTableItem.cs` tiszta UTF-8 kódolással újra elkészült, és a `dotnet build` hiba nélkül lefutott. *Megjegyzés:* ugyanez a névkeveredés okozta a migrációs snapshot eltérését is, amit a 2.0 javított (ld. BUG-12).
- **Állapot:** ✅ Javítva (2026. 11. 25.)

## 2. szakasz – kódátvizsgálás során talált hibák (BUG-08 – BUG-32)

### BUG-08 – A regisztráció gombja nem csinál semmit
- **Súlyosság:** 🔴 Kritikus · **Fájlok:** `wwwroot/regisztracio.html`, `wwwroot/js/auth.js`
- **Reprodukálás:** 1. Nyisd meg a `regisztracio.html` oldalt. 2. Töltsd ki az űrlapot. 3. Kattints a „Regisztráció” gombra.
- **Elvárt:** a felhasználó létrejön, és erről üzenet jelenik meg.
- **Tényleges:** semmi nem történik, nem megy ki kérés.
- **Ok:** a gomb `type="button"` volt, ezért nem küldte el az űrlapot. Az `auth.js` viszont a `submit` eseményre várt, és `button[type="submit"]`-et keresett (ez `null` lett volna).
- **Javítás:** az új regisztrációs oldalon a gomb `type="submit"`, az `auth.js`-t pedig újraírtam: kliensoldali validáció, jelszó-megerősítés, és siker esetén átirányítás a belépésre, előre kitöltött felhasználónévvel.
- **Ellenőrző teszt:** `Frontend teszt/e2e/auth.spec.js` – „regisztráció űrlapon, majd bejelentkezés és irányítópult”.

### BUG-09 – Az AI-kvíz oldal nem működik
- **Súlyosság:** 🔴 Kritikus · **Fájl:** `wwwroot/kviz.html`
- **Reprodukálás:** add meg a témát a kvíz oldalon, majd kattints a „Kvíz generálása” gombra.
- **Elvárt:** megjelennek a kérdések.
- **Tényleges:** semmi nem történik. Az oldal egyetlen szkriptet sem tölt be, a gombhoz nincs eseménykezelő, nincs megjelenítés, kiértékelés és fájlfeltöltés sem.
- **Javítás:** új `js/quiz.js`: két mód (témából / tananyagból), fájlválasztás húzással is, típus- és méretellenőrzés, kérdések megjelenítése, kiértékelés pontszámmal, a helyes és a hibás válaszok kiemelése, magyarázat.
- **Ellenőrző tesztek:** `e2e/quiz.spec.js` (6 teszt).

### BUG-10 – Elírt prioritásérték (`Hihg`)
- **Súlyosság:** 🟡 Közepes · **Fájl:** `wwwroot/feladatok.html`
- **Reprodukálás:** vegyél fel egy feladatot „Magas” prioritással.
- **Tényleges:** az adatbázisba `Hihg` érték kerül. A lista „Hihg”-et ír ki, a tanulási terv nem tekinti magas prioritásúnak.
- **Javítás:** az opció értéke `High`. A backend most már csak `Low` / `Normal` / `High` értéket fogad el (`TaskInput` validáció). Az `AddUserOwnership` migráció a már elmentett `Hihg` értékeket `High`-ra javítja.
- **Ellenőrző tesztek:** `e2e/tasks.spec.js` („BUG-10 regresszió”), `TasksTests.Create_InvalidData_ReturnsBadRequest("Cím","planned","Hihg")`.

### BUG-11 – Elérhetetlen sablonkód a `Program.cs`-ben
- **Súlyosság:** ⚪ Alacsony · **Fájlok:** `Program.cs`, `TanuloPortal.http`
- **Leírás:** az első `app.Run()` után ott maradt a projektsablon `weatherforecast` végpontja és egy második `app.Run()`. Ezek soha nem futottak le, de félrevezetők voltak. A `.http` fájl is erre a nem létező végpontra mutatott.
- **Javítás:** a sablonkódot töröltem, a `.http` fájlba valódi példakérések kerültek.

### BUG-12 – Eltérés a migrációs snapshotban
- **Súlyosság:** 🟡 Közepes · **Fájl:** `Migrations/AppDbContextModelSnapshot.cs`
- **Leírás:** a snapshot `TanuloPortal.Models.TimetableItem` entitást és `TimetableItems` táblát tartalmazott, a kódban viszont `TimeTableItem` osztály és `TimeTableItems` DbSet van. A következő `dotnet ef migrations add` felesleges átnevezést vagy táblatörlést generált volna, az EF Core 9+ pedig induláskor *PendingModelChangesWarning* hibával leállhat.
- **Javítás:** az `AppDbContext` explicit `ToTable("TimetableItems")` beállítást kapott (a meglévő tábla neve marad). Az új snapshot és az `AddUserOwnership` migráció a helyes entitásnevet tartalmazza.

### BUG-13 – Nincs valódi munkamenet és jogosultságkezelés
- **Súlyosság:** 🔴 Kritikus · **Fájlok:** `AuthController.cs`, minden controller, `js/auth.js`
- **Leírás:** a `login` végpont csak egy „Sikeres bejelentkezés!” szöveget adott vissza, munkamenet nélkül. A frontend a felhasználónevet `sessionStorage`-ba tette, de a védelem egy `data-requires-login` attribútumot figyelt, ami egyik oldalon sem volt beállítva. Így minden oldal és minden API-végpont bejelentkezés nélkül is elérhető volt (pl. `GET /api/tasks`).
- **Javítás:** cookie-alapú hitelesítés (`HttpOnly`, `SameSite=Strict`, 7 napos csúszó lejárat), `[Authorize]` minden adatvégponton, új végpontok: `GET /api/auth/me` és `POST /api/auth/logout`. A frontend (`layout.js`) a szervertől kérdezi le a bejelentkezett felhasználót, és ha nincs, a belépésre irányít.
- **Ellenőrző tesztek:** `AuthTests` (Me, Logout), `TasksTests.Endpoints_WithoutLogin_ReturnUnauthorized`, `e2e/auth.spec.js` („védett oldal bejelentkezés nélkül…”, „kijelentkezés után…”).

### BUG-14 – Hiányzó validáció a regisztrációnál
- **Súlyosság:** 🟠 Magas · **Fájl:** `Models/UserRegister.cs`
- **Leírás:** üres felhasználónévvel, hibás e-mail-címmel vagy üres jelszóval is lehetett regisztrálni.
- **Javítás:** DataAnnotations magyar hibaüzenetekkel (felhasználónév 3–30 karakter és engedélyezett karakterek, érvényes e-mail, jelszó legalább 6 karakter), plusz kliensoldali ellenőrzés és jelszóerősség-jelző.
- **Ellenőrző tesztek:** `AuthTests.Register_InvalidData_ReturnsBadRequest` (5 eset), `utils.test.js` – `validateRegistration`.

### BUG-15 – Az adatok nincsenek felhasználóhoz kötve
- **Súlyosság:** 🔴 Kritikus · **Fájlok:** `TaskItem.cs`, `TimeTableItem.cs`, `TasksController.cs`, `TimeTableController.cs`
- **Leírás:** a feladatoknak és az órarendi elemeknek nem volt tulajdonosa, ezért minden felhasználó mindenki adatait látta, módosíthatta és törölhette.
- **Javítás:** új `UserId` mező indexszel (`AddUserOwnership` migráció). Minden lekérdezés a bejelentkezett felhasználóra szűr, más felhasználó adataira a válasz 404. A régi, gazdátlan adatok a migráció során az első regisztrált felhasználóhoz kerülnek.
- **Ellenőrző tesztek:** `TasksTests.Users_CannotSeeOrModifyEachOthersTasks`, `TimeTableTests.Users_HaveSeparateTimetables_AndNoCrossConflicts`, `e2e/tasks.spec.js` („a felhasználók csak a saját feladataikat látják”).

### BUG-16 – Overposting
- **Súlyosság:** 🟠 Magas · **Fájlok:** `TasksController.cs`, `TimeTableController.cs`
- **Leírás:** a `POST` és a `PUT` közvetlenül az entitást (`TaskItem`, `TimeTableItem`) fogadta, és `EntityState.Modified`-dal mentette. A kliens így bármely mezőt átírhatott (a `UserId` bevezetése után akár a tulajdonost is).
- **Javítás:** külön bemeneti osztályok (`TaskInput`, `TimeTableInput`). A szerver csak az engedélyezett mezőket másolja át, az `Id`-t és a `UserId`-t mindig maga állítja be.
- **Ellenőrző teszt:** `TasksTests.Client_CannotOverrideIdOrOwner`.

### BUG-17 – Belső hibaüzenetek kiszivárgása
- **Súlyosság:** 🟡 Közepes · **Fájl:** `AiController.cs`
- **Leírás:** hiba esetén a válasz tartalmazta az `ex.Message`-et (`details` mező), ami belső információt (pl. a Groq teljes hibaválaszát) adhatott ki.
- **Javítás:** új `AiServiceException` a felhasználónak szóló üzenettel és státuszkóddal. Minden más kivételt a szerver naplóz, a kliens csak általános üzenetet kap.
- **Ellenőrző teszt:** `AiControllerTests.Quiz_UnexpectedError_ReturnsGeneric500WithoutInternalDetails`.

### BUG-18 – `new HttpClient()` példányonként
- **Súlyosság:** ⚪ Alacsony · **Fájl:** `AiService.cs`
- **Leírás:** a scoped `AiService` minden kérésnél új `HttpClient`-et hozott létre. Nagy terhelésnél ez kimerítheti a socketeket.
- **Javítás:** typed HttpClient az `IHttpClientFactory`-n keresztül (`AddHttpClient<IAiService, AiService>`), alapcímmel és 90 másodperces időkorláttal.

### BUG-19 – Érthetetlen hiba hiányzó API-kulcsnál
- **Súlyosság:** 🟡 Közepes · **Fájlok:** `AiService.cs`, `appsettings.json`
- **Leírás:** az `appsettings.json` `"API_KEY"` placeholdert tartalmazott, ilyenkor a Groq 401-et adott, a kliens pedig nyers hibaszöveget kapott. Ha a kulcs teljesen hiányzott, az `AiService` konstruktora kivételt dobott, és minden AI-kérés 500-zal állt meg.
- **Javítás:** a kulcsot az alkalmazás csak a hívás pillanatában ellenőrzi. Hiányzó kulcsnál 503 „nincs beállítva” üzenet megy vissza, érvénytelen kulcsnál „Érvénytelen Groq API-kulcs”, túl sok kérésnél 429, időtúllépésnél 504, mindegyik magyar üzenettel. A kulcs helye a `dotnet user-secrets` (README).

### BUG-20 – DOCX bekezdések egybefolynak
- **Súlyosság:** ⚪ Alacsony · **Fájl:** `DocumentTextExtractor.cs`
- **Leírás:** a `body.InnerText` szóköz nélkül fűzte össze a bekezdéseket („…bekezdés.Második…”), ami rontotta az AI-kvíz minőségét.
- **Javítás:** a feldolgozás bekezdésenként, sortöréssel történik. A fájlt az alkalmazás előbb memóriába másolja (a PDF/OpenXML olvasónak kereshető stream kell), és a `.md` formátum is támogatott.
- **Ellenőrző teszt:** `DocumentTextExtractorTests.Docx_ParagraphsAreSeparated`.

### BUG-21 – Az AI válasza nincs ellenőrizve
- **Súlyosság:** 🟡 Közepes · **Fájlok:** `AiService.cs` → új `AiResponseParser.cs`
- **Leírás:** a kód ellenőrzés nélkül deszerializálta a modell válaszát. Ha a helyes válasz indexe nem létező opcióra mutatott, vagy egy kérdés hiányos volt, a kvíz hibás lett. Érvénytelen JSON esetén nyers kivétel keletkezett.
- **Javítás:** új `AiResponseParser`: kiveszi a JSON-t (akár ```json blokkból is), kiszűri a hibás kérdéseket, korlátozza a kérdések számát, a tanulási tervet újraszámozza, a perceket 5 és 600 közé szorítja. Ha nincs használható eredmény, érthető hibát ad.
- **Ellenőrző tesztek:** `AiResponseParserTests` (13 eset).

### BUG-22 – Nincs `index.html`
- **Súlyosság:** 🟡 Közepes · **Fájl:** `wwwroot/`
- **Leírás:** a `UseDefaultFiles()` be volt kapcsolva, de alapértelmezett oldal nem létezett, így a `http://localhost:5024/` cím 404-et adott.
- **Javítás:** új nyitóoldal (`index.html`) a funkciók bemutatásával. Bejelentkezett felhasználónál „Irányítópult” gomb jelenik meg rajta.

### BUG-23 – Hiányzó felület az órarendhez és a tanulási tervhez
- **Súlyosság:** 🟠 Magas · **Fájlok:** új `orarend.html`, `tanulasi-terv.html`, `js/timetable.js`, `js/studyplan.js`
- **Leírás:** a backend végpontjai megvoltak, de a felhasználó nem tudta használni őket, és a menüben sem szerepeltek.
- **Javítás:** heti órarend nézet (felvétel, szerkesztés, törlés, ütközésfigyelés, színek, hétvége kapcsoló) és tanulásiterv-oldal (fókusz, időtáv, napokra bontott idővonal, tippek).

### BUG-24 – Nincs stíluslap
- **Súlyosság:** 🟡 Közepes · **Fájl:** új `wwwroot/css/style.css`
- **Javítás:** egységes, modern design: oldalsáv, kártyák, jelvények, világos és sötét téma, reszponzív (mobil) elrendezés, értesítések (toast).

### BUG-25 – Adatbázisfájl a repóban, hiányos `.gitignore`
- **Súlyosság:** 🟡 Közepes · **Fájl:** `.gitignore`
- **Leírás:** a `.gitignore` csak a `bin/` és az `obj/` mappát tartalmazta. A `tanuloportal.db` (felhasználók jelszó-hash-eivel) fel van töltve a repóba, ami csapatmunkában ütközéseket is okoz.
- **Javítás:** a `.gitignore` kizárja a `*.db`, `.vs/`, `node_modules/` és a tesztkimenetek fájljait. **Teendő:** a fájlt egyszer el kell távolítani a verziókövetésből: `git rm --cached tanuloportal.db`.

### BUG-26 – Órarend: nincs időrend- és ütközésvizsgálat
- **Súlyosság:** 🟡 Közepes · **Fájl:** `TimeTableController.cs`
- **Leírás:** el lehetett menteni olyan órát, amely előbb ér véget, mint ahogy kezdődik, vagy átfed egy másik órával. Az időpont formátuma sem volt ellenőrizve.
- **Javítás:** `ÓÓ:PP` formátumellenőrzés, a befejezés legyen a kezdés után, és ütközésvizsgálat a felhasználó adott napi óráira (409 Conflict, az ütköző óra nevével). Ugyanez kliensoldalon is lefut.
- **Ellenőrző tesztek:** `TimeTableTests` (17 eset), `e2e/timetable.spec.js`.

### BUG-27 – Helyesírási hibák
- **Súlyosság:** ⚪ Alacsony · **Fájlok:** `fooldal.html`, `feladatok.html`, `kviz.html`
- **Leírás:** „feladataidt”, „válaszottt”, `feladatatok` azonosító, „Például:” placeholder folytatás nélkül.
- **Javítás:** az új oldalak ellenőrzött szövegeket tartalmaznak.

### BUG-28 – A kvízoldal „Kijelentkezés” linkje nem léptetett ki
- **Súlyosság:** ⚪ Alacsony · **Fájl:** `kviz.html`
- **Leírás:** a linkről hiányzott az `id="kijelentkezes-link"`, és az oldal nem töltötte be az `auth.js`-t, így a munkamenet nem törlődött.
- **Javítás:** az oldalsávot minden oldalon a `layout.js` generálja, a „Kilépés” gomb pedig a szerveroldali `logout` végpontot hívja.

### BUG-29 – A tanulási terv mások adatait is elküldte az AI-nak
- **Súlyosság:** 🟠 Magas · **Fájl:** `AiService.cs`
- **Leírás:** a `GenerateStudyPlanAsync` az **összes** feladatot és órarendi elemet lekérdezte, és beletette az AI-nak küldött promptba. Ez adatvédelmi hiba.
- **Javítás:** a metódus `userId` paramétert kap, és csak a bejelentkezett felhasználó adataival dolgozik.
- **Ellenőrző teszt:** `AiControllerTests.StudyPlan_UsesCurrentUsersId`.

### BUG-30 – Egyediség csak alkalmazásszinten
- **Súlyosság:** 🟠 Magas · **Fájlok:** `AppDbContext.cs`, migráció
- **Leírás:** két egyidejű regisztráció ugyanazzal a névvel átjuthatott az ellenőrzésen. Az e-mail-cím összehasonlítása kis- és nagybetű-érzékeny volt.
- **Javítás:** egyedi adatbázis-index a `Username` és az `Email` mezőn. Az e-mail-címet a szerver kisbetűsítve tárolja és hasonlítja össze, ütközésnél 409 a válasz.
- **Ellenőrző teszt:** `AuthTests.Register_DuplicateEmail_CaseInsensitive_ReturnsConflict`.

### BUG-31 – Hiányzó `launchSettings.json`
- **Súlyosság:** 🟡 Közepes · **Fájl:** új `Properties/launchSettings.json`
- **Leírás:** a `dotnet run` Production környezetben, véletlenszerű vagy alapértelmezett porton indult, ami nem egyezett a `.http` fájlban szereplő `5024`-es porttal. A Swagger minden környezetben nyitva volt.
- **Javítás:** a `launchSettings.json` Development környezetet és fix portot (`http://localhost:5024`) állít be, és megnyitja a böngészőt. A Swagger csak fejlesztői módban érhető el.

### BUG-32 – A tanulási terv nem tudja a dátumot, és nem nézi a határidőt
- **Súlyosság:** 🟠 Magas · **Fájlok:** `AiService.cs`, `TaskItem.cs`
- **Leírás:** a prompt nem tartalmazta a mai dátumot, ezért az AI tetszőleges napra kezdhette a tervet. A feladatoknak határidejük sem volt.
- **Javítás:** a feladatok új `DueDate` mezőt kaptak, a prompt pedig tartalmazza a mai dátumot és napot, valamint a határidőket. Ha a felhasználónak nincs nyitott feladata, érthető 400-as hibaüzenet jön, felesleges AI-hívás nélkül.

---

## Új hiba felvétele (útmutató)

1. Adj neki egy új, sorban következő azonosítót (a következő: **BUG-33**).
2. Vedd fel a **Hibalista** táblázatba, és frissítsd az **Összesítés** táblázatot.
3. A **Részletes leírások** végére írj egy új bejegyzést a meglévők szerkezete szerint: súlyosság, érintett fájlok, talált (dátum, ki), leírás, reprodukálás lépései, elvárt és tényleges viselkedés, ok, javítás, ellenőrző teszt, állapot. A reprodukálás legyen olyan konkrét, hogy más gépen is visszakereshető legyen.
4. A kezdeti állapot: Nyitott. Javítás után írd be a javítás leírását és dátumát, állítsd az állapotot Javítva értékre, és **írj hozzá regressziós tesztet** (`Tesztelés/Backend teszt` vagy `Tesztelés/Frontend teszt`). A teszt nevében vagy megjegyzésében hivatkozz a hiba azonosítójára.
5. Futtasd le újra a teszteket, és frissítsd a [Tesztelési dokumentáció](Tesztelesi_dokumentacio.md) eredménytábláját.
