// Week 14_2 practice challenge: Student Grade Calculator CLI
//   1. reads students.json   [{ name, scores: [n1, n2, n3] }, ...]
//   2. works out each student's average score
//   3. gives a grade: A (90+), B (80+), C (70+), D (60+), F (below 60)
//   4. writes the results to grades.json
//   5. prints a formatted table to the console
//
// Run it from this folder:  node grades.js
// Or use other files:       node grades.js my-class.json my-grades.json

const fs = require('fs');
const path = require('path');

// Optional file names from the command line, otherwise the defaults next to this script
const INPUT = path.resolve(process.argv[2] || path.join(__dirname, 'students.json'));
const OUTPUT = path.resolve(process.argv[3] || path.join(__dirname, 'grades.json'));

// ---------- The calculation (pure functions, no file access) ----------

function average(scores) {
  const sum = scores.reduce((total, score) => total + score, 0);
  return sum / scores.length;
}

// Graded on the exact average, so 89.9 is still a B and not rounded up to an A
function letterGrade(avg) {
  if (avg >= 90) return 'A';
  if (avg >= 80) return 'B';
  if (avg >= 70) return 'C';
  if (avg >= 60) return 'D';
  return 'F';
}

// Stops with a clear message if a student is missing a name or has bad scores
function checkStudent(student, i) {
  const where = `Student #${i + 1}`;
  if (!student || typeof student.name !== 'string' || !student.name.trim()) {
    throw new Error(`${where} needs a "name"`);
  }
  if (!Array.isArray(student.scores) || student.scores.length === 0) {
    throw new Error(`${where} (${student.name}) needs a "scores" array`);
  }
  student.scores.forEach((score) => {
    if (typeof score !== 'number' || score < 0 || score > 100) {
      throw new Error(`${where} (${student.name}) has an invalid score: ${JSON.stringify(score)}`);
    }
  });
}

function gradeStudents(students) {
  if (!Array.isArray(students)) throw new Error('The file must contain an array of students');
  students.forEach(checkStudent);
  return students.map((student) => {
    const avg = average(student.scores);
    return {
      name: student.name,
      scores: student.scores,
      average: Math.round(avg * 100) / 100, // 2 decimal places
      grade: letterGrade(avg),
    };
  });
}

// ---------- The console table ----------

function formatTable(results) {
  const headers = ['#', 'Name', 'Scores', 'Average', 'Grade'];
  const rows = results.map((r, i) => [
    String(i + 1),
    r.name,
    r.scores.join(', '),
    r.average.toFixed(2),
    r.grade,
  ]);

  // Each column is as wide as its longest cell
  const widths = headers.map((h, col) => Math.max(h.length, ...rows.map((row) => row[col].length)));
  const numeric = [true, false, false, true, false]; // right-align the numbers
  const line = (left, mid, right) => left + widths.map((w) => '─'.repeat(w + 2)).join(mid) + right;
  const row = (cells) =>
    '│' + cells.map((cell, col) => ' ' + (numeric[col] ? cell.padStart(widths[col]) : cell.padEnd(widths[col])) + ' ').join('│') + '│';

  return [
    line('┌', '┬', '┐'),
    row(headers),
    line('├', '┼', '┤'),
    ...rows.map(row),
    line('└', '┴', '┘'),
  ].join('\n');
}

function summary(results) {
  const classAvg = average(results.map((r) => r.average));
  const counts = ['A', 'B', 'C', 'D', 'F'].map((g) => `${g}: ${results.filter((r) => r.grade === g).length}`);
  return `Class average: ${classAvg.toFixed(2)}   ${counts.join('  ')}`;
}

// ---------- Read, calculate, write, print ----------

try {
  const students = JSON.parse(fs.readFileSync(INPUT, 'utf8'));
  const results = gradeStudents(students);

  fs.writeFileSync(OUTPUT, JSON.stringify(results, null, 2) + '\n');

  console.log(`\nStudent Grades (${results.length} students)\n`);
  console.log(formatTable(results));
  console.log(`\n${summary(results)}`);
  console.log(`Saved to ${path.basename(OUTPUT)}\n`);
} catch (err) {
  // A missing file, broken JSON or a bad student all end up here
  const file = path.basename(INPUT);
  const reason =
    err.code === 'ENOENT' ? `Can't find ${file}`
    : err instanceof SyntaxError ? `${file} is not valid JSON (${err.message})`
    : err.message;
  console.error(`Error: ${reason}`);
  process.exitCode = 1;
}
