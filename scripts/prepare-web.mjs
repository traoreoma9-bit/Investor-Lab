import { mkdir, copyFile } from "node:fs/promises";

const files = [
  "index.html",
  "styles.css",
  "app.js",
  "manifest.webmanifest",
  "service-worker.js",\n  "utp/runtime.js",
];

await mkdir("www/utp", { recursive: true });\nawait mkdir("www", { recursive: true });
for (const file of files) {
  await copyFile(file, `www/${file}`);
}
console.log("Investor Lab web files copied to www/");
