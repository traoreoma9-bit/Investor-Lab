"""Multidisciplinary decision framework for Investor Lab.

Outputs structured questions and review prompts, not predictions or professional advice.
"""
from __future__ import annotations

DOMAINS = {
    "finance": {
        "label": "Finance",
        "focus": "cash flows, capital, profitability, funding, liquidity and risk",
        "questions": ["Quels sont les coûts, revenus et flux de trésorerie vérifiables ?", "Quelles hypothèses de financement et de liquidité sont nécessaires ?", "Quel scénario défavorable reste supportable ?"],
        "indicators": ["revenu", "marge", "trésorerie", "endettement", "coût du capital", "sensibilité"],
        "risks": ["données financières incomplètes", "hypothèses de croissance irréalistes", "manque de liquidité"],
    },
    "psychology": {
        "label": "Psychologie & comportement",
        "focus": "décision humaine, motivation, biais cognitifs, confiance et expérience utilisateur",
        "questions": ["Quels besoins réels des personnes sont concernés ?", "Quels biais peuvent fausser la décision (ancrage, confirmation, excès de confiance) ?", "Le dispositif respecte-t-il l'autonomie, le consentement et la dignité des personnes ?"],
        "indicators": ["compréhension", "satisfaction", "taux d'abandon", "retours qualitatifs", "biais documentés"],
        "risks": ["biais de confirmation", "pression sociale", "conception manipulatrice ou collecte excessive de données"],
    },
    "commerce": {
        "label": "Commerce & stratégie",
        "focus": "clients, proposition de valeur, distribution, concurrence, prix et opérations commerciales",
        "questions": ["Quel problème concret est résolu et pour quel segment ?", "Comment la valeur est-elle délivrée et distribuée ?", "Quelle preuve montre qu'il existe une demande réelle ?"],
        "indicators": ["coût d'acquisition", "rétention", "conversion", "marge brute", "retours clients"],
        "risks": ["demande surestimée", "dépendance à un fournisseur", "marge insuffisante"],
    },
    "technology": {
        "label": "Technologie & ingénierie",
        "focus": "architecture, faisabilité, performance, maintenabilité, sécurité et interopérabilité",
        "questions": ["Le système peut-il être construit avec les ressources disponibles ?", "Quelles sont ses dépendances et ses points de défaillance ?", "Comment tester, maintenir et faire évoluer la solution ?"],
        "indicators": ["disponibilité", "latence", "taux d'erreur", "coût d'exploitation", "couverture de tests"],
        "risks": ["dette technique", "dépendance fournisseur", "défaillance de sécurité", "obsolescence"],
    },
    "economics": {
        "label": "Économie & politiques publiques",
        "focus": "inflation, taux, emploi, productivité, monnaie, commerce extérieur et conjoncture",
        "questions": ["Quels facteurs macroéconomiques influencent le sujet ?", "Quels effets de second tour peuvent apparaître ?", "Qui supporte les coûts et qui bénéficie des gains ?"],
        "indicators": ["inflation", "taux d'intérêt", "emploi", "productivité", "taux de change", "balance commerciale"],
        "risks": ["choc macroéconomique", "mauvaise interprétation d'une corrélation", "effets distributifs ignorés"],
    },
    "law": {
        "label": "Droit & conformité",
        "focus": "juridiction, textes applicables, obligations, responsabilités, contrats et protection des données",
        "questions": ["Quelle juridiction et quelles autorités sont compétentes ?", "Quels textes précis, versions et articles doivent être consultés ?", "Quelles autorisations, responsabilités ou obligations de conservation existent ?"],
        "indicators": ["textes cités", "dates d'effet", "obligations identifiées", "contrôles documentés"],
        "risks": ["texte obsolète", "mauvaise juridiction", "champ d'application mal compris"],
    },
    "geopolitics": {
        "label": "Géopolitique & relations internationales",
        "focus": "institutions, stabilité, chaînes d'approvisionnement, sanctions, coopération et risques pays",
        "questions": ["Quels acteurs et intérêts sont en présence ?", "Quelles dépendances transfrontalières sont critiques ?", "Quels scénarios politiques pourraient modifier les hypothèses ?"],
        "indicators": ["concentration géographique", "délais logistiques", "exposition réglementaire", "dépendances stratégiques"],
        "risks": ["rupture d'approvisionnement", "instabilité institutionnelle", "changement de politique commerciale"],
    },
    "environment": {
        "label": "Environnement & durabilité",
        "focus": "ressources, énergie, émissions, déchets, résilience et effets sociaux",
        "questions": ["Quelles ressources le projet consomme-t-il ?", "Quels impacts directs et indirects doivent être mesurés ?", "Quelles solutions de prévention et de réduction sont possibles ?"],
        "indicators": ["énergie", "eau", "émissions", "déchets", "durée de vie", "résilience"],
        "risks": ["externalités non comptabilisées", "rareté des ressources", "risques climatiques"],
    },
    "science": {
        "label": "Sciences & recherche",
        "focus": "hypothèses, méthodes, mesures, reproductibilité, incertitude et validation expérimentale",
        "questions": ["Quelle hypothèse peut être réfutée ?", "Quelles mesures et quel protocole permettent de la tester ?", "Quelles incertitudes et limites expérimentales doivent être publiées ?"],
        "indicators": ["qualité des mesures", "reproductibilité", "marge d'erreur", "taille d'échantillon"],
        "risks": ["biais de mesure", "conclusion causale injustifiée", "résultats non reproductibles"],
    },
    "security": {
        "label": "Cybersécurité & données",
        "focus": "confidentialité, intégrité, disponibilité, accès, sauvegardes et gouvernance des données",
        "questions": ["Quelles données sont réellement nécessaires ?", "Qui peut accéder à quoi et pourquoi ?", "Comment détecter, contenir et corriger un incident ?"],
        "indicators": ["droits d'accès", "incidents", "sauvegardes testées", "vulnérabilités corrigées"],
        "risks": ["fuite de données", "accès non autorisé", "perte ou altération des données"],
    },
    "agriculture": {
        "label": "Agriculture & agro-industrie",
        "focus": "production, intrants, eau, stockage, transformation, logistique et débouchés",
        "questions": ["Quelles contraintes saisonnières, foncières et hydriques influencent la production ?", "Comment réduire les pertes après récolte et sécuriser le stockage ?", "Quels débouchés, normes de qualité et circuits de distribution sont accessibles ?"],
        "indicators": ["rendement", "coût des intrants", "pertes post-récolte", "accès à l'eau", "prix producteur"],
        "risks": ["aléas climatiques", "volatilité des intrants", "pertes de stockage", "dépendance à un débouché"],
    },
    "education": {
        "label": "Éducation & formation",
        "focus": "apprentissage, compétences, accessibilité, pédagogie et évaluation",
        "questions": ["Quelle compétence observable doit être acquise ?", "Comment mesurer la progression sans confondre présence et apprentissage ?", "Le dispositif est-il accessible aux publics et équipements visés ?"],
        "indicators": ["progression", "taux d'achèvement", "rétention des connaissances", "accessibilité", "coût par apprenant"],
        "risks": ["fracture numérique", "évaluation biaisée", "contenu inadapté au niveau"],
    },
    "energy": {
        "label": "Énergie & ressources",
        "focus": "production, réseau, stockage, accès, coût et continuité énergétique",
        "questions": ["Quelle est la demande énergétique réelle et à quels moments ?", "Quelles sources et solutions de stockage sont disponibles ?", "Quels coûts de cycle de vie et contraintes de maintenance faut-il comparer ?"],
        "indicators": ["kWh consommés", "coût par kWh", "disponibilité", "pertes réseau", "autonomie"],
        "risks": ["intermittence", "dépendance aux combustibles", "coût de maintenance", "risque de panne"],
    },
    "infrastructure": {
        "label": "Infrastructures & villes",
        "focus": "transport, eau, télécommunications, bâtiments, urbanisme et services essentiels",
        "questions": ["Quels besoins de capacité et d'accès sont documentés ?", "Quelles interfaces entre réseaux et services doivent fonctionner ?", "Quels coûts de maintenance et effets sur les populations sont prévus ?"],
        "indicators": ["capacité", "disponibilité", "temps de trajet", "coût de maintenance", "couverture"],
        "risks": ["dépassement de coûts", "maintenance insuffisante", "exclusion territoriale", "impact environnemental"],
    },
    "operations": {
        "label": "Opérations & organisation",
        "focus": "processus, ressources humaines, capacités, qualité, délais et continuité",
        "questions": ["Quelles étapes sont nécessaires pour délivrer le résultat ?", "Quelles ressources et compétences sont critiques ?", "Quel plan de continuité existe en cas de panne ?"],
        "indicators": ["délais", "taux de défaut", "capacité", "coût unitaire", "charge de travail"],
        "risks": ["goulot d'étranglement", "dépendance à une personne clé", "qualité instable"],
    },
}

