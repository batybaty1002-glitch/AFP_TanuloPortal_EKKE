# API dokumentáció – TanulóPortál

- Alapcím fejlesztői módban: `http://localhost:5024`
- Interaktív dokumentáció (fejlesztői módban): `http://localhost:5024/swagger`
- Formátum: JSON (kivétel: fájlfeltöltés, ami `multipart/form-data`)
- **Hitelesítés:** cookie (`TanuloPortal.Auth`). A `POST /api/auth/login` állítja be, a böngésző automatikusan küldi. A 🔒 jelű végpontokhoz bejelentkezés kell, enélkül a válasz **401**.

## Hibaválaszok

Minden hibaválasz egységes formátumú:

```json
{ "message": "Emberi nyelvű, magyar hibaüzenet." }
```

Validációs hibánál (400) a *ValidationProblemDetails* formátum jön, az `errors` objektumban mezőnként a magyar üzenetekkel:

```json
{ "title": "Érvénytelen adatok.", "status": 400,
  "errors": { "Email": ["Érvénytelen e-mail-cím."] } }
```

Hibás formátumú törzsnél (pl. sérült JSON) az üzenet „Érvénytelen formátumú adat.”, hiányzó törzsnél „Hiányzik a kérés törzse.” (az `errors.request` alatt).

| Kód | Jelentés |
|---|---|
| 200 / 201 / 204 | Siker (201: létrehozva, a `Location` fejléc az új erőforrásra mutat; 204: nincs törzs) |
| 400 | Érvénytelen bemenet |
| 401 | Nincs bejelentkezve / hibás belépési adatok |
| 404 | Nem található (vagy más felhasználóé). Ismeretlen API-cím: `{ "message": "A kért végpont nem található." }` |
| 409 | Ütközés (foglalt név vagy e-mail, órarendi ütközés) |
| 429 | Túl sok AI-kérés |
| 500 | Váratlan szerverhiba |
| 502 / 503 / 504 | AI-szolgáltatás hiba / nincs beállítva / időtúllépés |

---

## Hitelesítés – `/api/auth`

### `POST /api/auth/register`
```json
{ "username": "kiss_peter", "email": "peter@example.com", "password": "Titok123" }
```
| Mező | Szabály |
|---|---|
| `username` | kötelező, 3–30 karakter, betű, szám, `.`, `-`, `_`; egyedi, kis- és nagybetűtől függetlenül |
| `email` | kötelező, `név@domain.tld` formátum, max. 100 karakter (kisbetűsítve tárolódik) |
| `password` | kötelező, 6–100 karakter |

Válasz: **200** `{ "message": "Sikeres regisztráció! …" }` · **400** validációs hiba · **409** foglalt név vagy e-mail

### `POST /api/auth/login`
```json
{ "username": "kiss_peter", "password": "Titok123" }
```
A `username` mezőbe e-mail-cím is írható; a felhasználónév kis- és nagybetűtől függetlenül egyezik. Válasz: **200** + `Set-Cookie`
```json
{ "message": "Sikeres bejelentkezés!", "user": { "id": 1, "username": "kiss_peter", "email": "peter@example.com" } }
```
**401** `Hibás felhasználónév vagy jelszó.`

### `POST /api/auth/logout`
Törli a munkamenet-cookie-t. Válasz: **200**

### 🔒 `GET /api/auth/me`
A bejelentkezett felhasználó adatai: **200** `{ "id": 1, "username": "...", "email": "..." }` · **401**

---

## 🔒 Feladatok – `/api/tasks`

A **TaskItem** objektum:
```json
{
  "id": 12,
  "title": "Adatbázis ZH",
  "description": "SQL JOIN-ok átismétlése",
  "status": "planned",
  "priority": "High",
  "dueDate": "2026-12-10T00:00:00",
  "userId": 1
}
```

| Végpont | Leírás | Válasz |
|---|---|---|
| `GET /api/tasks` | Saját feladatok (előbb a nyitottak, határidő szerint, a határidő nélküliek a végén, a kész feladatok legutoljára) | 200 `TaskItem[]` |
| `GET /api/tasks/{id}` | Egy feladat | 200 / 404 |
| `POST /api/tasks` | Új feladat | 201 `TaskItem` / 400 |
| `PUT /api/tasks/{id}` | Módosítás (teljes objektum) | 204 / 400 / 404 |
| `DELETE /api/tasks/{id}` | Törlés | 204 / 404 |

