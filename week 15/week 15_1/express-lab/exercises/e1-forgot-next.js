// Exercise 1: what happens if a middleware forgets to call next()?
// Run from the express-lab folder:
//   node exercises/e1-forgot-next.js
// The script starts the server, sends its own requests, prints what happened and exits.

const express = require('express');

const app = express();

// Broken: logs the request but never calls next() and never sends a response
function brokenLogger(req, res, next) {
  console.log(`  [brokenLogger] ${req.method} ${req.url} (no next() call)`);
}

// Fixed: same logger, but it hands the request on
function fixedLogger(req, res, next) {
  console.log(`  [fixedLogger]  ${req.method} ${req.url} -> next()`);
  next();
}

// Also fine without next(): this middleware ends the response itself
function blockLogger(req, res, next) {
  res.status(403).json({ error: 'Blocked by middleware' });
}

app.get('/broken', brokenLogger, (req, res) => res.send('You will never see this'));
app.get('/fixed', fixedLogger, (req, res) => res.send('Hello from the route handler'));
app.get('/blocked', blockLogger, (req, res) => res.send('You will never see this either'));

const server = app.listen(3001, async () => {
  const base = 'http://localhost:3001';

  for (const path of ['/fixed', '/blocked', '/broken']) {
    console.log(`GET ${path}`);
    const start = Date.now();
    try {
      // Give up after 3 seconds, like a browser tab that keeps spinning
      const res = await fetch(base + path, { signal: AbortSignal.timeout(3000) });
      console.log(`  -> ${res.status} ${await res.text()}  (${Date.now() - start} ms)\n`);
    } catch (err) {
      console.log(`  -> no response, the client gave up after ${Date.now() - start} ms (${err.name})\n`);
    }
  }

  // The request to /broken is still open on the server, so close it by force
  server.closeAllConnections();
  server.close();
});
