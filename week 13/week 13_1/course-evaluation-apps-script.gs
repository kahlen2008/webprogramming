/**
 * Course Evaluation collector (Google Apps Script)
 * ------------------------------------------------
 * Receives submissions from practice-course-feedback-form.html and stores each one
 * as a row in this Google Sheet. The results page reads them back with a private key.
 *
 * One-time setup (about 10 minutes):
 *   1. Create a Google Sheet, then open Extensions → Apps Script.
 *   2. Delete the sample code and paste this whole file. Save.
 *   3. Choose the `setup` function in the toolbar and press Run. Allow the permissions.
 *      The execution log prints your RESULTS KEY: keep it private.
 *   4. Deploy → New deployment → type "Web app".
 *        Execute as: Me      Who has access: Anyone
 *      Press Deploy and copy the Web app URL (ends in /exec).
 *   5. Paste that URL into `endpoint` in course-evaluation-config.js and publish the site.
 *   6. Open course-evaluation-results.html and enter the results key to unlock it.
 *
 * Shortcut: reload the Sheet and use the "Course Evaluation → Open Results Page" menu.
 *   It opens the results page already unlocked (only people who can edit this Sheet see the menu).
 *
 * Updating this script later: paste the new version, Save, then
 *   Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy.
 *   The web app URL stays the same.
 *
 * Each response is one row with readable column titles. The results page reads those
 * columns back. Privacy: student names and IDs (from non-anonymous responses) stay in
 * the Sheet; the results endpoint never returns them.
 */

const SHEET_NAME = 'Responses';
const RESULTS_PAGE = 'https://kahlen2008.github.io/webprogramming/week%2013/week%2013_1/course-evaluation-results.html';
const RECEIVED_HEADER = 'Received';
// Never sent to the results page
const PRIVATE_HEADERS = ['Student Name', 'Student ID', 'Response JSON', RECEIVED_HEADER];
const TEXT_MAX = 300;
// Set to false to allow more than one response per student ID
const ONE_RESPONSE_PER_STUDENT_ID = true;

/** Run once from the editor: creates the sheet and a private results key. */
function setup() {
  getSheet_();
  const props = PropertiesService.getScriptProperties();
  let key = props.getProperty('RESULTS_KEY');
  if (!key) {
    key = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
    props.setProperty('RESULTS_KEY', key);
  }
  Logger.log('Setup complete. Your RESULTS KEY is: ' + key);
  Logger.log('Keep it private: anyone with the web app URL and this key can read the (anonymised) results.');
}

/** Adds a "Course Evaluation" menu to this Sheet every time it is opened. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Course Evaluation')
    .addItem('Open Results Page', 'openResultsPage')
    .addToUi();
}

/** Opens the results page in a new tab, already unlocked with this Sheet's results key. */
function openResultsPage() {
  const key = PropertiesService.getScriptProperties().getProperty('RESULTS_KEY');
  if (!key) {
    SpreadsheetApp.getUi().alert('No results key yet. Open Extensions → Apps Script, choose "setup" and press Run first.');
    return;
  }
  const url = RESULTS_PAGE + '#key=' + encodeURIComponent(key);
  const safe = url.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  // Browsers only allow a new tab from a click, so the dialog has a button as well as trying to open it straight away
  const html = HtmlService.createHtmlOutput(
    '<div style="font-family:Arial,sans-serif;font-size:14px;text-align:center;padding-top:6px">' +
      '<a href="' + safe + '" target="_blank" onclick="setTimeout(function(){google.script.host.close()},300)" ' +
        'style="display:inline-block;padding:10px 18px;border-radius:8px;background:#0284c7;color:#fff;text-decoration:none;font-weight:bold">' +
        'Open Results Page</a>' +
      '<p style="color:#555;margin-top:12px">Opens the results already unlocked.</p>' +
    '</div>' +
    '<script>var w = window.open(' + JSON.stringify(url) + ', "_blank"); if (w) google.script.host.close();</script>'
  ).setWidth(320).setHeight(120);
  SpreadsheetApp.getUi().showModalDialog(html, 'Course Evaluation Results');
}

