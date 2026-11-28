"""Structured research dossier analysis.

This module checks dossier structure and declared evidence stances only.
It does not browse the web, authenticate publishers, or decide whether a claim is true.
"""
from __future__ import annotations
from datetime import date
from urllib.parse import urlparse

STANCES = {"supports", "contradicts", "context"}
SOURCE_TYPES = {"official", "academic", "media", "other"}

def analyze_dossier(dossier: dict, today: date | None = None) -> dict:
    if not isinstance(dossier, dict):
        raise ValueError("Le dossier doit être un objet.")
    today = today or date.today()
    question = str(dossier.get("question", "")).strip()
    if not question or len(question) > 1000:
        raise ValueError("La question de recherche est obligatoire (1 000 caractères maximum).")
    sources = dossier.get("sources", [])
    if not isinstance(sources, list) or len(sources) > 200:
        raise ValueError("Le dossier doit contenir au maximum 200 sources.")
    counts = {"supports": 0, "contradicts": 0, "context": 0}
    incomplete = []
    hosts = set()
    dated = 0
    for index, source in enumerate(sources):
        if not isinstance(source, dict):
            raise ValueError("Chaque source doit être un objet.")
        stance = str(source.get("stance", "")).strip().lower()
        if stance not in STANCES:
            raise ValueError(f"Position documentaire inconnue à la source {index + 1}.")
        counts[stance] += 1
        title = str(source.get("title", "")).strip()
        url = str(source.get("url", "")).strip()
        source_type = str(source.get("source_type", "other")).strip().lower()
        pub_date = str(source.get("publication_date", "")).strip()
        missing = []
        if not title:
            missing.append("titre")
        if not url:
            missing.append("URL")
        else:
            parsed = urlparse(url)
            if parsed.scheme != "https" or not parsed.netloc:
                missing.append("URL HTTPS")
            else:
                hosts.add(parsed.netloc.lower())
        if source_type not in SOURCE_TYPES:
            missing.append("type de source")
        if not pub_date:
            missing.append("date")
        else:
            try:
                parsed_date = date.fromisoformat(pub_date)
                if parsed_date > today:
                    missing.append("date future")
                else:
                    dated += 1
            except ValueError:
                missing.append("date invalide")
        if missing:
            incomplete.append({"index": index, "missing": missing})
    if counts["supports"] and counts["contradicts"]:
        status = "mixed_evidence"
        interpretation = "Le dossier contient des éléments déclarés favorables et contradictoires. Examiner leurs méthodes, dates et périmètres."
    elif counts["supports"]:
        status = "support_recorded"
        interpretation = "Des éléments favorables ont été enregistrés, mais leur qualité et leur représentativité restent à examiner."
    elif counts["contradicts"]:
        status = "counterevidence_recorded"
        interpretation = "Des éléments contradictoires ont été enregistrés. Ils ne suffisent pas à eux seuls à réfuter la proposition."
    else:
        status = "insufficient_evidence"
        interpretation = "Aucun élément favorable ou contradictoire n'a été déclaré."
    quality = "metadata_incomplete" if incomplete else ("no_sources" if not sources else "metadata_complete")
    return {
        "question": question,
        "source_count": len(sources),
        "stance_counts": counts,
        "distinct_hosts": len(hosts),
        "dated_sources": dated,
        "incomplete_sources": incomplete,
        "metadata_status": quality,
        "evidence_status": status,
        "interpretation": interpretation,
        "limitations": [
            "Les positions favorable, contradictoire ou contextuelle sont déclarées par l'utilisateur.",
            "La présence d'une URL HTTPS ne prouve ni l'identité de l'éditeur ni l'exactitude du contenu.",
            "Aucune recherche web, vérification indépendante ou conclusion de vérité n'est effectuée.",
        ],
    }
