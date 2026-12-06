# TanulóPortál – Funkcionális specifikáció

*A rendszer funkcióinak, felhasználói szerepköreinek, folyamatainak és használati eseteinek leírása.*

<!-- kv -->
| **Projekt** | TanulóPortál webalkalmazás (AFP_TanuloPortal_EKKE) |
|---|---|
| **Dokumentumverzió** | 2.2 |
| **Első kiadás** | 2026. november 20. (1.0) |
| **Utolsó frissítés** | 2026. december 6. (2.2) |
| **Felhasználás** | Tantárgyi dokumentáció és beadás |
| **Kapcsolódó dokumentumok** | Rendszerterv, Bugriport, Tesztelési dokumentáció, API dokumentáció (mind a `docs` mappában) |

A dokumentum célja a TanulóPortál webalkalmazás elvárt működésének pontos, ellenőrizhető leírása. A specifikáció a fejlesztés és a tesztelés közös alapja: minden funkcióhoz tartozik elfogadási kritérium, amelyből a tesztesetek közvetlenül levezethetők. A 7. fejezet megmutatja, melyik funkciót melyik automatizált teszt ellenőrzi.

**Dokumentumtörténet**

| Verzió | Dátum | Változás |
|---|---|---|
| 1.0 | 2026. 11. 20. | Első változat (F-01 – F-11, UC-01 – UC-09) a kiinduló kódállapot alapján. |
| 2.0 | 2026. 12. 01. | Frissítés a 2.0-s kódhoz: cookie-alapú munkamenet, felhasználónkénti adatok, határidő, keresés és szűrés, órarend-felület, kvízfelület és -kiértékelés. Új funkciók: F-12 Irányítópult, F-13 Tanulási terv, F-14 Megjelenés. Új használati esetek: UC-10 – UC-12. Új ábrák: használatieset-diagram, állapotdiagram, képernyőtervek. Új fejezet: 7. Követelmények és tesztek megfeleltetése. |
| 2.1 | 2026. 12. 01. | A projektátvizsgálás javításai (BUG-33 – BUG-45): a felhasználónév kis- és nagybetűtől független, egységes e-mail-szabály, a határidő értékhatára, 404-es oldal, egységesen magyar validációs üzenetek, jelszó-megjelenítő. |
| 2.2 | 2026. 12. 06. | A program új funkcióinak felvétele: F-15 Dokumentumtár, F-16 Időzítő, UC-13 – UC-14. Bővítések a meglévő funkciókban: határidő-szűrő és rendezés a feladatoknál (F-04), napi nézet és következő óra az órarendben (F-08), kérdésenkénti lapozás a kvízben (F-09), prioritás- és heti órarendi összesítő az irányítópulton (F-12), heti naptárnézet a tanulási tervben (F-13). Frissült az oldallista, az API-végpontok, a hibaválaszok és a tesztmegfeleltetés. |

# 1. Bevezetés

## 1.1 A rendszer célja

A TanulóPortál egy böngészőben futó tanulástámogató webalkalmazás hallgatók számára. A felhasználó regisztrál és bejelentkezik, majd:

- tanulási feladatokat vesz fel és követ nyomon állapot, prioritás és határidő szerint;
- kezeli a heti órarendjét egy grafikus heti nézetben;
- mesterséges intelligencia segítségével gyakorló kvízt készít egy témából vagy egy feltöltött tananyagból, és azonnal ki is értékeli;
- személyre szabott tanulási tervet kér, amely a feladataira és az órarendjére épül;
- a dokumentumtárban tantárgyanként tárolja a jegyzeteit és a tananyagfájljait;
- az időzítővel tanulási szakaszokra és szünetekre osztja a tanulást;
- az irányítópulton áttekinti a haladását, a mai óráit és a közelgő feladatait.

## 1.2 Hatókör

| Hatókörben | Hatókörön kívül |
|---|---|
| Regisztráció, bejelentkezés felhasználónévvel vagy e-mail-címmel, kijelentkezés | Tanári vagy adminisztrátori szerepkör |
| Tanulási feladatok kezelése határidővel, keresés és szűrés, felhasználónként elkülönítve | Feladatok megosztása, e-mail vagy push emlékeztetők |
| Heti órarend grafikus nézete, ütközésfigyeléssel | Külső naptár-integráció (Google Naptár, iCal, Neptun) |
| AI-kvíz témából és feltöltött fájlból (.pdf, .pptx, .docx, .txt, .md), kiértékeléssel | Kvízeredmények, előzmények és statisztikák mentése |
| AI-alapú tanulási terv | Szkennelt dokumentumok szövegfelismerése (OCR) |
| Dokumentumtár: jegyzetek és fájlok (.pdf, .docx, .txt, .md, .png, .jpg, .jpeg) tárolása, letöltése, felhasználónként elkülönítve | Dokumentumok megosztása más felhasználókkal, mappák, verziókezelés, a feltöltött fájl cseréje |
| Időzítő tanulási szakaszokkal és szünetekkel, böngészős értesítéssel | Az időzítő előzményeinek és statisztikáinak mentése a szerveren |
| Irányítópult, hibaüzenetek és visszajelzések, sötét téma, mobilnézet | Mobil natív alkalmazás, valós idejű többfelhasználós funkciók, jelszó-visszaállítás |

## 1.3 Fogalmak

| Fogalom | Jelentés |
|---|---|
| Felhasználó | Regisztrált hallgató, akit felhasználónév, e-mail-cím és jelszó azonosít. |
| Feladat | Egy tanulási teendő címmel, leírással, állapottal, prioritással és opcionális határidővel. |
| Állapot | A feladat előrehaladása: Tervezett (`planned`), Folyamatban (`in-progress`) vagy Kész (`completed`). |
| Prioritás | A feladat fontossága: Alacsony (`Low`), Normál (`Normal`) vagy Magas (`High`). |
| Határidő | Dátum, ameddig a feladatot el kell végezni. Ha elmúlt, és a feladat nincs kész, a feladat **lejárt**. |
| Órarendi elem (óra) | Egy óra a heti órarendben: tantárgy, nap (1–7), kezdés, befejezés, terem, oktató és szín. |
| Ütközés | Két óra ugyanazon a napon átfedő idősávval. Az egymást közvetlenül követő órák nem ütköznek. |
| Kvíz | Négyválaszos, magyar nyelvű gyakorlókérdések sorozata, kérdésenként egy helyes válasszal és opcionális magyarázattal. |
| Tananyag | A felhasználó által feltöltött dokumentum (.pdf, .pptx, .docx, .txt, .md, max. 10 MB), amelyből a kvíz készül. |
| Tanulási terv | Az AI által javasolt, napokra bontott tanulási ütemterv a felhasználó feladatai és órarendje alapján. |
| Dokumentum | A dokumentumtár egy eleme: cím, opcionális tantárgy, jegyzetszöveg és/vagy csatolt fájl (.pdf, .docx, .txt, .md, .png, .jpg, .jpeg, max. 20 MB). A kvízhez feltöltött tananyaggal szemben a szerveren tárolódik. |
| Időzítő szakasz | Az időzítő egy egysége: tanulás (alapértelmezés: 25 perc), rövid szünet (5 perc) vagy hosszú szünet (15 perc). A hosszú szünet a beállított számú (alapértelmezés: 4) tanulási szakasz után következik. |
| Irányítópult | A főoldal: statisztikák, haladás, mai órák, közelgő feladatok, prioritás szerinti és heti órarendi összesítő. |
| AI-szolgáltatás | A külső Groq API, amely a kvízt és a tervet JSON formátumban állítja elő; csak a backend hívja. |
| Munkamenet | A sikeres bejelentkezéskor létrejövő, a böngészőben tárolt, JavaScriptből nem olvasható cookie; 7 napig érvényes, használat közben megújul. |

# 2. Felhasználói szerepkörök

## 2.1 Szerepkörök

| Szerepkör | Cél | Jellemzők |
|---|---|---|
| Névtelen látogató | Ismerkedés, fiók létrehozása vagy belépés | Eléri a nyitóoldalt, a regisztrációs és a bejelentkezési oldalt. Minden más oldalról a bejelentkezésre kerül. |
| Bejelentkezett hallgató | Tanulás tervezése, feladatok és órarend kezelése, kvíz és tanulási terv | Eléri az összes oldalt és funkciót, de kizárólag a **saját** adatait látja és módosíthatja. A bejelentkezési és a regisztrációs oldal a főoldalra irányítja. |

