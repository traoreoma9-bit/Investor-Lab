"""Lecture prudente de la page publique BRVM Prestige.
Instantané différé, pas une API de cotations ni un flux temps réel.
"""
from __future__ import annotations
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.error import HTTPError, URLError
from urllib.request import Request, HTTPRedirectHandler, build_opener
import re
from urllib.parse import urlparse

BRVM_URL = "https://www.brvm.org/fr/liste-des-societes-prestige"
MAX_BYTES = 2_000_000

class _NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def _norm(s: str) -> str:
    return re.sub(r"\s+", " ", (s or "").replace("\xa0", " ").replace("\u202f", " ")).strip().lower()

def _number(s: str):
    raw = (s or "").replace("\xa0", "").replace("\u202f", "").replace(" ", "").replace("%", "").strip()
    if not raw or raw in {"—", "-", "n/a"}:
        return None
    if "," in raw and "." in raw:
        raw = raw.replace(",", "")
    elif "," in raw:
        tail = raw.rsplit(",", 1)[-1]
        raw = raw.replace(",", ".") if len(tail) <= 2 else raw.replace(",", "")
    try:
        return float(raw)
    except ValueError:
        return None

class _Tables(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_table = False
        self.table = None
        self.tables = []
        self.row = None
        self.cell = None
    def handle_starttag(self, tag, attrs):
        if tag == "table":
            self.in_table, self.table = True, []
        elif self.in_table and tag == "tr":
            self.row = []
        elif self.in_table and tag in {"td", "th"}:
            self.cell = []
    def handle_data(self, data):
        if self.in_table and self.cell is not None:
            self.cell.append(data)
    def handle_endtag(self, tag):
        if self.in_table and tag in {"td", "th"} and self.cell is not None:
            self.row.append(" ".join("".join(self.cell).split()))
            self.cell = None
        elif self.in_table and tag == "tr" and self.row is not None:
            if self.row:
                self.table.append(self.row)
            self.row = None
        elif tag == "table" and self.in_table:
            self.tables.append(self.table)
            self.table, self.in_table = None, False

def parse_brvm_html(html: str):
    parser = _Tables()
    parser.feed(html)
    found = []
    for rows in parser.tables:
        header_idx, mapping = None, {}
        for i, row in enumerate(rows[:5]):
            headers = [_norm(x) for x in row]
            if any("symbole" in x for x in headers) and any("émetteur" in x or "emetteur" in x for x in headers):
                header_idx = i
                for j, h in enumerate(headers):
                    if "symbole" in h: mapping["symbol"] = j
                    elif "émetteur" in h or "emetteur" in h: mapping["company"] = j
                    elif "cours" in h: mapping["price"] = j
                    elif "var jour" in h: mapping["daily_change_pct"] = j
                    elif "var ytd" in h: mapping["ytd_change_pct"] = j
                    elif h == "per" or "per " in h: mapping["pe_ratio"] = j
                    elif "capitalisation" in h: mapping["market_cap"] = j
                break
        if header_idx is None or not {"symbol", "company", "price"}.issubset(mapping):
            continue
        for row in rows[header_idx + 1:]:
            def get(key):
                idx = mapping.get(key)
                return row[idx].strip() if idx is not None and idx < len(row) else ""
            symbol, company, price = get("symbol").upper(), get("company"), _number(get("price"))
            if not re.fullmatch(r"[A-Z0-9]{3,8}", symbol) or not company or price is None or price <= 0:
                continue
            found.append({
                "symbol": symbol, "company": company, "price_fcfa": price,
                "daily_change_pct": _number(get("daily_change_pct")),
                "ytd_change_pct": _number(get("ytd_change_pct")),
                "pe_ratio": _number(get("pe_ratio")),
                "market_cap_fcfa": _number(get("market_cap")),
            })
        if found:
            break
    return list({x["symbol"]: x for x in found}.values())

def fetch_brvm_snapshot():
    parsed = urlparse(BRVM_URL)
    if parsed.scheme != "https" or parsed.hostname != "www.brvm.org":
        raise ValueError("Source BRVM non autorisée.")
    req = Request(BRVM_URL, headers={"User-Agent": "InvestorLab-PublicSnapshot/1.0", "Accept": "text/html"})
    try:
        with build_opener(_NoRedirect()).open(req, timeout=15) as response:
            if response.status != 200:
                raise ValueError("Réponse BRVM inattendue.")
            data = response.read(MAX_BYTES + 1)
    except HTTPError as exc:
        raise ValueError(f"Page BRVM HTTP {exc.code}.") from exc
    except (URLError, TimeoutError, OSError) as exc:
        raise ValueError("Page BRVM inaccessible ou délai dépassé.") from exc
    if len(data) > MAX_BYTES:
        raise ValueError("Page BRVM trop volumineuse.")
    rows = parse_brvm_html(data.decode("utf-8", errors="replace"))
    if not rows:
        raise ValueError("Tableau BRVM Prestige non reconnu ; aucun cours n'a été inventé.")
    return {
        "retrieved_at": datetime.now(timezone.utc).isoformat(),
        "source_url": BRVM_URL,
        "source_name": "BRVM — Liste des sociétés BRVM Prestige",
        "universe": "BRVM Prestige",
        "universe_is_complete": False,
        "items": rows,
        "count": len(rows),
        "status": "snapshot",
        "limitations": [
            "Instantané public différé, actualisé par collecte programmée ; pas de flux temps réel.",
            "Univers BRVM Prestige seulement ; ce n'est pas la totalité des sociétés cotées.",
            "Les données de marché ne remplacent pas les rapports financiers des émetteurs.",
            "Les données manquantes restent nulles ; aucun cours ou ratio n'est estimé."
        ]
    }
