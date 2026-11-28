"""Local-first knowledge core with provenance and cross-domain links.

A quality score checks metadata completeness only. It never verifies truth,
publisher identity, legal validity, or source authenticity.
"""
from __future__ import annotations
from datetime import date
from urllib.parse import urlparse
import re

KINDS = {"fact", "hypothesis", "question", "rule", "definition", "observation"}
DOMAINS = {
    "finance", "psychology", "commerce", "technology", "economics", "law",
    "geopolitics", "environment", "science", "security", "operations",
    "agriculture", "education", "energy", "infrastructure",
}

def _clean(value: str, field: str, limit: int, required: bool = False) -> str:
    if not isinstance(value, str):
        raise ValueError(f"{field} doit être du texte.")
    value = value.strip()
    if required and not value:
        raise ValueError(f"{field} est obligatoire.")
    if len(value) > limit:
        raise ValueError(f"{field} dépasse {limit} caractères.")
    return value

def validate_entry(entry: dict, today: date | None = None) -> dict:
    if not isinstance(entry, dict):
        raise ValueError("L'entrée doit être un objet.")
    kind = _clean(entry.get("kind", ""), "Type", 24, True).lower()
    domain = _clean(entry.get("domain", ""), "Domaine", 32, True).lower()
    if kind not in KINDS:
        raise ValueError("Type inconnu : " + kind)
    if domain not in DOMAINS:
        raise ValueError("Domaine inconnu : " + domain)
    title = _clean(entry.get("title", ""), "Titre", 180, True)
    content = _clean(entry.get("content", ""), "Contenu", 6000, True)
    source_name = _clean(entry.get("source_name", ""), "Nom de la source", 180)
    source_url = _clean(entry.get("source_url", ""), "URL de la source", 1000)
    source_date = _clean(entry.get("source_date", ""), "Date de la source", 10)
    jurisdiction = _clean(entry.get("jurisdiction", ""), "Juridiction", 120)
    tags_raw = entry.get("tags", [])
    if isinstance(tags_raw, str):
        tags_raw = re.split(r"[,;]", tags_raw)
    if not isinstance(tags_raw, list) or len(tags_raw) > 20:
        raise ValueError("Les étiquettes doivent être une liste de 20 éléments maximum.")
    tags = sorted({ _clean(str(tag), "Étiquette", 32).lower() for tag in tags_raw if str(tag).strip() })
    if source_url:
        parsed = urlparse(source_url)
        if parsed.scheme != "https" or not parsed.netloc:
            raise ValueError("L'URL de source doit utiliser HTTPS.")
    if source_date:
        try:
            parsed_date = date.fromisoformat(source_date)
        except ValueError as exc:
            raise ValueError("La date de source doit être au format AAAA-MM-JJ.") from exc
        if parsed_date > (today or date.today()):
            raise ValueError("La date de source ne peut pas être dans le futur.")
    if kind == "fact" and (not source_name or not source_url or not source_date):
        raise ValueError("Un fait exige un nom de source, une URL HTTPS et une date de source.")
    if kind == "rule" and (not jurisdiction or not source_name or not source_url or not source_date):
        raise ValueError("Une règle exige une juridiction, une source officielle nommée, une URL HTTPS et une date.")
    completeness = 0
    completeness += 25 if source_name else 0
    completeness += 25 if source_url else 0
    completeness += 20 if source_date else 0
    completeness += 15 if tags else 0
    completeness += 15 if jurisdiction or domain != "law" else 0
    return {
        "kind": kind, "domain": domain, "title": title, "content": content,
        "source_name": source_name, "source_url": source_url,
        "source_date": source_date, "jurisdiction": jurisdiction, "tags": tags,
        "metadata_completeness": completeness,
        "quality_note": "Indice de complétude des métadonnées uniquement : il ne vérifie ni la véracité, ni l'authenticité de la source, ni la validité juridique.",
    }

def search_entries(entries: list[dict], query: str = "", domain: str = "", kind: str = "") -> list[dict]:
    query = (query or "").strip().casefold()
    domain = (domain or "").strip().casefold()
    kind = (kind or "").strip().casefold()
    results = []
    for item in entries:
        if domain and item.get("domain") != domain:
            continue
        if kind and item.get("kind") != kind:
            continue
        haystack = " ".join([str(item.get("title", "")), str(item.get("content", "")),
                            str(item.get("source_name", "")), " ".join(item.get("tags", []))]).casefold()
        if query and query not in haystack:
            continue
        results.append(item)
    return sorted(results, key=lambda x: (x.get("source_date", ""), x.get("created_at", "")), reverse=True)

def find_relations(entries: list[dict], entry_id: str, limit: int = 8) -> list[dict]:
    current = next((x for x in entries if x.get("id") == entry_id), None)
    if current is None:
        return []
    current_tags = set(current.get("tags", []))
    ranked = []
    for item in entries:
        if item.get("id") == entry_id:
            continue
        shared = sorted(current_tags.intersection(item.get("tags", [])))
        same_domain = item.get("domain") == current.get("domain")
        if not shared and not same_domain:
            continue
        score = len(shared) * 2 + (1 if same_domain else 0)
        ranked.append((score, item))
    ranked.sort(key=lambda pair: (pair[0], pair[1].get("source_date", "")), reverse=True)
    return [{"entry": item, "shared_tags": sorted(current_tags.intersection(item.get("tags", []))),
             "same_domain": item.get("domain") == current.get("domain"), "link_score": score}
            for score, item in ranked[:max(0, min(limit, 20))]]


def build_knowledge_graph(entries: list[dict], limit_nodes: int = 40, limit_edges: int = 80) -> dict:
    """Build a bounded thematic graph; edges are associations, never causal claims."""
    limit_nodes = max(0, min(int(limit_nodes), 100))
    limit_edges = max(0, min(int(limit_edges), 300))
    candidates = [item for item in entries if isinstance(item, dict) and item.get("id")]
    candidates.sort(key=lambda x: (x.get("source_date", ""), x.get("created_at", "")), reverse=True)
    selected = candidates[:limit_nodes]
    nodes = [{
        "id": str(item["id"]),
        "title": str(item.get("title", ""))[:180],
        "domain": str(item.get("domain", "")),
        "kind": str(item.get("kind", "")),
        "tags": sorted(set(item.get("tags", []))),
    } for item in selected]
    edges = []
    for index, left in enumerate(selected):
        left_tags = set(left.get("tags", []))
        for right in selected[index + 1:]:
            shared = sorted(left_tags.intersection(right.get("tags", [])))
            same_domain = left.get("domain") == right.get("domain")
            if not shared and not same_domain:
                continue
            edges.append({
                "source": str(left["id"]),
                "target": str(right["id"]),
                "shared_tags": shared,
                "same_domain": same_domain,
                "weight": len(shared) * 2 + (1 if same_domain else 0),
            })
    edges.sort(key=lambda edge: (edge["weight"], len(edge["shared_tags"])), reverse=True)
    kept_edges = edges[:limit_edges]
    return {
        "nodes": nodes,
        "edges": kept_edges,
        "node_count": len(nodes),
        "edge_count": len(kept_edges),
        "truncated_nodes": max(0, len(candidates) - len(nodes)),
        "truncated_edges": max(0, len(edges) - len(kept_edges)),
        "method": "shared_tags_and_same_domain",
        "disclaimer": "Les liens représentent des rapprochements thématiques. Ils ne prouvent ni causalité, ni dépendance, ni exactitude.",
    }
