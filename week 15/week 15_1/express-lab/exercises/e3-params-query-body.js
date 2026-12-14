// Exercise 3: req.params vs req.query vs req.body, all in one request.
// Run from the express-lab folder:
//   node exercises/e3-params-query-body.js

const express = require('express');

const app = express();
app.use(express.json());

// :code and :studentId are route parameters (part of the path itself)
app.post('/api/courses/:code/students/:studentId', (req, res) => {
  const describe = (obj) =>
    Object.fromEntries(Object.entries(obj || {}).map(([k, v]) => [k, `${JSON.stringify(v)} (${typeof v})`]));

  res.json({
    params: describe(req.params),
    query: describe(req.query),
    body: describe(req.body),
  });
});

const server = app.listen(3003, async () => {
  const url = 'http://localhost:3003/api/courses/CS305/students/42?year=2&notify=true';
  const body = { grade: 95, passed: true, note: 'Great project' };

  console.log(`POST ${url.replace('http://localhost:3003', '')}`);
  console.log(`body: ${JSON.stringify(body)}\n`);

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  console.log(JSON.stringify(await res.json(), null, 2));
  server.close();
});
