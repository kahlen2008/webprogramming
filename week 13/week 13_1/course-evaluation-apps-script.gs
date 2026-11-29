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
 *   6. On course-evaluation-results.html, paste the URL and the results key → Load results.
 *
 * Privacy: student names and IDs (from non-anonymous responses) stay in the Sheet.
 * The results endpoint only ever returns answers, never names or IDs.
 */

const SHEET_NAME = 'Responses';
const JSON_HEADER = 'Response JSON';
const RECEIVED_HEADER = 'Received';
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

    // Readable columns (same titles as the CSV export), plus the raw answers without name/ID
    const row = (body.row && typeof body.row === 'object') ? body.row : {};
    const values = {};
    Object.keys(row).slice(0, 80).forEach((k) => { values[String(k).slice(0, 80)] = safeCell_(row[k]); });
    values['Student Name'] = response.anonymous ? 'Anonymous' : safeCell_(response.name);
    values['Student ID'] = response.anonymous ? '' : safeCell_(response.studentId);
    const shared = Object.assign({}, response);
    delete shared.name;
    delete shared.studentId;
    values[JSON_HEADER] = JSON.stringify(shared);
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

  const sheet = getSheet_();
  const head = headers_(sheet);
  const col = head.indexOf(JSON_HEADER);
  if (col === -1 || sheet.getLastRow() < 2) return json_({ ok: true, count: 0, responses: [] });

  const responses = sheet.getRange(2, col + 1, sheet.getLastRow() - 1, 1).getValues()
    .map((r) => { try { return JSON.parse(r[0]); } catch (err) { return null; } })
    .filter(Boolean)
    .map((r) => { delete r.name; delete r.studentId; return r; });
  return json_({ ok: true, count: responses.length, responses: responses });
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
