/*
 * Egyszerű, függőség nélküli mock backend a TanulóPortál frontendjéhez.
 * A valódi ASP.NET Core API viselkedését utánozza (memóriában tárolt adatokkal),
 * így a frontend .NET nélkül is kipróbálható és tesztelhető.
 *
 * FIGYELEM: a validációs szabályok a backend (Models/*.cs, Controllers/*.cs) másolatai.
 * Ha a backend szabályai változnak, ezt a fájlt is frissíteni kell. A valódi backenddel
 * futó E2E teszt (npm run test:e2e) az esetleges eltérést kiszűri.
 *
 * Indítás:  node mock-server.js   (alapértelmezett port: 5198, PORT környezeti változóval módosítható)
 */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 5198);
const WWWROOT = path.resolve(__dirname, "..", "..", "wwwroot");
const COOKIE = "TanuloPortal.Auth";

const MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".ico": "image/x-icon",
    ".json": "application/json"
};

const db = { users: [], tasks: [], lessons: [], documents: [], nextId: 1 };
const sessions = new Map(); // sessionId -> userId

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function send(res, status, data, headers = {}) {
    const body = data === undefined ? "" : JSON.stringify(data);
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...headers });
    res.end(body);
}

function validation(res, errors) {
    send(res, 400, { title: "Érvénytelen adatok.", status: 400, errors });
}

function readBody(req) {
    return new Promise(resolve => {
        const chunks = [];
        req.on("data", c => chunks.push(c));
        req.on("end", () => resolve(Buffer.concat(chunks)));
    });
}

async function readJson(req) {
    const buf = await readBody(req);
    if (!buf.length) return null;
    try { return JSON.parse(buf.toString("utf8")); } catch { return undefined; }
}

const INVALID_JSON = { request: ["Érvénytelen formátumú adat."] };

/** Egyszerű multipart/form-data feldolgozó: { mezőnév: { value, filename?, contentType?, data? } } */
function parseMultipart(req, buf) {
    const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(req.headers["content-type"] || "");
    if (!match) return {};
    const boundary = Buffer.from("--" + (match[1] || match[2]));
    const fields = {};
    let start = buf.indexOf(boundary);
    while (start !== -1) {
        const next = buf.indexOf(boundary, start + boundary.length);
        if (next === -1) break;
        const part = buf.subarray(start + boundary.length + 2, next - 2); // \r\n levágása
        const headerEnd = part.indexOf("\r\n\r\n");
        if (headerEnd !== -1) {
            const headers = part.subarray(0, headerEnd).toString("utf8");
            const data = part.subarray(headerEnd + 4);
            const name = (/name="([^"]*)"/.exec(headers) || [])[1];
            const filename = (/filename="([^"]*)"/.exec(headers) || [])[1];
            const contentType = (/content-type:\s*([^\r\n]+)/i.exec(headers) || [])[1];
            if (name) fields[name] = filename !== undefined ? { filename, contentType, data } : { value: data.toString("utf8") };
        }
        start = next;
    }
    return fields;
}

// A DocumentStorageService szabályainak másolata
const DOC_EXTENSIONS = [".pdf", ".txt", ".md", ".docx", ".png", ".jpg", ".jpeg"];
const DOC_MAX_BYTES = 20 * 1024 * 1024;

function publicDocument(doc) {
    const { fileData, ...rest } = doc;
    return rest;
}

function currentUser(req) {
    const cookie = req.headers.cookie || "";
    const match = cookie.split(";").map(c => c.trim()).find(c => c.startsWith(COOKIE + "="));
    if (!match) return null;
    const userId = sessions.get(match.slice(COOKIE.length + 1));
    return db.users.find(u => u.id === userId) || null;
}

function hash(password) {
    return crypto.createHash("sha256").update(password).digest("hex");
}

function validateTask(input) {
    const errors = {};
    if (!input || typeof input.title !== "string" || !input.title.trim()) errors.Title = ["A feladat címe kötelező."];
    else if (input.title.length > 200) errors.Title = ["A cím legfeljebb 200 karakter lehet."];
    if (input && input.status != null && !["planned", "in-progress", "completed"].includes(input.status)) errors.Status = ["Érvénytelen állapot (planned, in-progress vagy completed)."];
    if (input && input.priority != null && !["Low", "Normal", "High"].includes(input.priority)) errors.Priority = ["Érvénytelen prioritás (Low, Normal vagy High)."];
    if (input && input.dueDate) {
        const year = Number(String(input.dueDate).slice(0, 4));
        if (!(year >= 2000 && year <= 2100)) errors.DueDate = ["A határidő 2000 és 2100 közötti dátum lehet."];
    }
    return errors;
}

