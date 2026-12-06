// E1: readFileSync vs readFile on the same file.
// Run from this folder:  node e1-read-file.js
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'node-lab', 'data.json');

console.log('--- readFileSync ---');
console.log('1. before');
const text = fs.readFileSync(FILE, 'utf8');       // blocks until the whole file is read
console.log(`2. got ${text.length} characters`);   // so this always prints 2nd
console.log('3. after');

console.log('--- readFile ---');
console.log('1. before');
fs.readFile(FILE, 'utf8', (err, contents) => {    // returns straight away
  if (err) return console.error('Could not read:', err.message);
  console.log(`3. callback: got ${contents.length} characters`); // runs later
});
console.log('2. after (printed before the file arrives)');

// Errors: readFileSync throws, so it needs try/catch...
try {
  fs.readFileSync('missing.json', 'utf8');
} catch (err) {
  console.log('readFileSync threw:', err.code);
}
// ...readFile passes the error to the callback instead.
fs.readFile('missing.json', 'utf8', (err) => {
  console.log('readFile callback got err:', err.code);
});