## 2.2 Jogosultsági mátrix

| Funkció | Névtelen látogató | Bejelentkezett hallgató |
|---|---|---|
| Nyitóoldal | Igen | Igen (Irányítópult gombbal) |
| Regisztráció (F-01) | Igen | Nem (átirányítás a főoldalra) |
| Bejelentkezés (F-02) | Igen | Nem (átirányítás a főoldalra) |
| Kijelentkezés és oldalvédelem (F-03) | Nem | Igen |
| Feladatok listázása, felvétele, módosítása, törlése (F-04 – F-07) | Nem | Igen, csak saját feladatok |
| Órarend kezelése (F-08) | Nem | Igen, csak saját órák |
| AI-kvíz témából és fájlból (F-09, F-10) | Nem | Igen |
| Irányítópult (F-12) | Nem | Igen |
| Tanulási terv (F-13) | Nem | Igen, csak saját adatokból |
| Dokumentumtár (F-15) | Nem | Igen, csak saját dokumentumok |
| Időzítő (F-16) | Nem | Igen |

# 3. Funkciók részletes leírása

Az alábbi táblázatok minden funkcióhoz megadják a leírást, a bemenetet, a feldolgozást, a kimenetet, a hibaeseteket, az elfogadási kritériumot, a felelős fejlesztői oldalt és a megvalósítási állapotot.

| **F-01 Regisztráció** | |
|---|---|
| **Leírás** | A látogató új fiókot hoz létre felhasználónévvel, e-mail-címmel és jelszóval. |
| **Bemenet** | Felhasználónév (3–30 karakter, angol betű, szám, `.`, `-`, `_`), e-mail-cím (`név@domain.tld` formátum, a felületen és a szerveren azonos szabállyal), jelszó (min. 6 karakter), jelszó megerősítése. JSON: `username`, `email`, `password`. |
| **Feldolgozás** | A frontend kliensoldalon ellenőrzi a mezőket, a két jelszó egyezését, és jelzi a jelszó erősségét (a beírt jelszó a szem ikonnal megjeleníthető és újra elrejthető). A backend újra validál, ellenőrzi a név és az e-mail egyediségét kis- és nagybetűtől függetlenül, hash-t készít a jelszóból, és elmenti a felhasználót (az e-mail-címet kisbetűsítve). |
| **Kimenet** | Siker esetén átirányítás a bejelentkezési oldalra „Sikeres regisztráció!” üzenettel és előre kitöltött felhasználónévvel. |
| **Hibaesetek** | Érvénytelen adat: a hiba az űrlap alatt jelenik meg, a kérés el sem indul. Szerveroldali validációs hiba: 400, mezőnkénti magyar üzenettel. Foglalt felhasználónév vagy e-mail: 409 („Ez a felhasználónév már foglalt.” / „Ezzel az e-mail-címmel már regisztráltak.”). |
| **Elfogadási kritérium** | Sikeres regisztráció után a felhasználó be tud jelentkezni. Azonos névvel vagy e-mail-címmel (kis- és nagybetűtől függetlenül) nem jön létre második fiók. A jelszó az adatbázisban nem olvasható. |
| **Felelős** | Backend: AuthController (`POST /api/auth/register`), UserRegister. Frontend: `regisztracio.html`, `js/auth.js`. |
| **Állapot** | Kész. |

| **F-02 Bejelentkezés** | |
|---|---|
| **Leírás** | A regisztrált felhasználó felhasználónévvel vagy e-mail-címmel és jelszóval belép a rendszerbe. |
| **Bemenet** | Felhasználónév vagy e-mail, jelszó. JSON: `username`, `password`. |
| **Feldolgozás** | A backend a név (kis- és nagybetűtől függetlenül) vagy az e-mail alapján megkeresi a fiókot, és a jelszót a tárolt hash-sel veti össze. Sikernél munkamenet-cookie-t állít be (`HttpOnly`, `SameSite=Strict`, 7 nap). A frontend a főoldalra irányít. |
| **Kimenet** | Átirányítás a főoldalra (`fooldal.html`), ahol az oldalsávban a felhasználó neve látszik. |
| **Hibaesetek** | Ismeretlen név vagy hibás jelszó esetén 401 ugyanazzal az üzenettel („Hibás felhasználónév vagy jelszó.”), hogy ne derüljön ki, melyik adat volt rossz. A gomb a kérés idejére le van tiltva. |
| **Elfogadási kritérium** | Helyes adatokkal (névvel és e-maillel is, a név betűméretétől függetlenül) a belépés sikerül, hibás adatokkal nem. Hiba után az űrlap használható marad. |
| **Felelős** | Backend: AuthController (`POST /api/auth/login`), UserLogin. Frontend: `bejelentkezes.html`, `js/auth.js`. |
| **Állapot** | Kész. |

| **F-03 Kijelentkezés és oldalvédelem** | |
|---|---|
| **Leírás** | A védett oldalak és az adatvégpontok csak bejelentkezve érhetők el. A felhasználó bármikor kijelentkezhet. |
| **Bemenet** | Védett oldal megnyitása; a „Kilépés” gomb megnyomása. |
| **Feldolgozás** | Védett oldal betöltésekor a `layout.js` lekéri a `GET /api/auth/me` végpontot. 401 esetén a bejelentkezési oldalra irányít, egyébként megjeleníti az oldalt. Ha egy későbbi API-hívás 401-et ad (lejárt munkamenet), a felület szintén a belépésre irányít, „A munkamenet lejárt” üzenettel. A „Kilépés” a `POST /api/auth/logout` végpontot hívja. A szerver minden adatvégponton (`[Authorize]`) maga is ellenőrzi a munkamenetet. |
| **Kimenet** | A védett oldal, vagy átirányítás a bejelentkezési oldalra. |
| **Hibaesetek** | Ha a cookie egy már nem létező felhasználóra mutat (pl. törölt adatbázis), a szerver kilépteti a felhasználót, és 401-et ad. |
| **Elfogadási kritérium** | Bejelentkezés nélkül egyik védett oldal sem nyílik meg, és az API sem ad vissza adatot. Kijelentkezés után a védett oldalak ismét nem érhetők el. |
| **Felelős** | Backend: AuthController (logout, me), `[Authorize]`. Frontend: `js/layout.js`, `js/common.js`. |
| **Állapot** | Kész. |

| **F-04 Feladatok listázása, keresése és szűrése** | |
|---|---|
| **Leírás** | A Feladataim oldal megjeleníti a felhasználó feladatait címmel, leírással, állapottal, prioritással és határidővel, kereshető és szűrhető módon. |
| **Bemenet** | Az oldal megnyitása; keresőszöveg; állapot-, prioritás- és határidő-szűrő (minden határidő, csak lejárt, mai határidő, következő 7 nap, határidő nélkül); rendezés (határidő, prioritás vagy cím szerint). |
| **Feldolgozás** | A `tasks.js` lekéri a `GET /api/tasks` végpontot. A keresés (cím és leírás, kis- és nagybetűtől függetlenül), a szűrés és a rendezés kliensoldalon, azonnal fut. Alapértelmezett rendezés: határidő szerint növekvő, a határidő nélküli feladatok a végén. Prioritás szerinti rendezésnél előbb a Magas, majd a Normál és az Alacsony; cím szerint magyar ábécérendben. A „Mai határidő” és a „Következő 7 nap” szűrő a kész feladatokat nem mutatja. |
| **Kimenet** | Feladatlista jelvényekkel (állapot, prioritás, határidő: „2 nap múlva”, „Tegnap járt le”, a lejárt feladat pirossal), számláló („3 / 5 feladat · 1 kész”). Üres lista: „Még nincs feladatod…”, üres szűrési eredmény: „Nincs a szűrésnek megfelelő feladat.” |
| **Hibaesetek** | Ha a lista nem tölthető be, a lista helyén hibaszöveg, a sarokban hibaértesítés jelenik meg (F-11). |
| **Elfogadási kritérium** | A felhasználó összes saját feladata megjelenik, más felhasználóké soha. A szűrők helyesen működnek és kombinálhatók, a rendezés a kiválasztott szempont szerint történik. |
| **Felelős** | Backend: TasksController (`GET /api/tasks`). Frontend: `feladatok.html`, `js/tasks.js`, `js/utils.js` (filterTasks). |
| **Állapot** | Kész. |

