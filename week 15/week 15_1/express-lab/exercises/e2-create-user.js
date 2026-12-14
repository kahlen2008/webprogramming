// Exercise 2: an Express route that creates a new user.
//   400 if name or email is missing, otherwise 201 with the new user.
// Run from the express-lab folder:
//   node exercises/e2-create-user.js
// The script starts the server, sends test requests, prints the responses and exits.

const express = require('express');

const app = express();
app.use(express.json()); // must come before the route, so req.body is filled in

const users = [];
let nextId = 1;

app.post('/api/users', (req, res) => {
  // Express 5 leaves req.body undefined when there is no JSON body, so default to {}
  const { name, email } = req.body || {};

  // "Missing" also covers empty or blank strings, and values that are not strings
  const isBlank = (v) => typeof v !== 'string' || v.trim() === '';
  const missing = [];
  if (isBlank(name)) missing.push('name');
  if (isBlank(email)) missing.push('email');

  if (missing.length > 0) {
    return res.status(400).json({ error: `Missing required field(s): ${missing.join(', ')}` });
  }

  const user = {
    id: nextId++,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    createdAt: new Date().toISOString(),
  };
  users.push(user);

  res.status(201).json(user);
});

const server = app.listen(3002, async () => {
  const tests = [
    { name: 'Kahlen', email: 'kahlen@example.com' },
    { name: 'Kahlen' },
    { email: 'someone@example.com' },
    { name: '   ', email: '' },
    null, // no body at all
  ];

  for (const body of tests) {
    const res = await fetch('http://localhost:3002/api/users', {
      method: 'POST',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    console.log(`POST /api/users  ${body ? JSON.stringify(body) : '(no body)'}`);
    console.log(`  -> ${res.status} ${await res.text()}\n`);
  }
  server.close();
});
