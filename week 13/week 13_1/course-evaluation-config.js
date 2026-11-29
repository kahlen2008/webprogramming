/*
 * Course evaluation: settings and questions shared by
 *   - practice-course-feedback-form.html   (the form students fill in)
 *   - course-evaluation-results.html       (the analysis the instructor presents)
 *
 * Edit this one file to change a question; both pages update together.
 * After setup, paste the Google Apps Script web-app URL into `endpoint`.
 */
window.EVAL_CONFIG = (function () {
    // ---------------------------------------------------------------
    // 1. Where responses go
    // ---------------------------------------------------------------
    // Leave empty for demo mode (responses stay in the student's own browser).
    // After deploying course-evaluation-apps-script.gs, paste its Web app URL here, e.g.
    // 'https://script.google.com/macros/s/AKfy.../exec'
    const endpoint = 'https://script.google.com/macros/s/AKfycbxu3g9NGIYgcVImEwxjhbRP8-uaLt1RZCrxReNR3i5rFXa051jL8XbO0VXm9yEEWMlfwQ/exec';

    // ---------------------------------------------------------------
    // 2. Course details (shown on the results page and slides)
    // ---------------------------------------------------------------
    const course = 'Web Programming';
    const semester = 'Fall 2026';

    // ---------------------------------------------------------------
    // 3. Questions
    // ---------------------------------------------------------------
    // Overall rating, worst on the left, best on the right
    const ratings = [
        { stars: 1, label: 'Very Poor' },
        { stars: 2, label: 'Poor' },
        { stars: 3, label: 'Okay' },
        { stars: 4, label: 'Good' },
        { stars: 5, label: 'Excellent' },
    ];

    // Agreement statements, grouped the way a university course evaluation is
    const categoryGroups = ['Course Design', 'Teaching', 'Assignments & Feedback', 'Learning Outcomes'];
    const categories = [
        { key: 'goals', group: 'Course Design', label: 'Clear Goals', question: 'The goal of each week’s class was clearly explained.' },
        { key: 'structure', group: 'Course Design', label: 'Logical Order', question: 'Topics built on each other in a logical order (HTML → CSS → JavaScript → React).' },
        { key: 'balance', group: 'Course Design', label: 'Theory vs. Practice', question: 'There was a good balance between explanation and hands-on coding.' },
        { key: 'clarity', group: 'Teaching', label: 'Clear Explanations', question: 'The instructor explained concepts clearly.' },
        { key: 'demos', group: 'Teaching', label: 'Live Coding', question: 'Live coding demos helped me understand how the code works.' },
        { key: 'questions', group: 'Teaching', label: 'Questions Welcome', question: 'I felt comfortable asking questions in class.' },
        { key: 'support', group: 'Teaching', label: 'Help When Stuck', question: 'I could get help when I was stuck, in or outside class.' },
        { key: 'relevance', group: 'Assignments & Feedback', label: 'Practice Matched Lessons', question: 'Exercises, code challenges and homework matched what was taught.' },
        { key: 'instructions', group: 'Assignments & Feedback', label: 'Clear Instructions', question: 'Assignment instructions and requirements were clear.' },
        { key: 'feedback', group: 'Assignments & Feedback', label: 'Useful Feedback', question: 'Feedback on my work was timely and helped me improve.' },
        { key: 'fairness', group: 'Assignments & Feedback', label: 'Fair Grading', question: 'Grading was fair and the criteria were clear.' },
        { key: 'deploy', group: 'Learning Outcomes', label: 'Build & Deploy', question: 'I can now build a website and publish it with GitHub Pages.' },
        { key: 'react', group: 'Learning Outcomes', label: 'React Skills', question: 'I can build an interactive React app with components, state and forms.' },
        { key: 'confidence', group: 'Learning Outcomes', label: 'Confidence', question: 'I feel confident learning new web technologies on my own.' },
    ];
    const likert = ['Strongly Disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly Agree'];

    const difficulty = ['Too Easy', 'Easy', 'Just Right', 'Hard', 'Too Hard'];
    const pace = [
        { value: 'Too Slow', label: 'Too Slow' },
        { value: 'Just Right', label: 'Just Right' },
        { value: 'Too Fast', label: 'Too Fast' },
    ];
    const hours = [
        { value: 'Under 2 hours', label: 'Under 2 hours' },
        { value: '2–4 hours', label: '2–4 hours' },
        { value: '4–6 hours', label: '4–6 hours' },
        { value: '6–8 hours', label: '6–8 hours' },
        { value: 'More than 8 hours', label: 'More than 8 hours' },
    ];
    const helpful = [
        { value: 'Lectures & slides', label: 'Lectures & slides' },
        { value: 'Live coding demos', label: 'Live coding demos' },
        { value: 'Weekly quizzes', label: 'Weekly quizzes' },
        { value: 'Homework assignments', label: 'Homework assignments' },
        { value: 'Team projects', label: 'Team projects' },
        { value: 'Building my own portfolio', label: 'Building my own portfolio' },
        { value: 'The professor’s GitHub repository', label: 'The professor’s GitHub repository' },
    ];
    // tone = colour when picked: Yes green, Maybe amber, No red
    const recommend = [
        { value: 'Yes', label: 'Yes', tone: 'good' },
        { value: 'Maybe', label: 'Maybe', tone: 'mid' },
        { value: 'No', label: 'No', tone: 'bad' },
    ];

    // What the course actually covered, week by week
    const topics = [
        { name: 'HTML', week: 'Week 2' },
        { name: 'CSS', week: 'Week 3' },
        { name: 'DOM', week: 'Week 4' },
        { name: 'JavaScript', week: 'Week 5' },
        { name: 'Fetch & APIs', week: 'Weeks 6–7' },
        { name: 'Forms & Validation', week: 'Week 8' },
        { name: 'Lighthouse Audits', week: 'Week 9' },
        { name: 'Git & GitHub', week: 'Week 10' },
        { name: 'GitHub Pages', week: 'Week 10' },
        { name: 'React Props', week: 'Week 11' },
        { name: 'React State', week: 'Week 12' },
        { name: 'React Forms & Routers', week: 'Week 13' },
    ];

    const textFields = [
        { field: 'best', label: 'What Should the Instructor Keep Doing?', placeholder: 'A teaching habit, an activity or a type of assignment that really helped you…' },
        { field: 'improve', label: 'What Should Change or Be Improved?', placeholder: 'Be specific: what would you change, and how?' },
        { field: 'wish', label: 'Is There a Topic You Wish We Had Covered?', placeholder: 'e.g. TypeScript, Node.js, databases, testing…' },
        { field: 'comments', label: 'Any Other Comments?', placeholder: 'Anything else you would like the instructor to know' },
    ];

    return {
        endpoint,
        course,
        semester,
        ratings,
        categoryGroups,
        categories,
        likert,
        difficulty,
        pace,
        hours,
        helpful,
        recommend,
        topics,
        textFields,
        idLength: 9,
        textMax: 300,
        // Browser-only storage used in demo mode (no endpoint)
        storeKey: 'week13-course-evaluations-v2',
    };
})();

