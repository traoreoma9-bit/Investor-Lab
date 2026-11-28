"""Rule-based educational compliance checks for Investor Lab.

This module does not determine legal compliance. It checks process quality,
source traceability and whether a legal-text review has the minimum metadata.
"""
from __future__ import annotations
from datetime import date
from urllib.parse import urlparse

REVIEWED_ON = "2026-11-28"

OFFICIAL_SOURCES = [
    {
        "id": "OHADA-ACTS",
        "institution": "OHADA",
        "jurisdiction": "États parties OHADA",
        "topic": "Actes uniformes : sociétés, comptabilité, droit commercial, sûretés et procédures collectives",
        "source_type": "Catalogue institutionnel des Actes uniformes",
        "url": "https://www.ohada.org/en/uniform-acts/",
        "verification": "official_catalogue",
        "scope_note": "Le catalogue présente les textes uniformes disponibles. Il faut ouvrir l'acte concerné et vérifier sa version, ses dates et son champ d'application.",
    },
    {
        "id": "OHADA-TREATY",
        "institution": "OHADA",
        "jurisdiction": "États parties OHADA",
        "topic": "Traité relatif à l'harmonisation du droit des affaires",
        "source_type": "Texte institutionnel",
        "url": "https://www.ohada.org/traite-relatif-a-lharmonisation-du-droit-des-affaires-en-afrique/",
        "verification": "official_text",
        "scope_note": "Le traité encadre l'adoption et l'application des Actes uniformes. Ne pas déduire une obligation particulière sans lire le texte applicable.",
    },
    {
        "id": "AMF-UMOA-REG",
        "institution": "AMF-UMOA",
        "jurisdiction": "Marché financier régional de l'UMOA",
        "topic": "Convention, annexe, Règlement général et textes d'application",
        "source_type": "Portail réglementaire institutionnel",
        "url": "https://www.amf-umoa.org/reglementation/organisation",
        "verification": "official_regulatory_portal",
        "scope_note": "Le portail présente le cadre du marché et des textes complémentaires. Vérifier les décisions, instructions et éventuelles modifications applicables.",
    },
    {
        "id": "AMF-UMOA-CONV",
        "institution": "AMF-UMOA",
        "jurisdiction": "Marché financier régional de l'UMOA",
        "topic": "Convention portant création de l'AMF-UMOA et annexe",
        "source_type": "Portail réglementaire institutionnel",
        "url": "https://www.amf-umoa.org/reglementation/convention",
        "verification": "official_regulatory_portal",
        "scope_note": "Référence institutionnelle sur les compétences et l'organisation du régulateur.",
    },
    {
        "id": "BCEAO-INSTIT",
        "institution": "BCEAO",
        "jurisdiction": "UMOA",
        "topic": "Traité de l'UMOA, statuts de la BCEAO et cadre institutionnel",
        "source_type": "Page institutionnelle",
        "url": "https://www.bceao.int/fr/content/cadre-institutionnel",
        "verification": "official_institutional_page",
        "scope_note": "Référence de contexte institutionnel ; ce n'est pas un inventaire exhaustif des règles applicables au marché des capitaux.",
    },
]

RULE_CATALOG = [
    {"id": "IL-DATA-001", "domain": "Données", "severity": "block", "title": "Source traçable requise", "description": "Une observation sans source ne peut pas être considérée comme vérifiable.", "kind": "quality_gate"},
    {"id": "IL-DATA-002", "domain": "Données", "severity": "block", "title": "Date cohérente", "description": "Une date d'observation future ou invalide doit être corrigée.", "kind": "quality_gate"},
    {"id": "IL-DATA-003", "domain": "Données", "severity": "warning", "title": "Source institutionnelle privilégiée", "description": "Pour les données réglementaires et de marché, privilégier la publication primaire de l'institution ou de l'émetteur.", "kind": "best_practice"},
    {"id": "IL-LAW-001", "domain": "Veille juridique", "severity": "warning", "title": "Juridiction identifiée", "description": "Identifier le territoire et le régime juridique avant d'utiliser un texte.", "kind": "review_control"},
    {"id": "IL-LAW-002", "domain": "Veille juridique", "severity": "warning", "title": "Version et vigueur vérifiées", "description": "Contrôler la publication, l'entrée en vigueur, les modifications et les abrogations éventuelles.", "kind": "review_control"},
    {"id": "IL-LAW-003", "domain": "Veille juridique", "severity": "warning", "title": "Champ d'application défini", "description": "Vérifier les personnes, activités, produits et opérations visés par le texte.", "kind": "review_control"},
    {"id": "IL-SAFE-001", "domain": "Protection", "severity": "block", "title": "Pas d'ordre réel", "description": "Investor Lab reste un outil pédagogique : aucun ordre, paiement ou mouvement de fonds réel n'est exécuté.", "kind": "product_boundary"},
]