| **F-05 Új feladat felvétele** | |
|---|---|
| **Leírás** | A felhasználó új tanulási feladatot ad hozzá az űrlap kitöltésével. |
| **Bemenet** | Cím (kötelező, max. 200), leírás (max. 2000), állapot (alapérték: Tervezett), prioritás (alapérték: Normál), határidő (opcionális, 2000 és 2100 közötti dátum). |
| **Feldolgozás** | A frontend ellenőrzi a cím meglétét, majd `POST` kérést küld az `/api/tasks` végpontra. A backend validál, a feladatot a bejelentkezett felhasználóhoz rendeli, és menti. |
| **Kimenet** | 201 Created a létrehozott feladattal; a lista frissül, az űrlap alapértékre áll, értesítés: „A feladat hozzáadása sikerült.” |
| **Hibaesetek** | Hiányzó cím: „A feladat címe kötelező.” Érvénytelen állapot vagy prioritás: 400. Szerver- vagy hálózati hiba: hibaüzenet, a lista nem változik. |
| **Elfogadási kritérium** | A felvett feladat azonnal látszik a listában, és újratöltés után is megmarad. A „Magas” prioritás `High` értékkel mentődik. |
| **Felelős** | Backend: TasksController (POST), TaskInput. Frontend: `feladatok.html`, `js/tasks.js`. |
| **Állapot** | Kész. |

| **F-06 Feladat módosítása és kész jelölése** | |
|---|---|
| **Leírás** | A felhasználó módosítja egy feladat adatait, vagy egy kattintással késznek jelöli (illetve visszaállítja). |
| **Bemenet** | A feladat azonosítója és a módosított adatok; vagy a kör alakú „kész” gomb. |
| **Feldolgozás** | A „Módosítás” gomb betölti a feladatot az űrlapba („Feladat szerkesztése”), mentéskor `PUT /api/tasks/{id}` kérés megy. A „kész” gomb `PUT` kéréssel Kész vagy Tervezett állapotba vált. A szerver csak a saját feladatot módosítja. |
| **Kimenet** | 204 No Content; a lista frissül, értesítés: „A feladat módosítása sikerült.” vagy „Szép munka! A feladat kész.” A kész feladat címe áthúzva jelenik meg. |
| **Hibaesetek** | Nem létező vagy más felhasználóhoz tartozó feladat: 404. Validációs hiba: 400, az üzenet az űrlap alatt jelenik meg. A „Mégse” gomb módosítás nélkül visszaállítja az űrlapot. |
| **Elfogadási kritérium** | A módosított adatok mentés után látszanak és tartósak. A „Mégse” nem változtat az adatokon. |
| **Felelős** | Backend: TasksController (PUT). Frontend: `js/tasks.js`. |
| **Állapot** | Kész. |

| **F-07 Feladat törlése** | |
|---|---|
| **Leírás** | A felhasználó végleg töröl egy feladatot. |
| **Bemenet** | A feladat azonosítója; megerősítés a böngésző párbeszédablakában. |
| **Feldolgozás** | A „Törlés” gomb megerősítést kér („Biztosan törlöd ezt a feladatot: …?”). Igen válasz esetén `DELETE /api/tasks/{id}` kérés megy. |
| **Kimenet** | 204 No Content; a feladat eltűnik a listából, értesítés: „A feladat törlése sikerült.” |
| **Hibaesetek** | Nem létező vagy más felhasználóhoz tartozó feladat: 404. Hiba esetén a gomb újra használható. |
| **Elfogadási kritérium** | Megerősítés nélkül nem történik törlés. Megerősítés után a feladat nem szerepel a listában, és újratöltés után sem tér vissza. |
| **Felelős** | Backend: TasksController (DELETE). Frontend: `js/tasks.js`. |
| **Állapot** | Kész. |

| **F-08 Órarend kezelése** | |
|---|---|
| **Leírás** | A felhasználó heti nézetben látja az óráit, és felveheti, szerkesztheti, törölheti őket. |
| **Bemenet** | Tantárgy (kötelező), nap (hétfő–vasárnap), kezdés és befejezés (`ÓÓ:PP`), terem, oktató (opcionális), szín (8 előre megadott vagy egyéni). |
| **Feldolgozás** | Az oldal a `GET /api/timetable` végpontból heti rácsot épít (H–P, kapcsolóval vagy hétvégi óra esetén H–V), a mai napot kiemeli. A „Heti nézet” / „Mai nap” kapcsolóval csak a mai nap órái is megjeleníthetők (napi nézetben a hétvége-kapcsoló nem használható). Az oldal tetején a „Következő órád” kártya mutatja a legközelebbi, még el nem kezdődött órát (ma, holnap, a hét egy napján vagy jövő héten). Mentés előtt a kliens ellenőrzi a kötelező mezőket, az időrendet és az ütközést, majd `POST` / `PUT` kérést küld. A szerver ugyanezeket újra ellenőrzi. Egy órára kattintva az óra szerkeszthető vagy törölhető (megerősítéssel). |
| **Kimenet** | Az óra a megfelelő nap oszlopában jelenik meg (idő, tantárgy, terem, oktató, színes jelölés). Heti összesítő: „5 óra hetente · összesen 8 óra 10 perc”. Következő óra: tantárgy, nap, idősáv, terem, oktató; ha nincs óra: „Még nincs felvett órád”. Napi nézetben óra nélküli napon: „Ma nincs órád”. |
| **Hibaesetek** | Hiányzó tantárgy, rossz időformátum, ha a befejezés nem a kezdés után van: 400. Ütközés: 409 („Ütközés: ebben az idősávban már van órád (Matek, 08:00–09:40).”). Nem létező vagy más felhasználóhoz tartozó óra: 404. |
| **Elfogadási kritérium** | Érvényes óra mentés után a megfelelő napon jelenik meg. Ütköző vagy hibás időpontú óra nem kerül mentésre. Más felhasználó órái nem látszanak, és nem okoznak ütközést. |
| **Felelős** | Backend: TimeTableController (`/api/timetable`), TimeTableInput. Frontend: `orarend.html`, `js/timetable.js`. |
| **Állapot** | Kész. |

| **F-09 AI-kvíz generálása témából** | |
|---|---|
| **Leírás** | A felhasználó megad egy témát és egy kérdésszámot, a rendszer pedig magyar nyelvű, négyválaszos gyakorlókvízt készít belőle, amelyet a felhasználó ki is tölthet. |
| **Bemenet** | Téma (kötelező, max. 200 karakter), kérdések száma 1–10 (alapérték: 5). JSON: `topic`, `questionCount`. |
| **Feldolgozás** | A frontend és az AiController is ellenőrzi a bemenetet. Az AiService magyar nyelvű promptot állít össze, és meghívja a Groq API-t (`openai/gpt-oss-120b`, JSON-kimenet). Az `AiResponseParser` kiszűri a hibás kérdéseket (rossz index, hiányzó opció). A felület egyszerre egy kérdést mutat rádiógombokkal; az „Előző” és „Következő” gombokkal, illetve a számozott kérdésjelölőkkel lehet lapozni, a haladásjelző mutatja, hányadik kérdésnél tart a felhasználó. A „Megjelölés későbbre” gombbal egy kérdés megjelölhető (a jelölő kiemelve jelenik meg), majd visszavonható. Kiértékelés után minden kérdés egyszerre látszik, a lapozó eszközök eltűnnek. A „Kiértékelés” gomb figyelmeztet a megválaszolatlan kérdésekre, majd kiszámolja a pontszámot. |
| **Kimenet** | Kérdések kérdésenként négy válaszlehetőséggel, „2 / 5 kérdés” haladásjelzővel és kérdésjelölőkkel. Kiértékelés után: pontszám-gyűrű (%), „x / y helyes válasz”, biztató üzenet, a helyes válasz zölddel, a hibás pirossal, kérdésenként magyarázat. |
| **Hibaesetek** | Üres téma: „A téma megadása kötelező!” (kérés nélkül). Kérdésszám 1–10-en kívül: 400. Hiányzó vagy érvénytelen API-kulcs: 503. Túl sok kérés: 429. AI-hiba vagy használhatatlan válasz: 502. Időtúllépés: 504. Minden esetben magyar üzenet, a belső részletek nélkül. |
| **Elfogadási kritérium** | Érvényes témára feldolgozható kvíz jön vissza, minden kérdés érvényes helyes-válasz sorszámmal. Hibás bemenetnél a kérés nem jut el az AI-szolgáltatáshoz. A kiértékelés helyesen számolja a pontszámot. |
| **Felelős** | Backend: AiController (`POST /api/ai/generate-quiz`), AiService, AiResponseParser. Frontend: `kviz.html`, `js/quiz.js`. |
| **Állapot** | Kész. |

