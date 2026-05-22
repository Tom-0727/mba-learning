const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const manifestPath = path.join(root, "content", "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const ids = new Set();
const errors = [];

for (const chapter of manifest.chapters) {
  if (!chapter.id || !chapter.title || !chapter.file) {
    errors.push(`Chapter is missing id/title/file: ${JSON.stringify(chapter)}`);
    continue;
  }
  if (ids.has(chapter.id)) errors.push(`Duplicate chapter id: ${chapter.id}`);
  ids.add(chapter.id);

  const filePath = path.join(root, "content", chapter.file);
  if (!fs.existsSync(filePath)) {
    errors.push(`Missing file: ${chapter.file}`);
    continue;
  }

  const text = fs.readFileSync(filePath, "utf8");
  if (!text.includes(`# ${chapter.title}`)) {
    errors.push(`Title mismatch in ${chapter.file}`);
  }
  if (text.length < 600) {
    errors.push(`Chapter too short: ${chapter.file}`);
  }
}

const appFiles = ["index.html", "app.js", "styles.css", "assets/mba-system-map.svg"];
for (const file of appFiles) {
  if (!fs.existsSync(path.join(root, file))) errors.push(`Missing app file: ${file}`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log(`Validated ${manifest.chapters.length} chapters and ${appFiles.length} app files.`);

