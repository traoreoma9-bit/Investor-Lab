"""Transparent multi-criteria scenario comparison.

Scores are decision-support calculations, not predictions or recommendations.
All criterion values must use a comparable scale within that criterion.
"""
from __future__ import annotations

from math import isfinite

DIRECTIONS = {"higher", "lower"}


def evaluate_scenarios(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ValueError("Les données de comparaison doivent former un objet.")
    criteria = payload.get("criteria")
    alternatives = payload.get("alternatives")
    minimum_coverage = payload.get("minimum_coverage", 0.6)
    if not isinstance(criteria, list) or not 1 <= len(criteria) <= 12:
        raise ValueError("Il faut fournir de 1 à 12 critères.")
    if not isinstance(alternatives, list) or not 2 <= len(alternatives) <= 10:
        raise ValueError("Il faut comparer de 2 à 10 scénarios.")
    if isinstance(minimum_coverage, bool) or not isinstance(minimum_coverage, (int, float)) or not 0 < minimum_coverage <= 1:
        raise ValueError("La couverture minimale doit être comprise entre 0 et 1.")

    criterion_ids = set()
    total_weight = 0.0
    normalized_criteria = []
    for index, criterion in enumerate(criteria):
        if not isinstance(criterion, dict):
            raise ValueError("Chaque critère doit être un objet.")
        cid = str(criterion.get("id", "")).strip()
        label = str(criterion.get("label", "")).strip()
        direction = str(criterion.get("direction", "higher")).strip().lower()
        weight = criterion.get("weight")
        if not cid or len(cid) > 48 or cid in criterion_ids:
            raise ValueError(f"Identifiant de critère invalide ou dupliqué à la ligne {index + 1}.")
        if not label or len(label) > 120:
            raise ValueError(f"Libellé invalide pour le critère {cid}.")
        if direction not in DIRECTIONS:
            raise ValueError(f"Direction inconnue pour le critère {cid}.")
        if isinstance(weight, bool) or not isinstance(weight, (int, float)) or not isfinite(weight) or weight <= 0:
            raise ValueError(f"Le poids du critère {cid} doit être positif.")
        criterion_ids.add(cid)
        total_weight += float(weight)
        normalized_criteria.append({"id": cid, "label": label, "direction": direction, "weight": float(weight)})

    if not isfinite(total_weight) or total_weight <= 0:
        raise ValueError("La somme des poids doit être positive.")

    alt_ids = set()
    normalized_alternatives = []
    for index, alternative in enumerate(alternatives):
        if not isinstance(alternative, dict):
            raise ValueError("Chaque scénario doit être un objet.")
        aid = str(alternative.get("id", "")).strip()
        label = str(alternative.get("label", "")).strip()
        values = alternative.get("values", {})
        if not aid or len(aid) > 48 or aid in alt_ids:
            raise ValueError(f"Identifiant de scénario invalide ou dupliqué à la ligne {index + 1}.")
        if not label or len(label) > 120 or not isinstance(values, dict):
            raise ValueError(f"Libellé ou valeurs invalides pour le scénario {aid}.")
        unknown = set(values) - criterion_ids
        if unknown:
            raise ValueError(f"Critères inconnus pour le scénario {aid}: {', '.join(sorted(unknown))}.")
        clean_values = {}
        for cid, value in values.items():
            if value is None or value == "":
                clean_values[cid] = None
                continue
            if isinstance(value, bool) or not isinstance(value, (int, float)) or not isfinite(value):
                raise ValueError(f"Valeur non numérique pour {aid}/{cid}.")
            clean_values[cid] = float(value)
        alt_ids.add(aid)
        normalized_alternatives.append({"id": aid, "label": label, "values": clean_values})

    ranges = {}
    for criterion in normalized_criteria:
        cid = criterion["id"]
        present = [a["values"].get(cid) for a in normalized_alternatives]
        present = [v for v in present if v is not None]
        ranges[cid] = {"minimum": min(present), "maximum": max(present), "observed": len(present)} if present else {
            "minimum": None, "maximum": None, "observed": 0
        }

    results = []
    for alternative in normalized_alternatives:
        weighted_score = 0.0
        observed_weight = 0.0
        missing = []
        contributions = []
        for criterion in normalized_criteria:
            cid = criterion["id"]
            value = alternative["values"].get(cid)
            bounds = ranges[cid]
            weight = criterion["weight"]
            if value is None or bounds["minimum"] is None:
                missing.append(cid)
                continue
            low, high = bounds["minimum"], bounds["maximum"]
            normalized = 100.0 if high == low else ((value - low) / (high - low) * 100.0)
            if criterion["direction"] == "lower":
                normalized = 100.0 - normalized
            share = weight / total_weight
            weighted_score += normalized * share
            observed_weight += weight
            contributions.append({
                "criterion_id": cid,
                "label": criterion["label"],
                "raw_value": value,
                "normalized_score": round(normalized, 4),
                "weighted_contribution": round(normalized * share, 4),
            })
        coverage = observed_weight / total_weight
        score = (weighted_score / coverage) if coverage > 0 else None
        eligible = coverage >= float(minimum_coverage)
        results.append({
            "id": alternative["id"],
            "label": alternative["label"],
            "score": round(score, 2) if score is not None and eligible else None,
            "coverage": round(coverage, 4),
            "missing_criteria": missing,
            "status": "scorable" if eligible else "insufficient_data",
            "contributions": contributions,
        })

    ranked = sorted((r for r in results if r["score"] is not None), key=lambda r: (-r["score"], r["label"].casefold()))
    for index, result in enumerate(ranked, 1):
        result["rank"] = index
    for result in results:
        result.setdefault("rank", None)

    return {
        "method": "weighted_min_max_normalization",
        "results": results,
        "ranked_ids": [r["id"] for r in ranked],
        "criteria": [{"id": c["id"], "label": c["label"], "direction": c["direction"],
                      "weight_share": round(c["weight"] / total_weight, 4)} for c in normalized_criteria],
        "ranges": ranges,
        "minimum_coverage": float(minimum_coverage),
        "limitations": [
            "Les poids et valeurs sont définis par l'utilisateur ; le résultat dépend de ces choix.",
            "La normalisation min-max est relative aux scénarios fournis et change si un scénario est ajouté ou retiré.",
            "Les données manquantes réduisent la couverture ; un scénario sous le seuil n'est pas classé.",
            "Un score agrégé masque certains compromis et ne représente ni une probabilité ni une prévision.",
            "Aucune option n'est recommandée automatiquement ; vérifier les hypothèses et les conséquences non quantifiées.",
        ],
    }