def analyze_decision(topic: str, context: str = "", domains: list[str] | None = None) -> dict:
    topic = (topic or "").strip()
    if not topic:
        raise ValueError("Le sujet de l'analyse est obligatoire.")
    selected = domains or list(DOMAINS)
    unknown = [item for item in selected if item not in DOMAINS]
    if unknown:
        raise ValueError("Domaines inconnus : " + ", ".join(unknown))
    if not selected:
        raise ValueError("Sélectionne au moins un domaine.")
    analyses = []
    for key in selected:
        domain = DOMAINS[key]
        analyses.append({
            "id": key,
            "domain": domain["label"],
            "focus": domain["focus"],
            "questions": domain["questions"],
            "indicators": domain["indicators"],
            "risks": domain["risks"],
        })
    return {
        "topic": topic,
        "context": context.strip(),
        "domains": analyses,
        "cross_domain_checks": [
            "Les hypothèses d'un domaine sont-elles compatibles avec celles des autres ?",
            "Les coûts, bénéfices, risques et effets indirects sont-ils répartis entre les parties prenantes ?",
            "Quelles données primaires, datées et vérifiables soutiennent chaque affirmation ?",
            "Quelles observations conduiraient à modifier ou abandonner la conclusion ?",
        ],
        "status": "framework_generated",
        "disclaimer": "Analyse structurée par questions et indicateurs. Aucune donnée externe n'est recherchée ici ; aucune prédiction, décision professionnelle ou recommandation juridique/financière n'est produite.",
    }
