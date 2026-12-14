// Week 15_1 practice challenge: a Courses REST API with Express.
//   GET    /api/courses          -> all courses (optional ?dept=CS filter)
//   GET    /api/courses/:code    -> one course
//   POST   /api/courses          -> create a course (code, name, credits required)
//   PATCH  /api/courses/:code    -> update some fields of a course
//   DELETE /api/courses/:code    -> delete a course
//   POST   /api/reset            -> put the 5 starting courses back
//   GET    /api/logs             -> the latest logger lines (for my practice page)
// Bonus: a logger middleware prints method + url + status + response time.
//
// It runs locally (npm start) and on Render, where my GitHub Pages practice page calls it.
// The data lives in memory, so it goes back to the starting courses whenever the server restarts.

const express = require('express');
const courses = require('./courses');

const app = express();
const PORT = process.env.PORT || 3000; // Render sets PORT itself

// A copy of the starting data, for POST /api/reset
const SEED = courses.map((c) => ({ ...c }));

// Limits, because the live server is public and anyone can write to it
const MAX_COURSES = 50;
const MAX_LENGTH = { name: 80, dept: 10, instructor: 60 };

// The last few logger lines, so the practice page can show the real server log
const recentLogs = [];
const MAX_LOGS = 30;

// ---------- Middleware ----------

// Bonus: logger. It runs first, so it times every request, including 404s.
// res.on('finish') fires after the response has been sent, so the time
// covers the whole request, not just the time until next() returns.
function logger(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const line = `${req.method} ${req.originalUrl} ${res.statusCode} - ${ms.toFixed(2)} ms`;
    console.log(line);
    // Keep it for GET /api/logs, but leave out the page's own log requests and CORS preflights
    if (req.path !== '/api/logs' && req.method !== 'OPTIONS') {
      recentLogs.unshift({ time: new Date().toISOString(), line });
      recentLogs.length = Math.min(recentLogs.length, MAX_LOGS);
    }
  });
  next();
}

// CORS: lets my practice page on GitHub Pages (a different origin) call this API from the browser.
// For POST/PATCH with JSON and for DELETE, the browser first sends an OPTIONS "preflight"
// request to ask if that's allowed, so OPTIONS gets an empty 204 answer here.
function cors(req, res, next) {
  res.set({
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Expose-Headers': 'Location', // so the page can read Location after a 201
  });
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
}

app.use(logger);
app.use(cors);
// Parse JSON bodies into req.body. It has to come before the routes that read req.body.
// 10 KB is far more than a course needs and stops huge bodies.
app.use(express.json({ limit: '10kb' }));

// ---------- Helpers ----------

// The course code is the id, so compare it without caring about case: /api/courses/cs101 works too
const findCourse = (code) => courses.find((c) => c.code.toLowerCase() === code.toLowerCase());

// Checks the fields of a new or updated course. Returns a list of problems (empty = valid).
// partial = true for PATCH, where every field is optional.
function validate(body, partial = false) {
  const errors = [];
  const has = (key) => body[key] !== undefined;
  // On POST every main field must be there; on PATCH only the fields that were sent are checked
  const must = partial ? 'must' : 'is required and must';

  if (!partial || has('code')) {
    if (typeof body.code !== 'string' || !/^[A-Za-z]{2,4}\d{3}$/.test(body.code.trim())) {
      errors.push(`code ${must} look like CS101 (2-4 letters + 3 digits)`);
    }
  }
  if (!partial || has('name')) {
    if (typeof body.name !== 'string' || body.name.trim() === '') {
      errors.push(`name ${must} be a non-empty string`);
    }
  }
  if (!partial || has('credits')) {
    if (!Number.isInteger(body.credits) || body.credits < 1 || body.credits > 6) {
      errors.push(`credits ${must} be a whole number from 1 to 6`);
    }
  }
  for (const key of ['dept', 'instructor']) {
    if (has(key) && typeof body[key] !== 'string') errors.push(`${key} must be a string`);
  }
  for (const [key, max] of Object.entries(MAX_LENGTH)) {
    if (typeof body[key] === 'string' && body[key].trim().length > max) {
      errors.push(`${key} can be at most ${max} characters`);
    }
  }
  return errors;
}

