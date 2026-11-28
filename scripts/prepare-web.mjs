import { mkdir, copyFile, writeFile } from "node:fs/promises";

const files = [
  "index.html",
  "styles.css",
  "app.js",
  "engines.js",
  "news.js",
  "rank.js",
  "manifest.webmanifest",
  "service-worker.js",
  "utp/runtime.js",
  "CNAME",
];

await mkdir("www/utp", { recursive: true });
await mkdir("www", { recursive: true });
for (const file of files) {
  await copyFile(file, `www/${file}`);
}
await writeFile("www/.nojekyll", "");
console.log("Investor Lab web files copied to www/ (including CNAME and .nojekyll).");