/*
 * Shared helpers: turning a response into a spreadsheet row and back.
 * The Google Sheet, the CSV export and the CSV import all use these same columns.
 */
window.EVAL_LIB = (function (C) {
    const pad = (n) => String(n).padStart(2, '0');

    // "2026-11-28 21:05" in local time: Excel and Sheets read this as a real date
    function localDateTime(iso) {
        const d = new Date(iso);
        return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    // One line per answer, and a leading ' on anything a spreadsheet would run as a formula
    function cleanText(s) {
        const t = String(s == null ? '' : s).replace(/\s*[\r\n]+\s*/g, ' / ').trim();
        return /^[=+\-@\t]/.test(t) ? `'${t}` : t;
    }

    const ratingLabel = (n) => { const r = C.ratings.find((x) => x.stars === Number(n)); return r ? r.label : ''; };
    const textTitle = (t) => t.label.replace(/\?$/, '');

    // Readable column titles, each with how to read its value from a response
    const COLUMNS = [
        { title: 'Submitted', get: (r) => localDateTime(r.submittedAt) },
        { title: 'Student Name', get: (r) => (r.anonymous ? 'Anonymous' : cleanText(r.name)) },
        { title: 'Student ID', get: (r) => (r.anonymous ? '' : r.studentId) },
        { title: 'Overall (1-5)', get: (r) => Number(r.rating) },
        { title: 'Overall Rating', get: (r) => ratingLabel(r.rating) },
        ...C.categories.map((c) => ({ title: `${c.label} (1-5)`, get: (r) => (r.scores ? r.scores[c.key] : '') })),
        {
            title: 'Category Average',
            get: (r) => {
                const vals = C.categories.map((c) => r.scores && r.scores[c.key]).filter((v) => typeof v === 'number');
                return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : '';
            },
        },
        { title: 'Difficulty (1-5)', get: (r) => r.difficulty },
        { title: 'Difficulty', get: (r) => C.difficulty[r.difficulty - 1] || '' },
        { title: 'Pace', get: (r) => r.pace },
        { title: 'Study Time per Week', get: (r) => r.hours },
        { title: 'Most Helpful Part of Class', get: (r) => r.helpful },
        { title: 'Would Recommend', get: (r) => r.recommend },
        { title: 'Taught Well', get: (r) => (r.topicsWell || []).join(', ') },
        { title: 'Needs More Time', get: (r) => (r.topicsMore || []).join(', ') },
        ...C.textFields.map((t) => ({ title: textTitle(t), get: (r) => cleanText(r[t.field]) })),
    ];

    // { "Submitted": "...", "Pace": "Too Fast", ... } for the Google Sheet
    function toRow(response) {
        return Object.fromEntries(COLUMNS.map((col) => [col.title, col.get(response)]));
    }

    // ---- CSV ----
    function toCSV(responses) {
        const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
        const sorted = [...responses].sort((a, b) => String(a.submittedAt).localeCompare(String(b.submittedAt)));
        const rows = sorted.map((r) => COLUMNS.map((col) => cell(col.get(r))).join(','));
        return [COLUMNS.map((col) => cell(col.title)).join(','), ...rows].join('\r\n');
    }

    // Small CSV reader: handles quotes, commas and line breaks inside quoted cells
    function parseCSV(text) {
        const rows = [];
        let row = [];
        let cell = '';
        let quoted = false;
        const s = String(text).replace(/^﻿/, '');
        for (let i = 0; i < s.length; i++) {
            const ch = s[i];
            if (quoted) {
                if (ch === '"' && s[i + 1] === '"') { cell += '"'; i++; }
                else if (ch === '"') quoted = false;
                else cell += ch;
            } else if (ch === '"') quoted = true;
            else if (ch === ',') { row.push(cell); cell = ''; }
            else if (ch === '\n' || ch === '\r') {
                if (ch === '\r' && s[i + 1] === '\n') i++;
                row.push(cell); rows.push(row); row = []; cell = '';
            } else cell += ch;
        }
        if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
        return rows.filter((r) => r.some((c) => c.trim() !== ''));
    }

    // Turn a table (header row + data rows) back into response objects.
    // Works with this form's CSV export and with a CSV downloaded from the Google Sheet.
    function rowsToResponses(table) {
        if (!table.length) return [];
        const head = table[0].map((h) => h.trim());
        const at = (name) => head.indexOf(name);
        const jsonCol = at('Response JSON');
        const unquote = (v) => String(v == null ? '' : v).replace(/^'/, '');
        const list = (v) => unquote(v).split(',').map((x) => x.trim()).filter(Boolean);
        const num = (v) => { const n = Number(v); return Number.isFinite(n) && v !== '' ? n : undefined; };

        return table.slice(1).map((cells) => {
            if (jsonCol !== -1 && cells[jsonCol]) {
                try { return JSON.parse(cells[jsonCol]); } catch (e) { /* fall back to the columns */ }
            }
            const get = (title) => (at(title) === -1 ? '' : cells[at(title)] || '');
            const submitted = get('Submitted');
            const d = new Date(submitted.replace(' ', 'T'));
            return {
                course: C.course,
                submittedAt: Number.isNaN(d.getTime()) ? '' : d.toISOString(),
                anonymous: at('Anonymous') !== -1 ? get('Anonymous') === 'Yes' : (get('Student Name') === 'Anonymous' || !get('Student ID')),
                name: null,
                studentId: null,
                rating: get('Overall (1-5)'),
                scores: Object.fromEntries(C.categories.map((c) => [c.key, num(get(`${c.label} (1-5)`))]).filter(([, v]) => v !== undefined)),
                difficulty: num(get('Difficulty (1-5)')),
                pace: get('Pace'),
                hours: get('Study Time per Week'),
                helpful: get('Most Helpful Part of Class'),
                recommend: get('Would Recommend'),
                topicsWell: list(get('Taught Well')),
                topicsMore: list(get('Needs More Time')),
                ...Object.fromEntries(C.textFields.map((t) => [t.field, unquote(get(textTitle(t))).replace(/ \/ /g, '\n')])),
            };
        }).filter((r) => r.rating);
    }

    function downloadCSV(responses, filename) {
        // BOM so Excel opens Korean / special characters correctly
        const blob = new Blob(['﻿' + toCSV(responses)], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || `course-evaluations-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    // ---- Browser-only storage (demo mode) ----
    function loadLocal() {
        try {
            const raw = JSON.parse(localStorage.getItem(C.storeKey));
            return Array.isArray(raw) ? raw : [];
        } catch (e) {
            return [];
        }
    }

    function saveLocal(list) {
        try {
            localStorage.setItem(C.storeKey, JSON.stringify(list));
            return true;
        } catch (e) {
            return false;
        }
    }

    // ---- Google Sheet (via the Apps Script web app) ----
    // Sent as text/plain so the browser does not need a CORS preflight, which Apps Script cannot answer.
    async function submitToSheet(response) {
        const res = await fetch(C.endpoint, {
            method: 'POST',
            body: JSON.stringify({ action: 'submit', response, row: toRow(response) }),
        });
        const data = await res.json();
        if (!data.ok) {
            const err = new Error(data.message || data.error || 'The server rejected the response.');
            err.code = data.error;
            throw err;
        }
        return data;
    }

    async function loadFromSheet(endpoint, key) {
        const url = `${endpoint}${endpoint.includes('?') ? '&' : '?'}action=results&key=${encodeURIComponent(key)}`;
        const res = await fetch(url);
        const data = await res.json();
        if (!data.ok) {
            const err = new Error(data.message || data.error || 'Could not load results.');
            err.code = data.error;
            throw err;
        }
        // New script: a table of the readable columns. Older script: ready-made responses.
        return Array.isArray(data.table) ? rowsToResponses(data.table) : (data.responses || []);
    }

    return { COLUMNS, toRow, toCSV, parseCSV, rowsToResponses, downloadCSV, loadLocal, saveLocal, submitToSheet, loadFromSheet, localDateTime, cleanText };
})(window.EVAL_CONFIG);