function toTask(input, existing) {
    return {
        ...existing,
        title: input.title.trim(),
        description: (input.description || "").trim(),
        status: input.status || "planned",
        priority: input.priority || "Normal",
        dueDate: input.dueDate ? `${String(input.dueDate).slice(0, 10)}T00:00:00` : null
    };
}

function validateLesson(input) {
    const errors = {};
    if (!input || !String(input.subjectName || "").trim()) errors.SubjectName = ["A tantárgy neve kötelező."];
    const day = Number(input && input.dayOfWeek);
    if (!Number.isInteger(day) || day < 1 || day > 7) errors.DayOfWeek = ["A nap értéke 1 (Hétfő) és 7 (Vasárnap) között lehet."];
    if (!TIME_RE.test(input && input.startTime)) errors.StartTime = ["A kezdési időpont formátuma ÓÓ:PP legyen (pl. 08:00)."];
    if (!TIME_RE.test(input && input.endTime)) errors.EndTime = ["A befejezési időpont formátuma ÓÓ:PP legyen (pl. 09:40)."];
    return errors;
}

function sortTasks(list) {
    return list.slice().sort((a, b) => {
        const ca = a.status === "completed", cb = b.status === "completed";
        if (ca !== cb) return ca ? 1 : -1;
        const da = a.dueDate || "9999", dbb = b.dueDate || "9999";
        if (da !== dbb) return da < dbb ? -1 : 1;
        return b.id - a.id;
    });
}

