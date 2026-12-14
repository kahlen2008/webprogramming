// Exercise 4: why app.use(express.json()) has to come before the routes.
// Run from the express-lab folder:
//   node exercises/e4-json-order.js
// Two apps with the same route. The only difference is where express.json() is.

const express = require('express');

function route(req, res) {
  res.json({ reqBody: req.body === undefined ? 'undefined' : req.body });
}

// Wrong order: the route runs first and ends the response, so express.json() never runs
const wrong = express();
wrong.post('/echo', route);
wrong.use(express.json());

// Right order: express.json() reads the body into req.body, then the route runs
const right = express();
right.use(express.json());
right.post('/echo', route);

async function send(port, label, headers) {
  const res = await fetch(`http://localhost:${port}/echo`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ name: 'Kahlen', credits: 3 }),
  });
  console.log(`${label}\n  -> ${res.status} ${await res.text()}\n`);
}

const s1 = wrong.listen(3004);
const s2 = right.listen(3005, async () => {
  const json = { 'Content-Type': 'application/json' };
  await send(3004, 'express.json() AFTER the route', json);
  await send(3005, 'express.json() BEFORE the route', json);
  // Order is not the only rule: express.json() only reads bodies sent as JSON
  await send(3005, 'BEFORE the route, but no Content-Type: application/json header', { 'Content-Type': 'text/plain' });
  s1.close();
  s2.close();
});