| **F-10 AI-kvíz generálása feltöltött tananyagból** | |
|---|---|
| **Leírás** | A felhasználó tananyagot tölt fel, és a rendszer kizárólag annak szövege alapján készít kvízt. |
| **Bemenet** | Fájl (.pdf, .pptx, .docx, .txt vagy .md, max. 10 MB), kattintással vagy húzással kiválasztva; kérdések száma 1–10 (alapérték: 5). Multipart űrlap: `file`, `questionCount`. |
| **Feldolgozás** | A frontend ellenőrzi a kiterjesztést és a méretet. A DocumentTextExtractor kinyeri a szöveget (DOCX-nél bekezdésenként). Az AiService a szöveg első 15 000 karakteréből promptot készít, amely tiltja a szövegen kívüli információ használatát. A folytatás az F-09 szerint történik. |
| **Kimenet** | Az F-09 szerinti kvíz a feltöltött szövegre építve. A kvíz címe a fájl neve. |
| **Hibaesetek** | Nincs kiválasztott fájl: „Válassz ki egy tananyagfájlt!” Nem támogatott formátum: „Nem támogatott fájlformátum (…). Támogatott: .pdf, .pptx, .docx, .txt, .md” (kliens- és szerveroldalon is). 10 MB-nál nagyobb fájl: 400. Üres vagy szkennelt fájl, amiből nem nyerhető ki szöveg: 400. Sérült vagy jelszóval védett fájl: 400. AI-hibák: ld. F-09. |
| **Elfogadási kritérium** | Támogatott fájlból érvényes kvíz készül. Nem támogatott, üres vagy túl nagy fájlnál a kérés elutasításra kerül, és az AI-szolgáltatás nem hívódik. A feltöltött fájl nem kerül lemezre. |
| **Felelős** | Backend: AiController (`POST /api/ai/generate-quiz-from-file`), DocumentTextExtractor, AiService. Frontend: `kviz.html`, `js/quiz.js`. |
| **Állapot** | Kész. |

| **F-11 Hibaüzenetek és visszajelzések** | |
|---|---|
| **Leírás** | A felhasználó minden műveletről érthető, rövid visszajelzést kap, sikerről és hibáról egyaránt. |
| **Bemenet** | A backend válasza (siker vagy hiba) vagy hálózati hiba. |
| **Feldolgozás** | A `common.js` `apiRequest` függvénye a hibás válaszból kiolvassa az üzenetet (`message`, illetve a validációs `errors` mezőit), ennek hiányában általános szöveget használ. Elérhetetlen szervernél: „Nem sikerült elérni a szervert. Fut az alkalmazás?” Az űrlaphibák az űrlap alatt, a sikeres műveletek a képernyő sarkában (toast) jelennek meg. A gombok a kérés idejére letiltódnak, és töltésjelzőt mutatnak. |
| **Kimenet** | Látható üzenet vagy értesítés, töltésjelző. |
| **Hibaesetek** | Ismeretlen hibaformátumnál általános üzenet jelenik meg, a felület nem fagy le. |
| **Elfogadási kritérium** | Minden elutasított művelet külön, érthető magyar üzenetet ad, és a felület használható marad. A felhasználói adatok (pl. egy HTML-kódot tartalmazó feladatcím) szövegként jelennek meg, nem futnak le. |
| **Felelős** | Frontend: `js/common.js`, `js/utils.js` (extractErrorMessage, escapeHtml), minden oldalszkript. |
| **Állapot** | Kész. |

| **F-12 Irányítópult** | |
|---|---|
| **Leírás** | A főoldal áttekintést ad a felhasználó tanulási helyzetéről. |
| **Bemenet** | A főoldal megnyitása. |
| **Feldolgozás** | A `dashboard.js` egyszerre kéri le a feladatokat és az órarendet, és kliensoldalon számolja a statisztikákat. |
| **Kimenet** | Napszaknak megfelelő üdvözlés névvel; gyorsgombok (Új feladat, AI-kvíz, Tanulási terv); négy statisztika (összes, folyamatban, kész, lejárt); haladásjelző (a kész feladatok aránya); a mai nap órái időrendben; legfeljebb 5 közelgő, nem kész feladat határidő, majd prioritás szerint; a nyitott feladatok megoszlása prioritás szerint (Magas, Normál, Alacsony: darabszám és arányjelző sáv); heti órarendi összesítő (órák száma hetente, összes órarendi idő, aktív napok száma). |
| **Hibaesetek** | Betöltési hiba esetén hibaértesítés jelenik meg. Ha ma nincs óra: „Ma nincs órád…”, ha nincs nyitott feladat: „Nincs nyitott feladatod.” (a közelgő feladatoknál és a prioritás szerinti összesítőben is), ha nincs felvett óra: „Még nincs órád felvéve az órarendbe.” |
| **Elfogadási kritérium** | A statisztikák pontosan megegyeznek a feladatlista adataival, a kész feladatok nem szerepelnek a közelgők között és a prioritás szerinti összesítőben. A heti összesítő megegyezik az órarend adataival. |
| **Felelős** | Frontend: `fooldal.html`, `js/dashboard.js`, `js/utils.js` (taskStats, upcomingTasks). |
| **Állapot** | Kész. |

| **F-13 Tanulási terv** | |
|---|---|
| **Leírás** | Az AI a felhasználó feladatai (prioritás, határidő, állapot) és órarendje alapján napokra bontott tanulási tervet készít. |
| **Bemenet** | Fókusz (szabad szöveg, opcionális, max. 500 karakter), időtáv 1–30 nap (alapérték: 7), kész feladatok bevonása (alapértelmezésben nem). JSON: `focusNote`, `maxDays`, `includeCompletedTasks`. |
| **Feldolgozás** | Az oldal először megmutatja, hány nyitott feladat és óra alapján készül a terv. A backend összegyűjti a felhasználó saját adatait, a mai dátummal együtt elküldi az AI-nak, és arra utasítja, hogy kerülje a foglalt órákat, és a sürgős feladatokat tegye előre. A választ az `AiResponseParser` ellenőrzi, sorba rendezi és újraszámozza. |
| **Kimenet** | Stratégia-összefoglaló; napokra csoportosított idővonal (sorszám, feladat, idősáv, becsült idő, prioritás, indoklás) napi összidővel; tanulási tippek. A „Lista” / „Heti naptár” kapcsolóval a terv naponkénti oszlopokban, naptárszerűen is megjeleníthető; új terv mindig lista nézetben nyílik meg. |
| **Hibaesetek** | Nincs nyitott feladat: 400 („Nincs olyan feladatod, amiből tanulási tervet lehetne készíteni…”), AI-hívás nélkül. Az időtáv 1–30-on kívül vagy 500 karakternél hosszabb fókusz: 400. AI-hibák: ld. F-09. |
| **Elfogadási kritérium** | A terv csak a felhasználó saját feladataiból és óráiból készül, és napok szerint csoportosítva jelenik meg. |
| **Felelős** | Backend: AiController (`POST /api/ai/generate-study-plan`), AiService, AiResponseParser. Frontend: `tanulasi-terv.html`, `js/studyplan.js`. |
| **Állapot** | Kész. |

| **F-14 Megjelenés: téma és mobilnézet** | |
|---|---|
| **Leírás** | A felület világos és sötét témában, valamint mobilon is használható. |
| **Bemenet** | A téma kapcsoló gomb az oldalsávban; a képernyő szélessége. |
| **Feldolgozás** | A téma a böngésző `localStorage`-ában marad meg, és már az oldal betöltésekor érvényesül. 860 px alatt az oldalsáv becsúszó menüvé alakul (hamburger gomb), a rácsok egy oszlopba rendeződnek. |
| **Kimenet** | Egységes megjelenés minden oldalon, mindkét témában. |
| **Hibaesetek** | Ha a `localStorage` nem elérhető (pl. privát mód), a világos téma marad. |
| **Elfogadási kritérium** | A választott téma újratöltés után is megmarad. 390 px széles képernyőn minden funkció elérhető. |
| **Felelős** | Frontend: `css/style.css`, `js/layout.js`, `js/common.js`. |
| **Állapot** | Kész. |