async function handleApi(req, res, url) {
    const method = req.method;
    const p = url.pathname.replace(/\/+$/, "").toLowerCase();

    // ---------- Auth ----------
    if (p === "/api/auth/register" && method === "POST") {
        const parsed = await readJson(req);
        if (parsed === undefined) return validation(res, INVALID_JSON);
        const body = parsed || {};
        const errors = {};
        const username = String(body.username || "").trim();
        const email = String(body.email || "").trim().toLowerCase();
        if (username.length < 3 || username.length > 30) errors.Username = ["A felhasználónév 3–30 karakter hosszú lehet."];
        else if (!/^[A-Za-z0-9_.\-]+$/.test(username)) errors.Username = ["A felhasználónév csak betűt, számot, pontot, kötőjelet és aláhúzást tartalmazhat."];
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.Email = ["Érvénytelen e-mail-cím."];
        if (String(body.password || "").length < 6) errors.Password = ["A jelszónak legalább 6 karakter hosszúnak kell lennie."];
        if (Object.keys(errors).length) return validation(res, errors);
        if (db.users.some(u => u.username.toLowerCase() === username.toLowerCase())) return send(res, 409, { message: "Ez a felhasználónév már foglalt." });
        if (db.users.some(u => u.email === email)) return send(res, 409, { message: "Ezzel az e-mail-címmel már regisztráltak." });
        db.users.push({ id: db.nextId++, username, email, passwordHash: hash(body.password) });
        return send(res, 200, { message: "Sikeres regisztráció! Most már bejelentkezhetsz." });
    }

    if (p === "/api/auth/login" && method === "POST") {
        const body = await readJson(req) || {};
        const login = String(body.username || "").trim();
        const user = db.users.find(u => u.username.toLowerCase() === login.toLowerCase() || u.email === login.toLowerCase());
        if (!user || user.passwordHash !== hash(String(body.password || ""))) {
            return send(res, 401, { message: "Hibás felhasználónév vagy jelszó." });
        }
        const sid = crypto.randomUUID();
        sessions.set(sid, user.id);
        return send(res, 200, { message: "Sikeres bejelentkezés!", user: { id: user.id, username: user.username, email: user.email } },
            { "Set-Cookie": `${COOKIE}=${sid}; Path=/; HttpOnly; SameSite=Strict` });
    }

    if (p === "/api/auth/logout" && method === "POST") {
        return send(res, 200, { message: "Sikeres kijelentkezés." }, { "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0` });
    }

    const user = currentUser(req);
    if (!user) return send(res, 401, undefined);

    if (p === "/api/auth/me" && method === "GET") {
        return send(res, 200, { id: user.id, username: user.username, email: user.email });
    }

    // ---------- Tasks ----------
    let m;
    if (p === "/api/tasks" && method === "GET") {
        return send(res, 200, sortTasks(db.tasks.filter(t => t.userId === user.id)));
    }
    if (p === "/api/tasks" && method === "POST") {
        const body = await readJson(req);
        if (body === undefined) return validation(res, INVALID_JSON);
        const errors = validateTask(body);
        if (Object.keys(errors).length) return validation(res, errors);
        const task = toTask(body, { id: db.nextId++, userId: user.id });
        db.tasks.push(task);
        return send(res, 201, task);
    }
    if ((m = p.match(/^\/api\/tasks\/(\d+)$/))) {
        const task = db.tasks.find(t => t.id === Number(m[1]) && t.userId === user.id);
        if (!task) return send(res, 404, { message: "A feladat nem található." });
        if (method === "GET") return send(res, 200, task);
        if (method === "PUT") {
            const body = await readJson(req);
            if (body === undefined) return validation(res, INVALID_JSON);
            const errors = validateTask(body);
            if (Object.keys(errors).length) return validation(res, errors);
            Object.assign(task, toTask(body, task));
            res.writeHead(204); return res.end();
        }
        if (method === "DELETE") {
            db.tasks = db.tasks.filter(t => t !== task);
            res.writeHead(204); return res.end();
        }
    }

    // ---------- Timetable ----------
    if (p === "/api/timetable" && method === "GET") {
        return send(res, 200, db.lessons.filter(l => l.userId === user.id)
            .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)));
    }
    if ((m = p.match(/^\/api\/timetable\/day\/(\d+)$/)) && method === "GET") {
        const day = Number(m[1]);
        if (day < 1 || day > 7) return send(res, 400, { message: "A nap értéke 1 (Hétfő) és 7 (Vasárnap) között lehet." });
        return send(res, 200, db.lessons.filter(l => l.userId === user.id && l.dayOfWeek === day));
    }
    const lessonCreate = p === "/api/timetable" && method === "POST";
    const lessonMatch = p.match(/^\/api\/timetable\/(\d+)$/);
    if (lessonCreate || lessonMatch) {
        let lesson = null;
        if (lessonMatch) {
            lesson = db.lessons.find(l => l.id === Number(lessonMatch[1]) && l.userId === user.id);
            if (!lesson) return send(res, 404, { message: "Az órarendi elem nem található." });
            if (method === "GET") return send(res, 200, lesson);
            if (method === "DELETE") {
                db.lessons = db.lessons.filter(l => l !== lesson);
                res.writeHead(204); return res.end();
            }
        }
        if (lessonCreate || method === "PUT") {
            const body = await readJson(req) || {};
            const errors = validateLesson(body);
            if (Object.keys(errors).length) return validation(res, errors);
            if (body.startTime >= body.endTime) return send(res, 400, { message: "A befejezési időpontnak a kezdés után kell lennie." });
            const clash = db.lessons.find(l => l.userId === user.id && l.dayOfWeek === Number(body.dayOfWeek)
                && (!lesson || l.id !== lesson.id) && l.startTime < body.endTime && body.startTime < l.endTime);
            if (clash) return send(res, 409, { message: `Ütközés: ebben az idősávban már van órád (${clash.subjectName}, ${clash.startTime}–${clash.endTime}).` });
            const data = {
                subjectName: body.subjectName.trim(), dayOfWeek: Number(body.dayOfWeek),
                startTime: body.startTime, endTime: body.endTime,
                room: body.room || null, teacher: body.teacher || null, color: body.color || "#6366F1"
            };
            if (lesson) {
                Object.assign(lesson, data);
                res.writeHead(204); return res.end();
            }
            const created = { id: db.nextId++, userId: user.id, ...data };
            db.lessons.push(created);
            return send(res, 201, created);
        }
    }

    // ---------- Dokumentumtár ----------
    if (p === "/api/documents" && method === "GET") {
        const subject = (url.searchParams.get("subject") || "").trim().toLowerCase();
        const search = (url.searchParams.get("search") || "").trim().toLowerCase();
        const list = db.documents
            .filter(d => d.userId === user.id)
            .filter(d => !subject || (d.subjectName || "").toLowerCase().includes(subject))
            .filter(d => !search || [d.title, d.noteContent, d.fileName, d.subjectName].some(v => (v || "").toLowerCase().includes(search)))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
        return send(res, 200, list.map(publicDocument));
    }
    if (p === "/api/documents/upload" && method === "POST") {
        const fields = parseMultipart(req, await readBody(req));
        const title = String(fields.title?.value || "").trim();
        if (!title) return send(res, 400, { message: "A cím megadása kötelező." });
        const file = fields.file && fields.file.filename ? fields.file : null;
        const note = fields.noteContent?.value;
        if (!file && !String(note || "").trim()) return send(res, 400, { message: "Adj meg jegyzetszöveget vagy tölts fel egy fájlt." });
        const doc = {
            id: db.nextId++, userId: user.id, title,
            subjectName: String(fields.subjectName?.value || "").trim() || null,
            noteContent: note ?? null,
            fileName: null, storedFileName: null, contentType: null, fileSize: 0,
            createdAt: new Date().toISOString()
        };
        if (file) {
            if (!file.data.length) return send(res, 400, { message: "A feltöltött fájl üres vagy hiányzik." });
            if (file.data.length > DOC_MAX_BYTES) return send(res, 400, { message: "A fájl mérete nem haladhatja meg a 20 MB-ot." });
            const dot = file.filename.lastIndexOf(".");
            const ext = dot === -1 ? "" : file.filename.slice(dot).toLowerCase();
            if (!DOC_EXTENSIONS.includes(ext)) return send(res, 400, { message: `Nem támogatott fájltípus (${ext}). Engedélyezett: ${DOC_EXTENSIONS.join(", ")}` });
            Object.assign(doc, {
                fileName: file.filename, storedFileName: crypto.randomUUID().replace(/-/g, "") + ext,
                contentType: file.contentType || "application/octet-stream", fileSize: file.data.length, fileData: file.data
            });
        }
        db.documents.push(doc);
        return send(res, 201, publicDocument(doc));
    }
    if (p === "/api/documents" && method === "POST") {
        const body = await readJson(req);
        if (body === undefined) return validation(res, INVALID_JSON);
        const title = String(body?.title || "").trim();
        if (!title) return send(res, 400, { message: "A cím megadása kötelező." });
        const doc = {
            id: db.nextId++, userId: user.id, title,
            subjectName: String(body.subjectName || "").trim() || null, noteContent: body.noteContent ?? null,
            fileName: null, storedFileName: null, contentType: null, fileSize: 0, createdAt: new Date().toISOString()
        };
        db.documents.push(doc);
        return send(res, 201, publicDocument(doc));
    }
    if ((m = p.match(/^\/api\/documents\/(\d+)(\/download)?$/))) {
        const doc = db.documents.find(d => d.id === Number(m[1]) && d.userId === user.id);
        if (!doc) return send(res, 404, { message: "A dokumentum nem található." });
        if (m[2] && method === "GET") {
            if (!doc.storedFileName) return send(res, 400, { message: "Ehhez a jegyzethez nincs csatolt fájl." });
            res.writeHead(200, {
                "Content-Type": doc.contentType,
                "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(doc.fileName)}`
            });
            return res.end(doc.fileData);
        }
        if (!m[2] && method === "GET") return send(res, 200, publicDocument(doc));
        if (!m[2] && method === "PUT") {
            const body = await readJson(req);
            if (body === undefined) return validation(res, INVALID_JSON);
            if (Number(body?.id) !== doc.id) return send(res, 400, undefined);
            const title = String(body.title || "").trim();
            if (!title) return send(res, 400, { message: "A cím megadása kötelező." });
            doc.title = title;
            doc.subjectName = String(body.subjectName || "").trim() || null;
            doc.noteContent = body.noteContent ?? null;
            res.writeHead(204); return res.end();
        }
        if (!m[2] && method === "DELETE") {
            db.documents = db.documents.filter(d => d !== doc);
            res.writeHead(204); return res.end();
        }
    }

    // ---------- AI (mintaválaszok, valódi AI nélkül) ----------
    if (p === "/api/ai/generate-quiz" && method === "POST") {
        const body = await readJson(req) || {};
        if (!String(body.topic || "").trim()) return send(res, 400, { message: "A téma megadása kötelező!" });
        const count = Number(body.questionCount);
        if (!(count >= 1 && count <= 10)) return send(res, 400, { message: "A kérdések száma 1 és 10 között lehet." });
        return send(res, 200, sampleQuiz(body.topic, count));
    }
    if (p === "/api/ai/generate-quiz-from-file" && method === "POST") {
        const raw = (await readBody(req)).toString("latin1");
        const name = (raw.match(/filename="([^"]*)"/) || [])[1] || "";
        if (!name) return send(res, 400, { message: "Nem töltöttél fel fájlt, vagy a fájl üres." });
        const ext = name.slice(name.lastIndexOf(".")).toLowerCase();
        if (![".pdf", ".pptx", ".docx", ".txt", ".md"].includes(ext)) {
            return send(res, 400, { message: `Nem támogatott fájlformátum: ${ext}. Támogatott: .pdf, .pptx, .docx, .txt, .md` });
        }
        const count = Number((raw.match(/name="questionCount"\r\n\r\n(\d+)/) || [])[1] || 5);
        return send(res, 200, sampleQuiz(name, count));
    }
    if (p === "/api/ai/generate-study-plan" && method === "POST") {
        const body = await readJson(req) || {};
        if (body.focusNote && String(body.focusNote).length > 500) return validation(res, { FocusNote: ["A fókusz legfeljebb 500 karakter lehet."] });
        const maxDays = body.maxDays === undefined ? 7 : Number(body.maxDays);
        if (!(maxDays >= 1 && maxDays <= 30)) return send(res, 400, { message: "A napok száma 1 és 30 között lehet." });
        const open = db.tasks.filter(t => t.userId === user.id && t.status !== "completed");
        if (open.length === 0) return send(res, 400, { message: "Nincs olyan feladatod, amiből tanulási tervet lehetne készíteni. Előbb vegyél fel legalább egy feladatot!" });
        const days = ["Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek"];
        return send(res, 200, {
            summary: "Mintaterv (mock szerver): a magas prioritású feladatok kerülnek előre.",
            plan: open.map((t, i) => ({
                order: i + 1, taskId: t.id, taskTitle: t.title, priority: t.priority,
                recommendedDay: days[i % days.length], recommendedTimeSlot: "16:00 - 17:00",
                estimatedMinutes: 60, reason: "Mintaindoklás."
            })),
            tips: ["Tarts 5 perc szünetet minden 25 perc után.", "Az ismétlés a tudás anyja."]
        });
    }

    return send(res, 404, { message: "A kért végpont nem található." });
}