Bemenet (`POST` / `PUT`):
```json
{ "title": "Adatbázis ZH", "description": "…", "status": "planned", "priority": "High", "dueDate": "2026-12-10" }
```
| Mező | Szabály | Alapérték |
|---|---|---|
| `title` | kötelező, max. 200 karakter | – |
| `description` | max. 2000 karakter | `""` |
| `status` | `planned` \| `in-progress` \| `completed` (hiányzó vagy `null` → alapérték) | `planned` |
| `priority` | `Low` \| `Normal` \| `High` (hiányzó vagy `null` → alapérték) | `Normal` |
| `dueDate` | dátum (`yyyy-MM-dd`) 2000 és 2100 között, vagy `null` | `null` |

---

## 🔒 Órarend – `/api/timetable`

A **TimeTableItem** objektum:
```json
{ "id": 3, "subjectName": "Adatbázisok", "dayOfWeek": 1, "startTime": "10:00", "endTime": "11:40",
  "room": "A-101", "teacher": "Dr. Kovács", "color": "#6366F1", "userId": 1 }
```

| Végpont | Leírás | Válasz |
|---|---|---|
| `GET /api/timetable` | Saját órák nap, majd kezdés szerint | 200 |
| `GET /api/timetable/day/{1-7}` | Egy nap órái (1 = hétfő … 7 = vasárnap) | 200 / 400 |
| `GET /api/timetable/{id}` | Egy óra | 200 / 404 |
| `POST /api/timetable` | Új óra | 201 / 400 / 409 |
| `PUT /api/timetable/{id}` | Módosítás | 204 / 400 / 404 / 409 |
| `DELETE /api/timetable/{id}` | Törlés | 204 / 404 |

| Mező | Szabály |
|---|---|
| `subjectName` | kötelező, max. 100 karakter |
| `dayOfWeek` | 1–7 |
| `startTime`, `endTime` | kötelező, `ÓÓ:PP` (00:00–23:59), a befejezés legyen a kezdés után |
| `room` | max. 50 karakter |
| `teacher` | max. 100 karakter |
| `color` | `#RRGGBB`, alapértelmezés: `#6366F1` |

Ha az új óra ugyanazon a napon átfed egy meglévővel, a válasz **409**, például: `Ütközés: ebben az idősávban már van órád (Matek, 08:00–09:40).` Az egymást közvetlenül követő órák (09:40-kor vége, 09:40-kor kezdés) nem ütköznek.

---

## 🔒 AI – `/api/ai`

### `POST /api/ai/generate-quiz`
```json
{ "topic": "SQL JOIN műveletek", "questionCount": 5 }
```
`topic`: kötelező, max. 200 karakter · `questionCount`: 1–10

Válasz **200**:
```json
{
  "questions": [
    { "question": "…?", "options": ["…", "…", "…", "…"], "correctAnswerIndex": 2, "explanation": "…" }
  ]
}
```

### `POST /api/ai/generate-quiz-from-file` (`multipart/form-data`)
| Mező | Leírás |
|---|---|
| `file` | `.pdf`, `.pptx`, `.docx`, `.txt` vagy `.md`, max. 10 MB |
| `questionCount` | 1–10 (alapértelmezés: 5) |

A szövegből legfeljebb az első 15 000 karakter kerül az AI-hoz. Hibák: üres vagy hiányzó fájl, nem támogatott formátum, olvasható szöveg nélküli (pl. szkennelt) PDF → **400**.

### `POST /api/ai/generate-study-plan`
```json
{ "focusNote": "Jövő héten ZH", "maxDays": 7, "includeCompletedTasks": false }
```
`focusNote`: opcionális, max. 500 karakter · `maxDays`: 1–30. A terv a bejelentkezett felhasználó feladataiból és órarendjéből készül. Ha nincs nyitott feladat → **400**.

Válasz **200**:
```json
{
  "summary": "…",
  "plan": [
    { "order": 1, "taskId": 12, "taskTitle": "Adatbázis ZH", "priority": "High",
      "recommendedDay": "Hétfő", "recommendedTimeSlot": "16:00 - 17:00", "estimatedMinutes": 60, "reason": "…" }
  ],
  "tips": ["…"]
}
```
