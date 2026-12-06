// E3: print the name and size of every file in the current directory.
// Run it from any folder:  node path/to/e3-list-files.js
const fs = require('fs');
const path = require('path');

// "1536" -> "1.5 KB"
function formatSize(bytes) {
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (bytes >= 1024 && i < units.length - 1) {
    bytes /= 1024;
    i++;
  }
  return `${i === 0 ? bytes : bytes.toFixed(1)} ${units[i]}`;
}

const dir = process.cwd(); // the folder the command was run from, not this file's folder

try {
  // withFileTypes gives Dirent objects, so folders can be skipped without an extra stat call
  const files = fs.readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isFile());

  console.log(`Files in ${path.basename(dir)}/\n`);
  if (files.length === 0) {
    console.log('No files here, only folders.');
  } else {
    // Make the name column as wide as the longest name, so the sizes line up
    const width = Math.max(...files.map((file) => file.name.length));
    let total = 0;
    for (const file of files) {
      const { size } = fs.statSync(path.join(dir, file.name)); // size in bytes
      total += size;
      console.log(`${file.name.padEnd(width)}  ${formatSize(size).padStart(9)}`);
    }
    console.log(`\n${files.length} files, ${formatSize(total)} in total`);
  }
} catch (err) {
  console.error(`Could not read ${dir}: ${err.message}`);
  process.exitCode = 1;
}
