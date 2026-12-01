# TanulóPortál

Webes tanulássegítő alkalmazás egyetemi hallgatóknak, az Eszterházy Károly Katolikus Egyetem AFP csapatprojektjeként.

A hallgató egy helyen kezelheti a **feladatait** (határidővel, prioritással), a **heti órarendjét**, **AI által generált gyakorló kvízeket** készíthet egy témából vagy a saját jegyzetéből (PDF, PPTX, DOCX, TXT, MD), és **személyre szabott tanulási tervet** kérhet, amely a feladataira és az órarendjére épül.

---

## Funkciók

| Funkció | Leírás |
|---|---|
| Regisztráció, bejelentkezés | Cookie-alapú munkamenet, hash-elt jelszó, belépés felhasználónévvel vagy e-mail-címmel |
| Irányítópult | Statisztikák, haladásjelző, mai órák, közelgő és lejárt feladatok |
| Feladataim | Létrehozás, szerkesztés, törlés, gyors „kész” jelölés, keresés, szűrés állapot és prioritás szerint, határidő |
| Órarend | Heti nézet színes órákkal, ütközésfigyelés, hétvége be- és kikapcsolása, kattintásra szerkesztés |
| AI-kvíz | Kvíz témából vagy feltöltött tananyagból, kitöltés, azonnali kiértékelés magyarázattal |
| Tanulási terv | Az AI a feladatok prioritása, határideje és az órarend alapján napokra bontott tervet és tippeket ad |
| Egyéb | Sötét téma, reszponzív (mobilbarát) felület, minden adat felhasználónként elkülönítve |

## Technológiák

- **Backend:** ASP.NET Core (.NET 10) Web API, Entity Framework Core, SQLite
- **Hitelesítés:** ASP.NET Core cookie authentication, `PasswordHasher<T>`
- **AI:** Groq API (OpenAI-kompatibilis), modell: `openai/gpt-oss-120b`
- **Dokumentum-feldolgozás:** DocumentFormat.OpenXml (DOCX, PPTX), PdfPig (PDF)
- **Frontend:** HTML5, CSS3, vanilla JavaScript (keretrendszer és build lépés nélkül)
- **Tesztek:** xUnit + WebApplicationFactory (backend), Node.js test runner + Playwright (frontend)

---

## Gyors indítás

### Előfeltételek

- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- (frontend tesztekhez) [Node.js 18+](https://nodejs.org/) – az LTS változat telepítője; telepítés után a terminált újra kell nyitni, és a `node -v` paranccsal ellenőrizhető
- (AI-funkciókhoz) egy ingyenes Groq API-kulcs: <https://console.groq.com/keys>

### 1. Klónozás és futtatás

```bash
git clone https://github.com/batybaty1002-glitch/AFP_TanuloPortal_EKKE.git
cd AFP_TanuloPortal_EKKE
dotnet run
```

Ezután nyisd meg a böngészőben: **<http://localhost:5024>**

Az adatbázis (`tanuloportal.db`) az első indításkor **automatikusan létrejön**, és minden indításkor a legfrissebb migrációra frissül, így nincs szükség `dotnet ef database update` parancsra.

### 2. AI beállítása (kvíz és tanulási terv)

Az API-kulcsot **ne írd bele az `appsettings.json`-ba** (az felkerül a GitHubra). Használd a .NET „user secrets” tárolóját. A projekt mappájában futtasd:

```bash
dotnet user-secrets set "GroqSettings:ApiKey" "gsk_IDE_A_SAJAT_KULCSOD"
```

Ha nincs beállítva kulcs, az alkalmazás ettől még elindul és minden más működik. Az AI-oldalak ilyenkor érthető hibaüzenetet mutatnak („Az AI szolgáltatás nincs beállítva…”).

### 3. Első lépések

1. Nyisd meg a <http://localhost:5024> címet, és kattints a **Regisztráció** gombra.
2. Jelentkezz be, és vegyél fel néhány feladatot és órát.
3. Próbáld ki az **AI-kvízt** és a **Tanulási tervet**.

Az API dokumentációja fejlesztői módban a <http://localhost:5024/swagger> címen érhető el. Példakérések a `TanuloPortal.http` fájlban vannak (VS Code: REST Client bővítmény).

---

## Projektstruktúra

```
AFP_TanuloPortal_EKKE/
├── Controllers/            API végpontok (Auth, Tasks, TimeTable, Ai)
├── Data/AppDbContext.cs    EF Core adatbázis-környezet
├── Extensions/             Segéd-kiterjesztések (bejelentkezett felhasználó azonosítója)
├── Migrations/             EF Core migrációk
├── Models/                 Entitások és bemeneti DTO-k
├── Services/               AI-szolgáltatás, AI-válasz feldolgozó, dokumentum-szövegkinyerő
├── wwwroot/                Frontend
│   ├── css/style.css       Közös stíluslap (világos/sötét téma)
│   ├── js/                 utils, common, layout, auth, dashboard, tasks, timetable, quiz, studyplan
│   ├── img/favicon.svg     Logó
│   └── *.html              index, bejelentkezes, regisztracio, fooldal, feladatok, orarend, kviz, tanulasi-terv, 404
├── Tesztelés/
│   ├── Backend teszt/      xUnit integrációs és egységtesztek
│   └── Frontend teszt/     Node.js egységtesztek, Playwright E2E tesztek, mock szerver
├── docs/                   Dokumentáció (rendszerterv, funkc. specifikáció, bugriport, API, tesztelés, ábrák)
├── Program.cs              Alkalmazás belépési pontja, szolgáltatások beállítása
└── TanuloPortal.csproj
```

---

## Tesztek futtatása

Részletesen: [docs/Tesztelesi_dokumentacio.md](docs/Tesztelesi_dokumentacio.md)

```bash
# Backend tesztek (xUnit) – a projekt gyökeréből
dotnet test "Tesztelés/Backend teszt"

# Frontend tesztek
cd "Tesztelés/Frontend teszt"
npm install                    # egyszer
npx playwright install chromium  # egyszer
npm run test:unit        # egységtesztek (gyors, böngésző nélkül)
npm run test:e2e         # böngészős tesztek a valódi backend ellen (elindítja a dotnet run-t)
npm run test:e2e:mock    # böngészős tesztek .NET nélkül, mock szerverrel
```

---

## Hibaelhárítás

| Probléma | Megoldás |
|---|---|
| Indításkor adatbázis-/migrációs hiba | Állítsd le az appot, töröld a `tanuloportal.db` fájlt, és indítsd újra. Új, üres adatbázis jön létre. |
| „Az AI szolgáltatás nincs beállítva” | Állítsd be a Groq API-kulcsot (lásd fent). |
| „Érvénytelen Groq API-kulcs” | Ellenőrizd a kulcsot a <https://console.groq.com/keys> oldalon, és állítsd be újra. |
| A 5024-es port foglalt | `dotnet run --urls http://localhost:5080` |
| Bejelentkezés után visszadob a belépésre | Engedélyezd a cookie-kat a böngészőben. HTTP-n a `localhost` címet használd. |
| `node` / `npm` „is not recognized” | Telepítsd a Node.js LTS-t (<https://nodejs.org/>), majd nyiss új terminált. |
| Windows: `npm.ps1 cannot be loaded because running scripts is disabled` | PowerShellben egyszer: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, majd nyiss új terminált. (Vagy használd a Parancssort, `cmd`.) |
| A projektmappában `e2e-test.db` (és `-shm`, `-wal`) fájl van | A régebbi E2E tesztek hagyták ott, nyugodtan törölhető. Az E2E tesztek ma már a rendszer ideiglenes mappáját használják. |

---

## Dokumentáció

- [Rendszerterv](docs/Rendszerterv.md)
- [Funkcionális specifikáció](docs/Funkcionalis_specifikacio.md)
- [Változásnapló – részletes leírás minden módosításról](docs/Valtozasnaplo.md)
- [Bugriport](docs/Bugriport.md)
- [API dokumentáció](docs/API_dokumentacio.md)
- [Tesztelési dokumentáció](docs/Tesztelesi_dokumentacio.md)