/** Students' browsers POST here when they press Submit. */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    if (!e || !e.postData || !e.postData.contents) return json_({ ok: false, error: 'empty', message: 'No data received.' });
    if (e.postData.contents.length > 50000) return json_({ ok: false, error: 'too_large', message: 'Submission is too large.' });

    const body = JSON.parse(e.postData.contents);
    const response = clean_(body.response);
    if (!response) return json_({ ok: false, error: 'invalid', message: 'Some answers are missing or invalid.' });

    const sheet = getSheet_();

    if (ONE_RESPONSE_PER_STUDENT_ID && !response.anonymous && response.studentId) {
      const idCol = headers_(sheet).indexOf('Student ID');
      if (idCol !== -1 && sheet.getLastRow() > 1) {
        const ids = sheet.getRange(2, idCol + 1, sheet.getLastRow() - 1, 1).getValues().map((r) => String(r[0]));
        if (ids.indexOf(response.studentId) !== -1) {
          return json_({ ok: false, error: 'duplicate', message: 'An evaluation with this student ID has already been submitted.' });
        }
      }
    }

    // Readable columns, same titles as the CSV export
    const row = (body.row && typeof body.row === 'object') ? body.row : {};
    const values = {};
    Object.keys(row).slice(0, 80).forEach((k) => { values[String(k).slice(0, 80)] = safeCell_(row[k]); });
    values['Student Name'] = response.anonymous ? 'Anonymous' : safeCell_(response.name);
    values['Student ID'] = response.anonymous ? '' : safeCell_(response.studentId);
    values[RECEIVED_HEADER] = new Date();

    const head = ensureHeaders_(sheet, Object.keys(values));
    sheet.appendRow(head.map((h) => (h in values ? values[h] : '')));
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: 'server', message: 'Could not save the response. Please try again.' });
  } finally {
    lock.releaseLock();
  }
}

/** The results page GETs here: ?action=results&key=YOUR_KEY  (or ?action=ping to test the URL). */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'ping') return json_({ ok: true, ready: true });

  const key = PropertiesService.getScriptProperties().getProperty('RESULTS_KEY');
  if (!key || p.key !== key) return json_({ ok: false, error: 'unauthorized', message: 'Wrong or missing results key.' });

  // Sends the readable columns as a table (header row first), without names or IDs.
  // An "Anonymous" column (Yes / No) is added instead, so the results page can count anonymous responses.
  const sheet = getSheet_();
  const head = headers_(sheet);
  if (!head.length || sheet.getLastRow() < 2) return json_({ ok: true, count: 0, table: [] });

  const tz = Session.getScriptTimeZone();
  const keep = head.map((h, i) => i).filter((i) => head[i] !== '' && PRIVATE_HEADERS.indexOf(head[i]) === -1);
  const nameCol = head.indexOf('Student Name');
  const idCol = head.indexOf('Student ID');
  const cell = (v) => (v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd HH:mm') : String(v == null ? '' : v));

  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, head.length).getValues()
    .filter((r) => r.some((v) => v !== ''))
    .map((r) => {
      const anonymous = (nameCol !== -1 && r[nameCol] === 'Anonymous') || (idCol !== -1 && r[idCol] === '');
      return keep.map((i) => cell(r[i])).concat(anonymous ? 'Yes' : 'No');
    });
  const table = [keep.map((i) => head[i]).concat('Anonymous')].concat(rows);
  return json_({ ok: true, count: rows.length, table: table });
}

// ---------- helpers ----------

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function headers_(sheet) {
  if (sheet.getLastColumn() === 0 || sheet.getLastRow() === 0) return [];
  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
}

// Adds any new column titles to the header row and returns the full header list
function ensureHeaders_(sheet, keys) {
  const head = headers_(sheet).filter((h) => h !== '');
  const missing = keys.filter((k) => head.indexOf(k) === -1);
  if (missing.length) {
    const all = head.concat(missing);
    sheet.getRange(1, 1, 1, all.length).setValues([all]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    return all;
  }
  return head;
}

// Validates a submission and trims it to known, safe shapes. Returns null if invalid.
function clean_(r) {
  if (!r || typeof r !== 'object') return null;
  const str = (v, max) => String(v == null ? '' : v).slice(0, max || TEXT_MAX);
  const inRange = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
  const rating = Number(r.rating);
  if (!inRange(rating)) return null;
  const scores = {};
  Object.keys(r.scores || {}).slice(0, 40).forEach((k) => {
    const v = Number(r.scores[k]);
    if (inRange(v)) scores[str(k, 40)] = v;
  });
  if (Object.keys(scores).length === 0) return null;
  const difficulty = Number(r.difficulty);
  const anonymous = r.anonymous === true;
  const studentId = anonymous ? '' : str(r.studentId, 20);
  if (!anonymous && !/^\d{6,12}$/.test(studentId)) return null;
  const list = (a) => (Array.isArray(a) ? a.slice(0, 30).map((x) => str(x, 60)) : []);
  return {
    course: str(r.course, 80),
    submittedAt: str(r.submittedAt, 40),
    anonymous: anonymous,
    name: anonymous ? null : str(r.name, 80),
    studentId: anonymous ? null : studentId,
    rating: String(rating),
    scores: scores,
    difficulty: inRange(difficulty) ? difficulty : 3,
    pace: str(r.pace, 40),
    hours: str(r.hours, 40),
    helpful: str(r.helpful, 80),
    recommend: str(r.recommend, 20),
    topicsWell: list(r.topicsWell),
    topicsMore: list(r.topicsMore),
    best: str(r.best),
    improve: str(r.improve),
    wish: str(r.wish),
    comments: str(r.comments),
  };
}

// Stops a cell starting with = + - @ from running as a spreadsheet formula
function safeCell_(v) {
  if (typeof v === 'number') return v;
  const s = String(v == null ? '' : v).slice(0, 1000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