def _is_http_url(value: str) -> bool:
    try:
        parsed = urlparse((value or "").strip())
        return parsed.scheme in {"https", "http"} and bool(parsed.netloc)
    except ValueError:
        return False

def evaluate_observation(observed_date: str, source: str, today: date | None = None) -> dict:
    today = today or date.today()
    try:
        parsed = date.fromisoformat(observed_date)
    except (TypeError, ValueError):
        parsed = None
    findings = []
    if parsed is None:
        findings.append({"rule_id": "IL-DATA-002", "status": "blocked", "message": "Date absente ou invalide."})
    elif parsed > today:
        findings.append({"rule_id": "IL-DATA-002", "status": "blocked", "message": "La date d'observation est dans le futur."})
    else:
        findings.append({"rule_id": "IL-DATA-002", "status": "pass", "message": "Date au format valide et non future."})
    source = (source or "").strip()
    if not source:
        findings.append({"rule_id": "IL-DATA-001", "status": "blocked", "message": "Ajoute une source consultable ou identifiable."})
    else:
        findings.append({"rule_id": "IL-DATA-001", "status": "pass", "message": "Une référence de source est renseignée."})
    if _is_http_url(source) and source.lower().startswith("https://"):
        findings.append({"rule_id": "IL-DATA-003", "status": "review", "message": "Lien HTTPS renseigné ; l'identité du site et l'exactitude du contenu restent à vérifier."})
    else:
        findings.append({"rule_id": "IL-DATA-003", "status": "review", "message": "Vérifie que la source est primaire, officielle et correspond bien à la donnée."})
    blocked = sum(item["status"] == "blocked" for item in findings)
    return {
        "status": "blocked" if blocked else "review_required",
        "blocked_count": blocked,
        "findings": findings,
        "disclaimer": "Contrôle de qualité documentaire uniquement ; ce résultat ne certifie ni le cours, ni la source, ni la conformité juridique.",
    }

def review_legal_text(*, jurisdiction: str, publication_date: str,
                      effective_date: str = "", official_source: str = "",
                      current_version_checked: bool = False,
                      scope_defined: bool = False) -> dict:
    checks = [
        ("IL-LAW-001", "Juridiction", bool((jurisdiction or "").strip()), "Précise le pays, l'union ou l'espace juridique concerné."),
        ("IL-LAW-002", "Publication", bool(publication_date), "Renseigne la date de publication du texte."),
        ("IL-LAW-002", "Entrée en vigueur", bool(effective_date), "Vérifie et renseigne la date d'entrée en vigueur."),
        ("IL-LAW-002", "Version actuelle", bool(current_version_checked), "Vérifie les modifications, abrogations et textes d'application."),
        ("IL-LAW-003", "Champ d'application", bool(scope_defined), "Décris les personnes, activités et opérations concernées."),
        ("IL-DATA-001", "Source officielle", _is_http_url(official_source) and official_source.lower().startswith("https://"), "Ajoute le lien HTTPS vers le texte ou le portail officiel."),
    ]
    findings = [{"rule_id": rule_id, "check": name, "status": "pass" if ok else "review", "message": "Information renseignée." if ok else message} for rule_id, name, ok, message in checks]
    return {
        "status": "review_required",
        "completed_checks": sum(item["status"] == "pass" for item in findings),
        "total_checks": len(findings),
        "findings": findings,
        "disclaimer": "Cette grille organise une vérification documentaire. Elle ne détermine pas la validité, l'interprétation ou l'applicabilité d'un texte et ne remplace pas un professionnel du droit.",
    }
