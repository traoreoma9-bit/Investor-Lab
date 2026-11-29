import { access, copyFile, mkdir, writeFile } from "node:fs/promises";

const files = [
  "index.html",
  "styles.css",
  "app.js",
  "engines.js",
  "news.js",
  "rank.js",
  "radar.js",
  "explorer.js",
  "manifest.webmanifest",
  "service-worker.js",
  "utp/runtime.js",
  "update-manager.js",
  "app-version.json",
  "CNAME",
];

await mkdir("www/utp", { recursive: true });
await mkdir("www/data", { recursive: true });
await mkdir("www", { recursive: true });

for (const file of files) {
  await copyFile(file, `www/${file}`);
}

// The web build must not depend on the scheduled collector having committed
// its first snapshot already. Concurrent push workflows can build before that
// collector finishes, so publish a valid empty snapshot as a safe fallback.
try {
  await access("data/news-latest.json");
  await copyFile("data/news-latest.json", "www/data/news-latest.json");
} catch {
  const fallback = {
    generated_at: null,
    retrieved_at: null,
    last_attempt_at: null,
    feeds_checked: 0,
    feeds_ok: 0,
    feeds: [],
    items: [],
    errors: [{ error: "Aucune collecte programmée disponible pour cette version." }],
    source_note: "Instantané provisoire : la collecte institutionnelle sera publiée par le workflow dédié.",
    content_policy: "Titres et liens uniquement ; vérifier les publications originales.",
    market_data_status: "not_connected",
    limitations: ["Aucun cours de marché en direct.", "Aucune donnée de cotation BRVM connectée."]
  };
  await writeFile("www/data/news-latest.json", JSON.stringify(fallback, null, 2));
  console.warn("No scheduled news snapshot found; generated a safe empty fallback.");
}


try {
  await access("data/market-latest.json");
  await copyFile("data/market-latest.json", "www/data/market-latest.json");
} catch {
  const marketFallback = {
    retrieved_at: null, source_url: "https://www.brvm.org/fr/liste-des-societes-prestige",
    source_name: "BRVM — Liste des sociétés BRVM Prestige", universe: "BRVM Prestige",
    universe_is_complete: false, items: [], count: 0, status: "not_available",
    error: "Aucun instantané de marché collecté pour cette version.",
    limitations: ["Aucune cotation inventée.", "L'univers BRVM Prestige est partiel.", "Collecte programmée requise."]
  };
  await writeFile("www/data/market-latest.json", JSON.stringify(marketFallback, null, 2));
  console.warn("No BRVM market snapshot found; generated a safe empty fallback.");
}

await writeFile("www/.nojekyll", "");
console.log("Investor Lab web files copied to www/ (including CNAME, .nojekyll and news snapshot).");