| **F-15 Dokumentumtár** | |
|---|---|
| **Leírás** | A felhasználó jegyzeteket és tananyagfájlokat tárol tantárgyanként, kereshető listában. A dokumentumokat letöltheti, szerkesztheti és törölheti. |
| **Bemenet** | Cím (kötelező, max. 200), tantárgy (opcionális, max. 120, a már használt tantárgyak felajánlásával), jegyzetszöveg (opcionális), fájl (opcionális; .pdf, .docx, .txt, .md, .png, .jpg, .jpeg, max. 20 MB, kattintással vagy húzással). A jegyzetszöveg és a fájl közül legalább az egyik kötelező. Feltöltés: multipart űrlap (`title`, `subjectName`, `noteContent`, `file`). Szerkesztés: JSON (`id`, `title`, `subjectName`, `noteContent`). |
| **Feldolgozás** | A `documents.js` lekéri a `GET /api/documents` végpontot, és a listát a létrehozás ideje szerint csökkenő sorrendben mutatja. A keresés (cím, jegyzet, fájlnév, tantárgy) és a tantárgyszűrő kliensoldalon, azonnal fut. Feltöltés előtt a kliens ellenőrzi a címet, a kiterjesztést és a méretet, majd `POST /api/documents/upload` kérést küld. A szerver újra ellenőriz, a fájlt egyedi (GUID) néven menti az `App_Data/uploads` mappába, és a dokumentumot a bejelentkezett felhasználóhoz rendeli. A fájlnévre kattintva a `GET /api/documents/{id}/download` az eredeti néven tölti le a fájlt. Szerkesztéskor csak a cím, a tantárgy és a jegyzet módosítható (`PUT /api/documents/{id}`), a csatolt fájl nem cserélhető. Törléskor a szerver a tárolt fájlt is törli. Minden végpont csak a felhasználó saját dokumentumait éri el. |
| **Kimenet** | Dokumentumlista: cím, jegyzet (4 sor után levágva), jelvények (tantárgy, letölthető fájlnév mérettel, létrehozás dátuma), számláló („3 / 5 dokumentum”). Értesítések: „A dokumentum feltöltése sikerült.”, „A dokumentum módosítása sikerült.”, „A dokumentum törlése sikerült.” Üres lista: „Még nincs dokumentumod…”, üres szűrési eredmény: „Nincs a szűrésnek megfelelő dokumentum.” |
| **Hibaesetek** | Hiányzó cím: „A cím megadása kötelező.” Se jegyzet, se fájl: „Adj meg jegyzetszöveget vagy tölts fel egy fájlt.” Nem támogatott fájltípus vagy 20 MB-nál nagyobb fájl: hibaüzenet az űrlap alatt (kliens- és szerveroldalon is, 400). Nem létező vagy más felhasználóhoz tartozó dokumentum: 404 („A dokumentum nem található.”). Fájl nélküli dokumentum letöltése: 400, hiányzó tárolt fájl: 404. Törlés csak megerősítés után történik. |
| **Elfogadási kritérium** | A feltöltött dokumentum azonnal megjelenik a listában, újratöltés után is megmarad, a fájl letölthető az eredeti nevén. Más felhasználó dokumentumai nem látszanak, és azonosító ismeretében sem tölthetők le, módosíthatók vagy törölhetők. Törlés után a fájl a tárhelyről is eltűnik. |
| **Felelős** | Backend: DocumentsController (`/api/documents`), DocumentStorageService, StudyDocument. Frontend: `dokumentumok.html`, `js/documents.js`. |
| **Állapot** | Kész. |

| **F-16 Időzítő** | |
|---|---|
| **Leírás** | A felhasználó a tanulást fókuszált tanulási szakaszokra és szünetekre osztja egy visszaszámláló időzítővel. |
| **Bemenet** | Mód (Tanulás, Rövid szünet, Hosszú szünet); Indítás / Szüneteltetés / Folytatás, Visszaállítás, Következő szakasz gombok; időtartamok: tanulás 1–90 perc (alapérték: 25), rövid szünet 1–30 perc (5), hosszú szünet 1–60 perc (15), tanulási szakaszok száma hosszú szünet előtt 1–20 (4); böngészős értesítések engedélyezése. |
| **Feldolgozás** | Az időzítő teljesen a böngészőben fut, szerverhívás nélkül. A hátralévő időt a befejezés időpontjából számolja, így háttérbe tett lapon sem csúszik el. Egy szakasz végén értesítést küld (ha a böngésző engedélyezte, rendszerértesítést, egyébként a felületen), és felajánlja a következő szakaszt: tanulás után rövid szünetet, a beállított számú tanulási szakasz után hosszú szünetet, szünet után tanulást. Az időtartamok mentés előtt ellenőrződnek, és a böngésző `localStorage`-ában maradnak meg. Futó időzítő mellett a beállítás nem menthető. |
| **Kimenet** | Kör alakú visszaszámláló (perc:másodperc, mód, állapotszöveg) fogyó körívvel; a böngészőfül címében is a hátralévő idő; befejezett tanulási szakaszok számlálója („2 / 4”). Értesítés: „A tanulási szakasz véget ért” / „A szünet véget ért”. |
| **Hibaesetek** | Tartományon kívüli vagy nem egész időtartam: „1 és 90 perc közötti egész számot adj meg.” (a mezőnek megfelelő határral), a beállítás nem mentődik. Futó időzítő mellett mentés: „Előbb szüneteltesd az időzítőt a beállítások módosításához.” Értesítéseket nem támogató böngésző: „Ez a böngésző nem támogatja az értesítéseket.” Ha a `localStorage` nem elérhető, az alapértékek érvényesek. |
| **Elfogadási kritérium** | Az időzítő a beállított időtől pontosan nulláig számol vissza, szüneteltethető és folytatható. A beállított számú tanulási szakasz után hosszú szünetet ajánl fel. A mentett időtartamok újratöltés után is megmaradnak. |
| **Felelős** | Frontend: `timer.html`, `js/timer.js`, `css/timer.css`. |
| **Állapot** | Kész. |

# 4. Főbb folyamatok

## 4.1 A feladat állapotátmenetei

![Ábra – A feladat állapotdiagramja](kepek/feladat-allapotok.png)

| Forrás állapot | Esemény | Cél állapot |
|---|---|---|
| (nincs feladat) | Új feladat mentése (F-05) | A választott állapot, alapértelmezés szerint Tervezett |
| Tervezett | Módosítás mentése, állapot: Folyamatban (F-06) | Folyamatban |
| Tervezett / Folyamatban | Módosítás mentése vagy „kész” pipa (F-06) | Kész |
| Kész | A pipa visszavétele (F-06) | Tervezett |
| Kész | Módosítás mentése, állapot: Folyamatban (F-06) | Folyamatban |
| Bármelyik | Törlés megerősítése (F-07) | (nincs feladat) |
| Bármelyik | Törlés elvetése, „Mégse” vagy sikertelen mentés | Változatlan |

## 4.2 A bejelentkezési állapot átmenetei

| Forrás állapot | Esemény | Cél állapot |
|---|---|---|
| Nincs fiók | Sikeres regisztráció (F-01) | Nem bejelentkezett (a fiók létrejött) |
| Nem bejelentkezett | Sikeres bejelentkezés (F-02) | Bejelentkezett (munkamenet-cookie) |
| Nem bejelentkezett | Hibás belépési adatok (F-02) | Nem bejelentkezett (hibaüzenettel) |
| Bejelentkezett | Kijelentkezés (F-03) | Nem bejelentkezett |
| Bejelentkezett | 7 nap használat nélkül (a cookie lejár) | Nem bejelentkezett; a következő oldalbetöltésnél átirányítás a belépésre |

## 4.3 Egy kvízgenerálás teljes folyamata

| Lépés | Résztvevő | Tevékenység |
|---|---|---|
| 1 | Frontend (`quiz.js`) | A felhasználó megadja a témát és a kérdésszámot (vagy kiválaszt egy fájlt). Kliensoldali ellenőrzés után a kérés elindul, a felület töltésjelzőt mutat. |
| 2 | Backend (AiController) | Munkamenet-ellenőrzés (`[Authorize]`), a bemenet ellenőrzése: téma, kérdésszám 1–10, fájl mérete és típusa. |
| 3 | Backend (DocumentTextExtractor) | Fájl esetén a szöveg kinyerése a kiterjesztés szerint; üres eredménynél 400. |
| 4 | Backend (AiService) | Prompt összeállítása; fájlnál a szöveg első 15 000 karaktere kerül bele. |
| 5 | Groq API | A kvíz előállítása JSON formátumban. |
| 6 | Backend (AiResponseParser) | A válasz ellenőrzése, a hibás kérdések kiszűrése, QuizResponse előállítása; hibánál magyar üzenetű 4xx/5xx válasz. |
| 7 | Frontend (`quiz.js`) | A kérdések megjelenítése, kitöltés, kiértékelés pontszámmal és magyarázatokkal. |

