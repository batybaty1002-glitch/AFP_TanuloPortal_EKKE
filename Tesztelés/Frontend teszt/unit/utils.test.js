/*
 * A wwwroot/js/utils.js tiszta függvényeinek egységtesztjei.
 * Futtatás: npm run test:unit   (Node.js 18+ beépített tesztfuttatójával, külső csomag nélkül)
 */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const TP = require("../../../wwwroot/js/utils.js");

const today = new Date(2026, 10, 27, 12, 0); // 2026. november 27., péntek

test("escapeHtml – a HTML speciális karaktereit kódolja (XSS védelem)", () => {
    assert.equal(TP.escapeHtml('<script>alert("x")</script>'), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
    assert.equal(TP.escapeHtml("Tom & Jerry's"), "Tom &amp; Jerry&#39;s");
    assert.equal(TP.escapeHtml(null), "");
    assert.equal(TP.escapeHtml(42), "42");
});

test("toDateInputValue – ISO dátumból yyyy-mm-dd", () => {
    assert.equal(TP.toDateInputValue("2026-12-10T00:00:00"), "2026-12-10");
    assert.equal(TP.toDateInputValue("2026-12-10"), "2026-12-10");
    assert.equal(TP.toDateInputValue(null), "");
    assert.equal(TP.toDateInputValue("hibás"), "");
});

test("daysUntil és dueLabel – határidő számítása", () => {
    assert.equal(TP.daysUntil("2026-11-27", today), 0);
    assert.equal(TP.daysUntil("2026-11-28", today), 1);
    assert.equal(TP.daysUntil("2026-11-20", today), -7);
    assert.equal(TP.daysUntil(null, today), null);

    assert.equal(TP.dueLabel("2026-11-27", today), "Ma esedékes");
    assert.equal(TP.dueLabel("2026-11-28", today), "Holnap esedékes");
    assert.equal(TP.dueLabel("2026-12-02", today), "5 nap múlva");
    assert.equal(TP.dueLabel("2026-11-26", today), "Tegnap járt le");
    assert.equal(TP.dueLabel("2026-11-20", today), "7 napja lejárt");
});

test("isOverdue – csak a nem kész, lejárt határidejű feladat késik", () => {
    assert.equal(TP.isOverdue({ dueDate: "2026-11-20", status: "planned" }, today), true);
    assert.equal(TP.isOverdue({ dueDate: "2026-11-20", status: "completed" }, today), false);
    assert.equal(TP.isOverdue({ dueDate: "2026-11-27", status: "planned" }, today), false);
    assert.equal(TP.isOverdue({ dueDate: null, status: "planned" }, today), false);
});

test("dayOfWeekIndex – vasárnap 7, hétfő 1", () => {
    assert.equal(TP.dayOfWeekIndex(new Date(2026, 10, 29)), 7); // vasárnap
    assert.equal(TP.dayOfWeekIndex(new Date(2026, 10, 30)), 1); // hétfő
    assert.equal(TP.dayOfWeekIndex(today), 5);                  // péntek
});

test("időpont-kezelés – isValidTime és timeToMinutes", () => {
    assert.equal(TP.isValidTime("08:00"), true);
    assert.equal(TP.isValidTime("23:59"), true);
    assert.equal(TP.isValidTime("24:00"), false);
    assert.equal(TP.isValidTime("8:00"), false);
    assert.equal(TP.timeToMinutes("01:30"), 90);
    assert.ok(Number.isNaN(TP.timeToMinutes("hibás")));
});

test("overlaps – órarendi ütközés felismerése", () => {
    const a = { dayOfWeek: 1, startTime: "08:00", endTime: "09:40" };
    assert.equal(TP.overlaps(a, { dayOfWeek: 1, startTime: "09:00", endTime: "10:00" }), true);
    assert.equal(TP.overlaps(a, { dayOfWeek: 1, startTime: "09:40", endTime: "11:00" }), false, "egymás utáni órák nem ütköznek");
    assert.equal(TP.overlaps(a, { dayOfWeek: 2, startTime: "08:00", endTime: "09:40" }), false, "más nap");
});

test("validateTimeTableItem – kötelező mezők, időrend, ütközés", () => {
    const ok = { subjectName: "Matek", dayOfWeek: 1, startTime: "08:00", endTime: "09:00" };
    assert.deepEqual(TP.validateTimeTableItem(ok), []);
    assert.ok(TP.validateTimeTableItem({ ...ok, subjectName: " " }).some(e => e.includes("tantárgy")));
    assert.ok(TP.validateTimeTableItem({ ...ok, endTime: "07:00" }).some(e => e.includes("kezdés után")));
    assert.ok(TP.validateTimeTableItem({ ...ok, dayOfWeek: 9 }).length > 0);

    const existing = [{ id: 5, subjectName: "Fizika", dayOfWeek: 1, startTime: "08:30", endTime: "10:00" }];
    assert.ok(TP.validateTimeTableItem(ok, existing)[0].includes("Fizika"));
    assert.deepEqual(TP.validateTimeTableItem({ ...ok, id: 5 }, existing), [], "saját magával szerkesztéskor nem ütközik");
});

test("validateRegistration – regisztrációs adatok ellenőrzése", () => {
    const valid = { username: "teszt_elek", email: "teszt@example.com", password: "Titok123", passwordConfirm: "Titok123" };
    assert.deepEqual(TP.validateRegistration(valid), []);
    assert.equal(TP.validateRegistration({ ...valid, username: "ab" }).length, 1);
    assert.equal(TP.validateRegistration({ ...valid, username: "rossz név" }).length, 1);
    assert.equal(TP.validateRegistration({ ...valid, email: "nem-email" }).length, 1);
    assert.equal(TP.validateRegistration({ ...valid, password: "123", passwordConfirm: "123" }).length, 1);
    assert.ok(TP.validateRegistration({ ...valid, passwordConfirm: "más" })[0].includes("nem egyezik"));
});

test("passwordStrength – erősebb jelszó magasabb pontszám", () => {
    assert.equal(TP.passwordStrength(""), 0);
    assert.ok(TP.passwordStrength("abcdef") < TP.passwordStrength("Abcdefgh12!x"));
    assert.equal(TP.passwordStrength("Abcdefgh12!x"), 4);
});

const tasks = [
    { id: 1, title: "SQL gyakorlás", description: "JOIN-ok", status: "planned", priority: "High", dueDate: "2026-11-20" },
    { id: 2, title: "Esszé", description: "Irodalom", status: "in-progress", priority: "Normal", dueDate: "2026-12-05" },
    { id: 3, title: "Matek ZH", description: "", status: "completed", priority: "Low", dueDate: null },
    { id: 4, title: "Prezentáció", description: "sql adatok", status: "planned", priority: "Low", dueDate: null }
];

test("filterTasks – keresés, állapot és prioritás szerinti szűrés", () => {
    assert.equal(TP.filterTasks(tasks, { search: "sql" }).length, 2, "kis-nagybetű független, leírásban is keres");
    assert.equal(TP.filterTasks(tasks, { status: "planned" }).length, 2);
    assert.equal(TP.filterTasks(tasks, { priority: "Low" }).length, 2);
    assert.equal(TP.filterTasks(tasks, { status: "planned", priority: "High" }).length, 1);
    assert.equal(TP.filterTasks(tasks, {}).length, 4);
});

test("taskStats – statisztikák számítása", () => {
    assert.deepEqual(TP.taskStats(tasks, today), {
        total: 4, planned: 2, inProgress: 1, completed: 1, overdue: 1, completionRate: 25
    });
    assert.equal(TP.taskStats([], today).completionRate, 0);
});

test("upcomingTasks – nyitott feladatok határidő, majd prioritás szerint", () => {
    const result = TP.upcomingTasks(tasks, 5).map(t => t.id);
    assert.deepEqual(result, [1, 2, 4]);
    assert.equal(TP.upcomingTasks(tasks, 1).length, 1);
});

test("scoreQuiz és scoreMessage – kvíz kiértékelése", () => {
    const questions = [{ correctAnswerIndex: 0 }, { correctAnswerIndex: 2 }, { correctAnswerIndex: 1 }, { correctAnswerIndex: 3 }];
    assert.deepEqual(TP.scoreQuiz(questions, { 0: 0, 1: 2, 2: 0 }), { correct: 2, total: 4, percent: 50 });
    assert.deepEqual(TP.scoreQuiz([], {}), { correct: 0, total: 0, percent: 0 });
    assert.ok(TP.scoreMessage(100).includes("Hibátlan"));
    assert.ok(TP.scoreMessage(20).includes("Ne add fel"));
});

test("groupPlanByDay és formatMinutes – tanulási terv csoportosítása", () => {
    const groups = TP.groupPlanByDay([
        { recommendedDay: "Hétfő", estimatedMinutes: 60 },
        { recommendedDay: "Kedd", estimatedMinutes: 30 },
        { recommendedDay: "Hétfő", estimatedMinutes: 45 },
        { recommendedDay: "", estimatedMinutes: 10 }
    ]);
    assert.deepEqual(groups.map(g => g.day), ["Hétfő", "Kedd", "Nincs nap megadva"]);
    assert.equal(groups[0].totalMinutes, 105);
    assert.equal(TP.formatMinutes(45), "45 perc");
    assert.equal(TP.formatMinutes(60), "1 óra");
    assert.equal(TP.formatMinutes(105), "1 óra 45 perc");
});

test("initials és greeting", () => {
    assert.equal(TP.initials("kiss_peter"), "KP");
    assert.equal(TP.initials("anna"), "AN");
    assert.equal(TP.initials(""), "?");
    assert.equal(TP.greeting(new Date(2026, 0, 1, 8)), "Jó reggelt");
    assert.equal(TP.greeting(new Date(2026, 0, 1, 13)), "Szép napot");
    assert.equal(TP.greeting(new Date(2026, 0, 1, 20)), "Jó estét");
});

test("extractErrorMessage – API hibaválaszok értelmezése", () => {
    assert.equal(TP.extractErrorMessage({ message: "Hiba!" }), "Hiba!");
    assert.equal(TP.extractErrorMessage("szöveges hiba"), "szöveges hiba");
    assert.equal(
        TP.extractErrorMessage({ title: "One or more validation errors occurred.", errors: { Email: ["Érvénytelen e-mail-cím."], Password: ["Rövid."] } }),
        "Érvénytelen e-mail-cím. Rövid.");
    assert.equal(TP.extractErrorMessage({ title: "Not Found" }), "Not Found");
    assert.equal(TP.extractErrorMessage(null, "alap"), "alap");
});