function sampleQuiz(topic, count) {
    return {
        questions: Array.from({ length: count }, (_, i) => ({
            question: `${i + 1}. mintakérdés a(z) „${topic}” témában?`,
            options: ["A válasz", "B válasz", "C válasz", "D válasz"],
            correctAnswerIndex: i % 4,
            explanation: "Mintamagyarázat."
        }))
    };
}

function serveStatic(req, res, url) {
    let rel = decodeURIComponent(url.pathname);
    if (rel === "/") rel = "/index.html";
    const file = path.normalize(path.join(WWWROOT, rel));
    if (!file.startsWith(WWWROOT)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
        if (err) {
            // A valódi backendhez hasonlóan ismeretlen oldalra a 404.html jön, 404-es státusszal.
            return fs.readFile(path.join(WWWROOT, "404.html"), (err404, page) => {
                res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
                res.end(err404 ? "Not found" : page);
            });
        }
        res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
        res.end(data);
    });
}

const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    if (url.pathname.toLowerCase().startsWith("/api/")) {
        handleApi(req, res, url).catch(err => {
            console.error(err);
            send(res, 500, { message: "Mock szerver hiba." });
        });
    } else {
        serveStatic(req, res, url);
    }
});

server.listen(PORT, () => console.log(`TanulóPortál mock szerver: http://localhost:${PORT}`));