# 5. Használati esetek

![Ábra – Használatieset-diagram](kepek/hasznalati-esetek.png "width=14")

| **UC-01 Regisztráció** | |
|---|---|
| **Szereplő** | Névtelen látogató |
| **Előfeltétel** | A szerver fut, a regisztrációs oldal betöltődött. |
| **Fő forgatókönyv** | 1. A látogató megadja a felhasználónevét, az e-mail-címét és kétszer a jelszavát. 2. Rákattint a „Regisztráció” gombra. 3. A rendszer ellenőrzi az adatokat és az egyediséget, hash-eli a jelszót, és menti a fiókot. 4. A felület átirányít a bejelentkezésre, sikerüzenettel és kitöltött felhasználónévvel. |
| **Alternatív folyamat** | Érvénytelen adat, eltérő jelszavak, foglalt felhasználónév vagy e-mail esetén a rendszer hibaüzenetet ad, és nem hoz létre fiókot. |
| **Utófeltétel** | Új fiók létezik, a felhasználó bejelentkezhet (UC-02). |

| **UC-02 Bejelentkezés** | |
|---|---|
| **Szereplő** | Névtelen látogató |
| **Előfeltétel** | A felhasználónak van fiókja. |
| **Fő forgatókönyv** | 1. A felhasználó megadja a nevét (vagy e-mail-címét) és a jelszavát. 2. Rákattint a „Bejelentkezés” gombra. 3. A rendszer ellenőrzi a jelszót, és munkamenetet hoz létre. 4. Megnyílik a főoldal (irányítópult). |
| **Alternatív folyamat** | Hibás adatok esetén a rendszer „Hibás felhasználónév vagy jelszó.” üzenetet ad, a felhasználó újra próbálkozhat. |
| **Utófeltétel** | A felhasználó bejelentkezett állapotban van. |

| **UC-03 Feladat felvétele** | |
|---|---|
| **Szereplő** | Bejelentkezett hallgató |
| **Előfeltétel** | A hallgató bejelentkezett, a Feladataim oldal megnyílt. |
| **Fő forgatókönyv** | 1. A hallgató megadja a feladat címét és leírását, kiválasztja az állapotot és a prioritást, és megadhat határidőt. 2. Rákattint a „Feladat hozzáadása” gombra. 3. A rendszer elmenti a feladatot a hallgatóhoz rendelve. 4. A lista frissül, értesítés jelenik meg, az űrlap alapértékre áll. |
| **Alternatív folyamat** | Hiányzó cím esetén hibaüzenet jelenik meg. Szerverhiba esetén a lista változatlan marad (UC-08). |
| **Utófeltétel** | Az új feladat szerepel a listában, az irányítópulton és az adatbázisban. |

| **UC-04 Feladat módosítása / kész jelölése** | |
|---|---|
| **Szereplő** | Bejelentkezett hallgató |
| **Előfeltétel** | Legalább egy feladat létezik. |
| **Fő forgatókönyv** | 1. A hallgató a feladat „Módosítás” gombjára kattint. 2. Az űrlapon megváltoztatja a kívánt adatokat. 3. Rákattint a „Mentés” gombra. 4. A rendszer frissíti a feladatot, a lista újratöltődik, értesítés jelenik meg. |
| **Alternatív folyamat** | A kör alakú „kész” gombbal a feladat egy kattintással Kész állapotba kerül (vagy vissza Tervezettbe). A „Mégse” gomb módosítás nélkül visszaállítja az űrlapot. |
| **Utófeltétel** | A feladat a módosított adatokkal szerepel a listában. |

| **UC-05 Feladat törlése** | |
|---|---|
| **Szereplő** | Bejelentkezett hallgató |
| **Előfeltétel** | Legalább egy feladat létezik. |
| **Fő forgatókönyv** | 1. A hallgató a feladat „Törlés” gombjára kattint. 2. A böngésző megerősítést kér. 3. A hallgató jóváhagyja a törlést. 4. A rendszer törli a feladatot, a lista frissül, értesítés jelenik meg. |
| **Alternatív folyamat** | Ha a hallgató elveti a megerősítést, a feladat megmarad. |
| **Utófeltétel** | A feladat nem szerepel többé a listában és az adatbázisban. |

| **UC-06 Kvíz készítése témából** | |
|---|---|
| **Szereplő** | Bejelentkezett hallgató, Groq AI (külső rendszer) |
| **Előfeltétel** | A hallgató bejelentkezett, az AI-szolgáltatás elérhető, és az API-kulcs be van állítva. |
| **Fő forgatókönyv** | 1. A hallgató megadja a kvíz témáját és a kérdések számát (1–10). 2. Rákattint a „Kvíz generálása” gombra. 3. A backend ellenőrzi a bemenetet, és az AI-szolgáltatással legenerálja a kérdéseket. 4. A felület megjeleníti a kérdéseket. 5. A hallgató megjelöli a válaszait, és a „Kiértékelés” gombra kattint. 6. A felület mutatja a pontszámot, a helyes válaszokat és a magyarázatokat. |
| **Alternatív folyamat** | Üres téma vagy érvénytelen kérdésszám esetén a rendszer hibaüzenetet ad, és nem hív AI-t. Megválaszolatlan kérdés esetén a kiértékelés előtt megerősítést kér. AI-hiba esetén: UC-08. |
| **Utófeltétel** | A hallgató kitöltötte a kvízt, és látja az eredményét. A kvíz nem kerül mentésre. |

| **UC-07 Kvíz készítése feltöltött tananyagból** | |
|---|---|
| **Szereplő** | Bejelentkezett hallgató, Groq AI (külső rendszer) |
| **Előfeltétel** | A hallgatónál van támogatott formátumú tananyag (.pdf, .pptx, .docx, .txt, .md, max. 10 MB). |
| **Fő forgatókönyv** | 1. A hallgató a „Tananyagból” fülre vált. 2. Kiválasztja vagy behúzza a fájlt, és megadja a kérdések számát. 3. A frontend feltölti a fájlt. 4. A rendszer kinyeri a szöveget, és abból generálja a kvízt. 5. A kitöltés és a kiértékelés az UC-06 szerint történik. |
| **Alternatív folyamat** | Nem támogatott formátum, túl nagy, üres, sérült vagy szkennelt fájl esetén a rendszer magyarázó hibaüzenetet ad. |
| **Utófeltétel** | A kvíz a feltöltött tananyag szövegére épül. A fájl nem kerül tárolásra. |

| **UC-08 Szerver- vagy AI-hiba kezelése** | |
|---|---|
| **Szereplő** | Bejelentkezett hallgató |
| **Előfeltétel** | A backend vagy az AI-szolgáltatás nem működik megfelelően (UC-06, UC-07, UC-10 kiterjesztése). |
| **Fő forgatókönyv** | 1. A hallgató elindít egy műveletet (pl. kvízgenerálást). 2. A kérés sikertelen: hálózati hiba vagy 4xx/5xx válasz. 3. A felület érthető magyar hibaüzenetet jelenít meg, a töltésjelző eltűnik, a gombok újra használhatók. |
| **Alternatív folyamat** | A szolgáltatás helyreállása után a hallgató megismételheti a műveletet. |
| **Utófeltétel** | Az adatok nem sérülnek, a felület használható marad. |

| **UC-09 Órarend kezelése** | |
|---|---|
| **Szereplő** | Bejelentkezett hallgató |
| **Előfeltétel** | A hallgató bejelentkezett, az Órarend oldal megnyílt. |
| **Fő forgatókönyv** | 1. A hallgató megadja a tantárgyat, a napot, a kezdést és a befejezést, és megadhat termet, oktatót és színt. 2. Rákattint az „Óra hozzáadása” gombra. 3. A rendszer ellenőrzi az adatokat és az ütközést, majd elmenti az órát. 4. Az óra megjelenik a heti nézetben a megfelelő napon. |
| **Alternatív folyamat** | Ütközés vagy hibás időpont esetén a rendszer hibaüzenetet ad, és nem ment. Egy órára kattintva a hallgató módosíthatja vagy törölheti azt. |
| **Utófeltétel** | Az óra tartósan szerepel az órarendben. |

