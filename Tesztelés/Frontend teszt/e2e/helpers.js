/*
 * Közös segédfüggvények az E2E tesztekhez.
 */
"use strict";

let counter = 0;

/** Egyedi tesztfelhasználó adatai. */
function newUser() {
    counter++;
    const id = `${Date.now().toString(36)}${counter}${Math.floor(Math.random() * 1000)}`;
    return { username: `teszt_${id}`, email: `teszt_${id}@example.com`, password: "Teszt123!" };
}

/**
 * Regisztráció és bejelentkezés közvetlenül az API-n keresztül (gyorsabb, mint az űrlap).
 * A page.request ugyanazt a cookie-tárat használja, mint a böngésző, így utána a page be van jelentkezve.
 */
async function registerAndLogin(page, user = newUser()) {
    const reg = await page.request.post("/api/auth/register", { data: user });
    if (!reg.ok()) throw new Error(`Regisztráció sikertelen: ${reg.status()} ${await reg.text()}`);
    const login = await page.request.post("/api/auth/login", { data: { username: user.username, password: user.password } });
    if (!login.ok()) throw new Error(`Bejelentkezés sikertelen: ${login.status()}`);
    return user;
}

async function createTask(page, task) {
    const res = await page.request.post("/api/tasks", { data: { status: "planned", priority: "Normal", ...task } });
    if (!res.ok()) throw new Error(`Feladat létrehozása sikertelen: ${res.status()} ${await res.text()}`);
    return res.json();
}

async function createLesson(page, lesson) {
    const res = await page.request.post("/api/timetable", { data: { color: "#6366F1", ...lesson } });
    if (!res.ok()) throw new Error(`Óra létrehozása sikertelen: ${res.status()} ${await res.text()}`);
    return res.json();
}

/** yyyy-mm-dd a mai naphoz képest eltolva. */
function isoDate(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const pad = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 1 (hétfő) ... 7 (vasárnap) a mai napra. */
function todayIndex() {
    const d = new Date().getDay();
    return d === 0 ? 7 : d;
}

module.exports = { newUser, registerAndLogin, createTask, createLesson, isoDate, todayIndex };
