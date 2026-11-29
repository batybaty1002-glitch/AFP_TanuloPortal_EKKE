/*
 * TanulóPortál – tiszta (DOM-független) segédfüggvények.
 * Böngészőben a window.TP objektumon, Node.js-ben (tesztekhez) module.exports-on keresztül érhetők el.
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.TP = Object.assign(root.TP || {}, api);
    }
})(typeof self !== "undefined" ? self : this, function () {
    "use strict";

    const STATUS_LABELS = {
        planned: "Tervezett",
        "in-progress": "Folyamatban",
        completed: "Kész"
    };

    const PRIORITY_LABELS = {
        Low: "Alacsony",
        Normal: "Normál",
        High: "Magas"
    };

    // 1 = Hétfő ... 7 = Vasárnap (a backend DayOfWeek értékeivel egyezik)
    const DAY_NAMES = ["", "Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat", "Vasárnap"];

    const LESSON_COLORS = ["#6366F1", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981", "#0EA5E9", "#EF4444", "#14B8A6"];

    function escapeHtml(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    /** "2026-12-10T00:00:00" -> "2026-12-10" (date input értéke) */
    function toDateInputValue(value) {
        if (!value) return "";
        const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
        return match ? match[1] : "";
    }

    /** Helyi idő szerinti dátum objektum egy "yyyy-mm-dd" kezdetű szövegből. */
    function parseDateOnly(value) {
        const iso = toDateInputValue(value);
        if (!iso) return null;
        const [y, m, d] = iso.split("-").map(Number);
        return new Date(y, m - 1, d);
    }

    function startOfDay(date) {
        return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    }

    /** Napok száma a mai naptól a megadott dátumig (negatív = lejárt). */
    function daysUntil(value, today = new Date()) {
        const date = parseDateOnly(value);
        if (!date) return null;
        return Math.round((date - startOfDay(today)) / 86400000);
    }

    function formatDate(value) {
        const date = parseDateOnly(value);
        if (!date) return "";
        return date.toLocaleDateString("hu-HU", { year: "numeric", month: "short", day: "numeric" });
    }

    /** Emberi megfogalmazás a határidőhöz. */
    function dueLabel(value, today = new Date()) {
        const days = daysUntil(value, today);
        if (days === null) return "";
        if (days < -1) return `${Math.abs(days)} napja lejárt`;
        if (days === -1) return "Tegnap járt le";
        if (days === 0) return "Ma esedékes";
        if (days === 1) return "Holnap esedékes";
        return `${days} nap múlva`;
    }

    function isOverdue(task, today = new Date()) {
        if (!task || !task.dueDate || task.status === "completed") return false;
        return daysUntil(task.dueDate, today) < 0;
    }

    /** JavaScript Date -> 1 (Hétfő) ... 7 (Vasárnap) */
    function dayOfWeekIndex(date = new Date()) {
        const d = date.getDay();
        return d === 0 ? 7 : d;
    }

    function isValidTime(value) {
        return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || ""));
    }

    function timeToMinutes(value) {
        if (!isValidTime(value)) return NaN;
        const [h, m] = value.split(":").map(Number);
        return h * 60 + m;
    }

    /** Két órarendi elem ütközik-e (ugyanazon a napon, egymásba lógó idősáv). */
    function overlaps(a, b) {
        if (!a || !b || Number(a.dayOfWeek) !== Number(b.dayOfWeek)) return false;
        return timeToMinutes(a.startTime) < timeToMinutes(b.endTime)
            && timeToMinutes(b.startTime) < timeToMinutes(a.endTime);
    }

    /** Kliensoldali ellenőrzés órarendi elemhez. Hibaüzenetek tömbjét adja vissza. */
    function validateTimeTableItem(item, existing = []) {
        const errors = [];
        if (!item.subjectName || !String(item.subjectName).trim()) errors.push("A tantárgy neve kötelező.");
        const day = Number(item.dayOfWeek);
        if (!Number.isInteger(day) || day < 1 || day > 7) errors.push("Válassz egy napot.");
        if (!isValidTime(item.startTime)) errors.push("A kezdési időpont formátuma ÓÓ:PP legyen.");
        if (!isValidTime(item.endTime)) errors.push("A befejezési időpont formátuma ÓÓ:PP legyen.");
        if (isValidTime(item.startTime) && isValidTime(item.endTime)
            && timeToMinutes(item.startTime) >= timeToMinutes(item.endTime)) {
            errors.push("A befejezési időpontnak a kezdés után kell lennie.");
        }
        if (errors.length === 0) {
            const clash = existing.find(other => other.id !== item.id && overlaps(item, other));
            if (clash) {
                errors.push(`Ütközés: ${clash.subjectName} (${clash.startTime}–${clash.endTime}).`);
            }
        }
        return errors;
    }

    /** Kliensoldali ellenőrzés a regisztrációs űrlaphoz. */
    function validateRegistration({ username, email, password, passwordConfirm }) {
        const errors = [];
        const name = String(username || "").trim();
        if (name.length < 3 || name.length > 30) errors.push("A felhasználónév 3–30 karakter hosszú lehet.");
        else if (!/^[A-Za-z0-9_.\-]+$/.test(name)) errors.push("A felhasználónév csak betűt, számot, pontot, kötőjelet és aláhúzást tartalmazhat.");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim())) errors.push("Érvénytelen e-mail-cím.");
        if (String(password || "").length < 6) errors.push("A jelszónak legalább 6 karakter hosszúnak kell lennie.");
        if (passwordConfirm !== undefined && password !== passwordConfirm) errors.push("A két jelszó nem egyezik.");
        return errors;
    }

    /** Jelszóerősség 0–4 skálán. */
    function passwordStrength(password) {
        const p = String(password || "");
        let score = 0;
        if (p.length >= 6) score++;
        if (p.length >= 10) score++;
        if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score++;
        if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) score++;
        return score;
    }

    function filterTasks(tasks, { search = "", status = "all", priority = "all" } = {}) {
        const term = String(search).trim().toLowerCase();
        return (tasks || []).filter(task => {
            if (status !== "all" && task.status !== status) return false;
            if (priority !== "all" && task.priority !== priority) return false;
            if (!term) return true;
            return String(task.title || "").toLowerCase().includes(term)
                || String(task.description || "").toLowerCase().includes(term);
        });
    }

    function taskStats(tasks, today = new Date()) {
        const list = tasks || [];
        const completed = list.filter(t => t.status === "completed").length;
        return {
            total: list.length,
            planned: list.filter(t => t.status === "planned").length,
            inProgress: list.filter(t => t.status === "in-progress").length,
            completed,
            overdue: list.filter(t => isOverdue(t, today)).length,
            completionRate: list.length === 0 ? 0 : Math.round((completed / list.length) * 100)
        };
    }

    /** Közelgő (nem kész) feladatok: határidősek elöl, dátum szerint. */
    function upcomingTasks(tasks, limit = 5) {
        return (tasks || [])
            .filter(t => t.status !== "completed")
            .slice()
            .sort((a, b) => {
                const da = toDateInputValue(a.dueDate) || "9999-12-31";
                const db = toDateInputValue(b.dueDate) || "9999-12-31";
                if (da !== db) return da < db ? -1 : 1;
                const rank = { High: 0, Normal: 1, Low: 2 };
                return (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1);
            })
            .slice(0, limit);
    }

    /** Kvíz kiértékelése. answers: kérdésindex -> választott válaszindex. */
    function scoreQuiz(questions, answers) {
        const total = (questions || []).length;
        let correct = 0;
        (questions || []).forEach((q, i) => {
            if (answers && Number(answers[i]) === Number(q.correctAnswerIndex)) correct++;
        });
        return { correct, total, percent: total === 0 ? 0 : Math.round((correct / total) * 100) };
    }

    function scoreMessage(percent) {
        if (percent === 100) return "Hibátlan! Kiváló munka! 🏆";
        if (percent >= 80) return "Nagyon jó eredmény! 🎉";
        if (percent >= 50) return "Szép munka, de van még mit gyakorolni. 💪";
        return "Ne add fel, nézd át újra az anyagot! 📚";
    }

    /** Tanulási terv elemeinek csoportosítása nap szerint (az első előfordulás sorrendjében). */
    function groupPlanByDay(plan) {
        const groups = [];
        const byDay = new Map();
        (plan || []).forEach(item => {
            const day = String(item.recommendedDay || "").trim() || "Nincs nap megadva";
            if (!byDay.has(day)) {
                const group = { day, items: [], totalMinutes: 0 };
                byDay.set(day, group);
                groups.push(group);
            }
            const group = byDay.get(day);
            group.items.push(item);
            group.totalMinutes += Number(item.estimatedMinutes) || 0;
        });
        return groups;
    }

    function formatMinutes(minutes) {
        const m = Math.max(0, Math.round(Number(minutes) || 0));
        if (m < 60) return `${m} perc`;
        const h = Math.floor(m / 60);
        const rest = m % 60;
        return rest === 0 ? `${h} óra` : `${h} óra ${rest} perc`;
    }

    function initials(name) {
        const parts = String(name || "").trim().split(/[\s._-]+/).filter(Boolean);
        if (parts.length === 0) return "?";
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }

    function greeting(date = new Date()) {
        const h = date.getHours();
        if (h < 10) return "Jó reggelt";
        if (h < 18) return "Szép napot";
        return "Jó estét";
    }

    /** Hibaüzenet kinyerése az API válaszából (szöveg, {message}, ValidationProblemDetails). */
    function extractErrorMessage(data, fallback = "Hiba történt a kérés feldolgozásakor.") {
        if (typeof data === "string" && data.trim()) return data;
        if (data && typeof data === "object") {
            if (data.message) return data.message;
            if (data.errors && typeof data.errors === "object") {
                const messages = Object.values(data.errors).flat().filter(Boolean);
                if (messages.length) return messages.join(" ");
            }
            if (data.title) return data.title;
        }
        return fallback;
    }

    return {
        STATUS_LABELS,
        PRIORITY_LABELS,
        DAY_NAMES,
        LESSON_COLORS,
        escapeHtml,
        toDateInputValue,
        parseDateOnly,
        daysUntil,
        formatDate,
        dueLabel,
        isOverdue,
        dayOfWeekIndex,
        isValidTime,
        timeToMinutes,
        overlaps,
        validateTimeTableItem,
        validateRegistration,
        passwordStrength,
        filterTasks,
        taskStats,
        upcomingTasks,
        scoreQuiz,
        scoreMessage,
        groupPlanByDay,
        formatMinutes,
        initials,
        greeting,
        extractErrorMessage
    };
});