| **UC-10 Tanulási terv készítése** | |
|---|---|
| **Szereplő** | Bejelentkezett hallgató, Groq AI (külső rendszer) |
| **Előfeltétel** | A hallgatónak van legalább egy nyitott feladata. |
| **Fő forgatókönyv** | 1. A hallgató megnyitja a Tanulási terv oldalt. 2. Megadja a fókuszt és az időtávot. 3. Rákattint a „Tanulási terv készítése” gombra. 4. A rendszer a hallgató feladataiból és órarendjéből tervet készít. 5. A felület napokra bontva megjeleníti a tervet és a tippeket. |
| **Alternatív folyamat** | Ha nincs nyitott feladat, a rendszer hibaüzenetet ad, és a Feladataim oldalra irányítja a figyelmet. AI-hiba esetén: UC-08. |
| **Utófeltétel** | A hallgató látja a javasolt tanulási ütemtervet. A terv nem kerül mentésre. |

| **UC-11 Irányítópult megtekintése** | |
|---|---|
| **Szereplő** | Bejelentkezett hallgató |
| **Előfeltétel** | A hallgató bejelentkezett. |
| **Fő forgatókönyv** | 1. Bejelentkezés után, vagy a „Főoldal” menüpontra kattintva megnyílik az irányítópult. 2. A rendszer megjeleníti a statisztikákat, a haladást, a mai órákat és a közelgő feladatokat. 3. A hallgató a gyorsgombokkal a kívánt funkcióra lép. |
| **Alternatív folyamat** | Ha nincs adat, az üres állapot üzenetei jelennek meg. |
| **Utófeltétel** | – |

| **UC-12 Kijelentkezés** | |
|---|---|
| **Szereplő** | Bejelentkezett hallgató |
| **Előfeltétel** | A hallgató bejelentkezett. |
| **Fő forgatókönyv** | 1. A hallgató az oldalsávban a „Kilépés” gombra kattint. 2. A rendszer megszünteti a munkamenetet. 3. Megnyílik a bejelentkezési oldal. |
| **Alternatív folyamat** | – |
| **Utófeltétel** | A védett oldalak és az adatok csak újabb bejelentkezés után érhetők el. |

| **UC-13 Dokumentum feltöltése és kezelése** | |
|---|---|
| **Szereplő** | Bejelentkezett hallgató |
| **Előfeltétel** | A hallgató bejelentkezett, a Dokumentumtár oldal megnyílt. |
| **Fő forgatókönyv** | 1. A hallgató megadja a dokumentum címét és tantárgyát. 2. Jegyzetet ír, és/vagy kiválaszt vagy behúz egy fájlt. 3. Rákattint a „Dokumentum mentése” gombra. 4. A rendszer ellenőrzi az adatokat, eltárolja a fájlt, és a dokumentumot a hallgatóhoz rendeli. 5. A lista frissül, értesítés jelenik meg. 6. A hallgató később a fájl nevére kattintva letölti a fájlt. |
| **Alternatív folyamat** | Hiányzó cím, hiányzó jegyzet és fájl, nem támogatott vagy túl nagy fájl esetén a rendszer hibaüzenetet ad, és nem ment. A „Módosítás” gombbal a cím, a tantárgy és a jegyzet módosítható. A „Törlés” gomb megerősítés után a dokumentumot és a fájlt is törli. Keresővel és tantárgyszűrővel a lista szűkíthető. |
| **Utófeltétel** | A dokumentum tartósan szerepel a hallgató dokumentumtárában, más felhasználók nem érik el. |

| **UC-14 Tanulás időzítővel** | |
|---|---|
| **Szereplő** | Bejelentkezett hallgató |
| **Előfeltétel** | A hallgató bejelentkezett, az Időzítő oldal megnyílt. |
| **Fő forgatókönyv** | 1. A hallgató igény szerint beállítja és elmenti az időtartamokat. 2. Rákattint az „Indítás” gombra. 3. Az időzítő visszaszámol. 4. A szakasz végén a rendszer értesítést küld, és felajánlja a következő szakaszt (rövid vagy hosszú szünet, illetve tanulás). 5. A hallgató a „Következő szakasz” gombbal folytatja. |
| **Alternatív folyamat** | A hallgató az időzítőt szüneteltetheti, folytathatja, visszaállíthatja, vagy kézzel másik módra válthat. Engedélyezheti a böngészős értesítéseket. Érvénytelen időtartam esetén a beállítás nem mentődik. |
| **Utófeltétel** | A befejezett tanulási szakaszok száma látszik. Az időtartamok a böngészőben megmaradnak, a szerveren nem tárolódik adat. |

# 6. Felület és adatcsere

## 6.1 Oldalak

| Oldal | Fájl | Elérés | Funkciók |
|---|---|---|---|
| Nyitóoldal | `index.html` | Mindenki | Bemutatkozás, belépés vagy regisztráció, illetve Irányítópult gomb |
| Bejelentkezés | `bejelentkezes.html` | Látogató | F-02 |
| Regisztráció | `regisztracio.html` | Látogató | F-01 |
| Főoldal | `fooldal.html` | Bejelentkezett | F-12 |
| Feladataim | `feladatok.html` | Bejelentkezett | F-04 – F-07 |
| Órarend | `orarend.html` | Bejelentkezett | F-08 |
| AI-kvíz | `kviz.html` | Bejelentkezett | F-09, F-10 |
| Tanulási terv | `tanulasi-terv.html` | Bejelentkezett | F-13 |
| Dokumentumtár | `dokumentumok.html` | Bejelentkezett | F-15 |
| Időzítő | `timer.html` | Bejelentkezett | F-16 |

Minden bejelentkezett oldal közös kerete: bal oldali menü (Főoldal, Feladataim, Órarend, Dokumentumtár, AI eszközök: AI-kvíz, Tanulási terv, Tanulási eszközök: Időzítő), alul a felhasználó neve, a téma kapcsoló és a „Kilépés” gomb (F-03, F-14).

## 6.2 Képernyőtervek

Az alábbi képek a megvalósított felületet mutatják mintaadatokkal.

![Ábra – Főoldal (irányítópult): statisztikák, haladás, mai órák, közelgő feladatok](kepek/kepernyo-fooldal.png "width=13")

![Ábra – Feladataim: űrlap határidővel, kereshető és szűrhető lista, gyors kész jelölés](kepek/kepernyo-feladatok.png "width=11")

![Ábra – Órarend: heti nézet a mai nap kiemelésével, alatta az óra űrlapja](kepek/kepernyo-orarend.png "width=13")

![Ábra – AI-kvíz kiértékelés után: pontszám, helyes és hibás válaszok, magyarázat](kepek/kepernyo-kviz.png "width=13")

## 6.3 API végpontok

A teljes leírás a `docs/API_dokumentacio.md` fájlban található. Minden végpont a `/api/auth/register`, `/api/auth/login` és `/api/auth/logout` kivételével bejelentkezést igényel.

| Végpont | Metódus | Kérés | Válasz |
|---|---|---|---|
| `/api/auth/register` | POST | username, email, password | 200 `{ message }` |
| `/api/auth/login` | POST | username (vagy e-mail), password | 200 `{ message, user }` + cookie |
| `/api/auth/logout` | POST | – | 200 `{ message }` |
| `/api/auth/me` | GET | – | `{ id, username, email }` |
| `/api/tasks` | GET | – | Feladatok listája (id, title, description, status, priority, dueDate, userId) |
| `/api/tasks/{id}` | GET | – | Egy feladat |
| `/api/tasks` | POST | title, description, status, priority, dueDate | 201, a létrehozott feladat |
| `/api/tasks/{id}` | PUT | title, description, status, priority, dueDate | 204 No Content |
| `/api/tasks/{id}` | DELETE | – | 204 No Content |
| `/api/timetable` | GET | – | Órák nap és kezdés szerint |
| `/api/timetable/day/{1-7}` | GET | – | Az adott nap órái |
| `/api/timetable/{id}` | GET | – | Egy óra |
| `/api/timetable` | POST | subjectName, dayOfWeek, startTime, endTime, room, teacher, color | 201, a létrehozott óra |
| `/api/timetable/{id}` | PUT / DELETE | PUT: az óra mezői | 204 No Content |
| `/api/ai/generate-quiz` | POST | topic, questionCount | `{ questions: [{ question, options[], correctAnswerIndex, explanation }] }` |
| `/api/ai/generate-quiz-from-file` | POST | Multipart: file, questionCount | Mint fent |
| `/api/ai/generate-study-plan` | POST | focusNote, maxDays, includeCompletedTasks | `{ summary, plan[], tips[] }` |
| `/api/documents` | GET | Opcionális: `subject`, `search` | Saját dokumentumok, a legújabb elöl (id, title, subjectName, noteContent, fileName, contentType, fileSize, createdAt, userId) |
| `/api/documents/{id}` | GET | – | Egy dokumentum |
| `/api/documents/{id}/download` | GET | – | A csatolt fájl az eredeti nevén |
| `/api/documents` | POST | title, subjectName, noteContent (JSON, fájl nélkül) | 201, a létrehozott dokumentum |
| `/api/documents/upload` | POST | Multipart: title, subjectName, noteContent, file | 201, a létrehozott dokumentum |
| `/api/documents/{id}` | PUT | id, title, subjectName, noteContent | 204 No Content |
| `/api/documents/{id}` | DELETE | – | 204 No Content (a tárolt fájl is törlődik) |