// Only these fields are stored, so a client can't add random keys to a course
const FIELDS = ['code', 'name', 'credits', 'dept', 'instructor'];
function pickFields(body) {
  const out = {};
  for (const key of FIELDS) {
    if (body[key] !== undefined) out[key] = typeof body[key] === 'string' ? body[key].trim() : body[key];
  }
  if (out.code) out.code = out.code.toUpperCase();
  if (out.dept) out.dept = out.dept.toUpperCase();
  return out;
}

// ---------- Routes ----------

// Also Render's health check: it calls / to see if the server is up
app.get('/', (req, res) => {
  res.json({ message: 'Courses API', try: ['/api/courses', '/api/courses?dept=CS', '/api/courses/CS101'] });
});

// 1. All courses, optionally filtered by department: /api/courses?dept=CS
app.get('/api/courses', (req, res) => {
  const { dept } = req.query;
  const list = dept ? courses.filter((c) => c.dept.toLowerCase() === String(dept).toLowerCase()) : courses;
  res.json(list);
});

// 2. One course by its code
app.get('/api/courses/:code', (req, res) => {
  const course = findCourse(req.params.code);
  if (!course) return res.status(404).json({ error: `Course ${req.params.code} not found` });
  res.json(course);
});

// 3. Create a course
app.post('/api/courses', (req, res) => {
  // Express 5 leaves req.body undefined when the request has no JSON body
  const body = req.body || {};
  const errors = validate(body);
  if (errors.length) return res.status(400).json({ errors });

  const fields = pickFields(body);
  const course = {
    code: fields.code,
    name: fields.name,
    credits: fields.credits,
    dept: fields.dept || fields.code.match(/^[A-Z]+/)[0], // CS410 -> CS when dept is left out
    instructor: fields.instructor || 'TBA',
  };
  if (findCourse(course.code)) return res.status(409).json({ error: `Course ${course.code} already exists` });
  if (courses.length >= MAX_COURSES) {
    return res.status(403).json({ error: `The list is full (${MAX_COURSES} courses). Delete one or POST /api/reset first.` });
  }

  courses.push(course);
  res.status(201).location(`/api/courses/${course.code}`).json(course);
});

// 4. Update some fields of a course
app.patch('/api/courses/:code', (req, res) => {
  const course = findCourse(req.params.code);
  if (!course) return res.status(404).json({ error: `Course ${req.params.code} not found` });

  const body = req.body || {};
  const changes = pickFields(body);
  if (Object.keys(changes).length === 0) {
    return res.status(400).json({ errors: [`send at least one of: ${FIELDS.join(', ')}`] });
  }
  const errors = validate(body, true);
  if (errors.length) return res.status(400).json({ errors });

  // Changing the code must not clash with another course
  if (changes.code && changes.code !== course.code && findCourse(changes.code)) {
    return res.status(409).json({ error: `Course ${changes.code} already exists` });
  }

  Object.assign(course, changes);
  res.json(course);
});

// 5. Delete a course
app.delete('/api/courses/:code', (req, res) => {
  const index = courses.findIndex((c) => c.code.toLowerCase() === req.params.code.toLowerCase());
  if (index === -1) return res.status(404).json({ error: `Course ${req.params.code} not found` });

  courses.splice(index, 1);
  res.status(204).end();
});

// Put the starting courses back (the practice page's "Reset data" button)
app.post('/api/reset', (req, res) => {
  courses.splice(0, courses.length, ...SEED.map((c) => ({ ...c })));
  res.json(courses);
});

// The latest logger lines, newest first
app.get('/api/logs', (req, res) => {
  res.json(recentLogs);
});

// ---------- Fallbacks (after every route) ----------

// No route matched
app.use((req, res) => {
  res.status(404).json({ error: `Cannot ${req.method} ${req.originalUrl}` });
});

// Error handler: Express knows it is one because it takes 4 arguments.
// express.json() sends broken JSON here with err.type 'entity.parse.failed'.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large (10 KB max)' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

app.listen(PORT, () => {
  console.log(`Courses API running at http://localhost:${PORT}`);
});
