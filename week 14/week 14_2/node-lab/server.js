// Week 14_2 lab: a simple Node.js server using only the built-in http module.
//   GET /      -> "Welcome"
//   GET /time  -> the current time
//   GET /data  -> the contents of data.json (bonus)
//   anything else -> 404

// Load the variables in .env (PORT) into process.env before anything reads them
require('dotenv').config();

const http = require('http');
const fs = require('fs');
const path = require('path');

// Fall back to 3000 if .env is missing or has no PORT
const PORT = process.env.PORT || 3000;

// Build the path from this file's folder, so the server finds data.json
// no matter which folder it was started from
const DATA_FILE = path.join(__dirname, 'data.json');

// Every route is public and read-only, so any website may call it from the browser
// (CORS). My homework page on GitHub Pages uses this to call the live server on Render.
const CORS = { 'Access-Control-Allow-Origin': '*' };

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...CORS });
  res.end(text);
}

function sendJson(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...CORS });
  res.end(JSON.stringify(value, null, 2));
}

const server = http.createServer((req, res) => {
  // req.url includes any query string ("/time?x=1"), so keep only the path
  const { pathname } = new URL(req.url, `http://${req.headers.host}`);
  console.log(`${req.method} ${req.url}`);

  if (req.method === 'GET' && pathname === '/') {
    sendText(res, 200, 'Welcome');
  } else if (req.method === 'GET' && pathname === '/time') {
    const now = new Date();
    sendJson(res, 200, { time: now.toLocaleTimeString(), iso: now.toISOString() });
  } else if (req.method === 'GET' && pathname === '/data') {
    // Bonus: read the JSON file with fs and send it back
    fs.readFile(DATA_FILE, 'utf8', (err, contents) => {
      if (err) {
        return sendJson(res, 500, { error: 'Could not read data.json' });
      }
      try {
        // Parse it first, so a broken file gives a clear error instead of bad JSON
        sendJson(res, 200, JSON.parse(contents));
      } catch {
        sendJson(res, 500, { error: 'data.json is not valid JSON' });
      }
    });
  } else {
    sendJson(res, 404, { error: 'Not found', path: pathname });
  }
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