## 6.4 Hibaválaszok

| Eset | HTTP státusz | A felhasználónak megjelenő üzenet |
|---|---|---|
| Érvénytelen regisztrációs vagy feladatadat | 400 | A mezőhöz tartozó magyar üzenet (pl. „Érvénytelen e-mail-cím.”, „A feladat címe kötelező.”, „A határidő 2000 és 2100 közötti dátum lehet.”) |
| Hibás formátumú kérés (pl. sérült JSON) | 400 | Érvénytelen formátumú adat. |
| Foglalt felhasználónév / e-mail | 409 | Ez a felhasználónév már foglalt. / Ezzel az e-mail-címmel már regisztráltak. |
| Hibás belépési adatok | 401 | Hibás felhasználónév vagy jelszó. |
| Lejárt vagy hiányzó munkamenet | 401 | Átirányítás: „A munkamenet lejárt, jelentkezz be újra.” |
| Nem létező vagy más felhasználóhoz tartozó feladat / óra | 404 | A feladat nem található. / Az órarendi elem nem található. |
| Órarend: rossz időrend | 400 | A befejezési időpontnak a kezdés után kell lennie. |
| Órarend: ütközés | 409 | Ütközés: ebben az idősávban már van órád (…). |
| Órarendi nap tartományon kívül | 400 | A nap értéke 1 (Hétfő) és 7 (Vasárnap) között lehet. |
| Hiányzó kvíztéma | 400 | A téma megadása kötelező! |
| Kérdésszám tartományon kívül | 400 | A kérdések száma 1 és 10 között lehet. |
| Hiányzó / üres / túl nagy fájl | 400 | Nem töltöttél fel fájlt, vagy a fájl üres. / A fájl legfeljebb 10 MB lehet. |
| Nem támogatott fájlformátum | 400 | Nem támogatott fájlformátum: {kiterjesztés}. Támogatott: .pdf, .pptx, .docx, .txt, .md |
| Nem nyerhető ki szöveg a fájlból | 400 | Nem sikerült olvasható szöveget kinyerni a fájlból (pl. szkennelt, kép alapú PDF). |
| Dokumentum: hiányzó cím | 400 | A cím megadása kötelező. |
| Dokumentum: se jegyzet, se fájl | 400 | Adj meg jegyzetszöveget vagy tölts fel egy fájlt. |
| Dokumentum: nem támogatott vagy túl nagy fájl | 400 | Nem támogatott fájltípus (…). Engedélyezett: .pdf, .txt, .md, .docx, .png, .jpg, .jpeg / A fájl mérete nem haladhatja meg a 20 MB-ot. |
| Nem létező vagy más felhasználóhoz tartozó dokumentum | 404 | A dokumentum nem található. |
| Dokumentum letöltése csatolt fájl nélkül / hiányzó tárolt fájl | 400 / 404 | Ehhez a jegyzethez nincs csatolt fájl. / A csatolt fájl nem található a tárhelyen. |
| Tanulási terv nyitott feladat nélkül | 400 | Nincs olyan feladatod, amiből tanulási tervet lehetne készíteni… |
| Túl sok AI-kérés | 429 | Túl sok AI-kérés rövid idő alatt. Várj egy percet, majd próbáld újra! |
| AI-szolgáltatás hibája | 502 | Az AI szolgáltatás hibát jelzett. Próbáld újra később! |
| Hiányzó / érvénytelen API-kulcs | 503 | Az AI szolgáltatás nincs beállítva… / Érvénytelen Groq API-kulcs… |
| AI-időtúllépés | 504 | Az AI szolgáltatás nem válaszolt időben. Próbáld újra! |
| Váratlan szerverhiba | 500 | Váratlan hiba történt (…). Próbáld újra! |
| A szerver nem érhető el | – | Nem sikerült elérni a szervert. Fut az alkalmazás? |
| Ismeretlen oldal / API-cím | 404 | „Az oldal nem található” oldal, vissza a főoldalra / „A kért végpont nem található.” |

# 7. Követelmények és tesztek megfeleltetése

A funkciók ellenőrzését automatizált tesztek végzik (részletek: `docs/Tesztelesi_dokumentacio.md`).

| Funkció | Backend teszt (`Tesztelés/Backend teszt`) | Frontend teszt (`Tesztelés/Frontend teszt`) |
|---|---|---|
| F-01 Regisztráció | AuthTests (regisztráció, validáció, ütközések, betűméret) | auth.spec.js (jelszó-megjelenítő is); utils.test.js (validateRegistration) |
| F-02 Bejelentkezés | AuthTests (névvel, e-maillel, betűméret, hibás jelszó, cookie) | auth.spec.js |
| F-03 Kijelentkezés, oldalvédelem | AuthTests (me, logout); minden controller 401-tesztje | auth.spec.js (védett oldalak, kijelentkezés) |
| F-04 Listázás, szűrés | TasksTests (rendezés, elkülönítés) | tasks.spec.js (keresés, szűrés); utils.test.js (filterTasks) |
| F-05 Felvétel | TasksTests (CRUD, alapértékek, validáció, határidő, hibás JSON) | tasks.spec.js (felvétel, „Magas” = High) |
| F-06 Módosítás, kész jelölés | TasksTests (CRUD, 404) | tasks.spec.js (szerkesztés, pipa) |
| F-07 Törlés | TasksTests (CRUD, elkülönítés) | tasks.spec.js (törlés, megszakítás) |
| F-08 Órarend | TimeTableTests (CRUD, validáció, ütközés, elkülönítés) | timetable.spec.js; utils.test.js (overlaps) |
| F-09 Kvíz témából | AiControllerTests; AiResponseParserTests | quiz.spec.js; utils.test.js (scoreQuiz) |
| F-10 Kvíz fájlból | AiControllerTests; DocumentTextExtractorTests (TXT, MD, DOCX, PDF, PPTX) | quiz.spec.js (feltöltés, típusellenőrzés) |
| F-11 Hibaüzenetek | AiControllerTests (500 belső részletek nélkül); TasksTests (magyar validációs üzenet); FallbackTests (404) | navigation.spec.js (404-es oldal); quiz.spec.js, studyplan.spec.js (hibaüzenet); tasks.spec.js (XSS); utils.test.js (extractErrorMessage) |
| F-12 Irányítópult | – | navigation.spec.js (statisztikák); utils.test.js (taskStats, upcomingTasks) |
| F-13 Tanulási terv | AiControllerTests (saját felhasználó, időtáv, fókusz hossza) | studyplan.spec.js; utils.test.js (groupPlanByDay) |
| F-14 Téma, mobilnézet | – | navigation.spec.js (sötét téma); mobil.spec.js |
| F-15 Dokumentumtár | DocumentsTests (401-tesztek, feltöltés jegyzettel és fájllal, letöltés, módosítás, törlés a tárolt fájllal együtt, validáció, nem támogatott fájltípus, szűrés és keresés, elkülönítés) | documents.spec.js (menüpont, felvétel, fájlfeltöltés és letöltés, validáció, szerkesztés, keresés és tantárgyszűrő, törlés, elkülönítés, XSS) |
| F-16 Időzítő | – (csak böngészőben fut, nincs backend része) | timer.spec.js (visszaszámlálás, szüneteltetés, visszaállítás, rövid és hosszú szünet váltása, beállítások mentése és ellenőrzése) |
