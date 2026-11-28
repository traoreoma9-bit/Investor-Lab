"""Collecte planifiée des titres RSS institutionnels pour Investor Lab.
Le script conserve les titres, dates et liens ; il ne télécharge pas les articles complets.
"""
from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from backend.news_core import fetch_one_feed  # noqa: E402

OUTPUT = ROOT / "data" / "news-latest.json"
FEEDS = [
    "https://www.bceao.int/rss.xml",
]


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def main() -> None:
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    previous = {}
    if OUTPUT.exists():
        try:
            previous = json.loads(OUTPUT.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            previous = {}

    collected_at = now_iso()
    feeds_ok = []
    errors = []
    seen = set()
    items = []
    for url in FEEDS:
        try:
            feed = fetch_one_feed(url)
            feeds_ok.append({"title": feed["feed_title"], "url": url})
            for item in feed["items"]:
                if item["url"] in seen:
                    continue
                seen.add(item["url"])
                items.append(item)
        except Exception as exc:  # keep the scheduled job observable
            errors.append({"feed_url": url, "error": str(exc)[:300]})

    items.sort(key=lambda item: item.get("published_at") or "", reverse=True)
    if items:
        retrieved_at = collected_at
        published_items = items[:100]
    else:
        retrieved_at = previous.get("retrieved_at")
        published_items = previous.get("items", []) if isinstance(previous.get("items"), list) else []

    payload = {
        "generated_at": collected_at,
        "retrieved_at": retrieved_at,
        "last_attempt_at": collected_at,
        "feeds_checked": len(FEEDS),
        "feeds_ok": len(feeds_ok),
        "feeds": feeds_ok,
        "items": published_items,
        "errors": errors,
        "source_note": "Flux RSS institutionnel BCEAO ; titres, dates et liens uniquement.",
        "content_policy": "Les articles complets ne sont pas téléchargés ni interprétés.",
        "market_data_status": "not_connected",
        "limitations": [
            "Collecte programmée toutes les 6 heures par GitHub Actions.",
            "La disponibilité du flux institutionnel conditionne la mise à jour.",
            "Aucune cotation BRVM n'est connectée ; aucun cours n'est simulé ou inventé.",
        ],
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Collecte terminée : {len(published_items)} titres conservés, {len(feeds_ok)}/{len(FEEDS)} flux accessibles.")
    if errors:
        print("Erreurs : " + json.dumps(errors, ensure_ascii=False))


if __name__ == "__main__":
    main()
