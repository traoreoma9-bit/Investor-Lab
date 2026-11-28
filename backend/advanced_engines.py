"""Transparent, deterministic support engines for Investor Lab."""
from __future__ import annotations
from math import isfinite
from urllib.parse import urlparse

BIAS_CATALOG = {
    "confirmation": "Biais de confirmation", "anchoring": "Ancrage",
    "overconfidence": "Excès de confiance", "loss_aversion": "Aversion aux pertes",
    "availability": "Biais de disponibilité", "herding": "Effet de groupe",
    "sunk_cost": "Coût irrécupérable",
}

def _number(data: dict, key: str, low: float, high: float) -> float:
    value = data.get(key)
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not isfinite(value):
        raise ValueError(f"Paramètre numérique invalide : {key}.")
    value = float(value)
    if not low <= value <= high:
        raise ValueError(f"{key} doit être compris entre {low} et {high}.")
    return value

def _text(data: dict, key: str, maximum: int = 500) -> str:
    value = data.get(key, "")
    if not isinstance(value, str) or len(value.strip()) > maximum:
        raise ValueError(f"Texte invalide : {key}.")
    return value.strip()

def company_intelligence(p: dict) -> dict:
    name, year, source = _text(p,"company",160), _text(p,"financial_year",20), _text(p,"source_url",1000)
    if not name or not year: raise ValueError("Entreprise et exercice financier obligatoires.")
    parsed = urlparse(source)
    https = parsed.scheme == "https" and bool(parsed.netloc)
    revenue = _number(p,"revenue",0,1e15); profit = _number(p,"net_income",-1e15,1e15)
    equity = _number(p,"equity",0,1e15); debt = _number(p,"debt",0,1e15); cash = _number(p,"cash",0,1e15)
    de = debt/equity if equity else None
    findings=[]
    if profit < 0: findings.append({"level":"warning","code":"NEGATIVE_NET_INCOME","message":"Résultat net négatif sur les données saisies."})
    if de is not None and de > 1.5: findings.append({"level":"review","code":"LEVERAGE_REVIEW","message":"Dette supérieure à 1,5 fois les capitaux propres : examiner échéances et capacité de remboursement."})
    if debt > 0 and cash == 0: findings.append({"level":"review","code":"NO_CASH_BUFFER","message":"Aucune trésorerie positive saisie ; vérifier la liquidité."})
    if not https: findings.append({"level":"warning","code":"SOURCE_NOT_HTTPS","message":"Source HTTPS absente ; provenance à contrôler."})
    return {"company":name,"financial_year":year,"metrics":{"net_margin_pct":round(profit/revenue*100,3) if revenue else None,"roe_pct":round(profit/equity*100,3) if equity else None,"debt_to_equity":round(de,4) if de is not None else None,"debt_to_cash":round(debt/cash,4) if cash else None,"cash_minus_debt":round(cash-debt,2)},"findings":findings,"provenance":{"source_url":source,"https_format":https,"verified":False,"financial_year":year},"limitations":["Calculs fondés uniquement sur les chiffres saisis.","Un lien HTTPS ne prouve ni l'authenticité du document ni l'exactitude des données.","Comparer des exercices et normes comptables comparables.","Ni notation de crédit ni recommandation d'investissement."]}

def economic_scenario(p: dict) -> dict:
    growth=_number(p,"growth_pct",-30,30); inflation=_number(p,"inflation_pct",0,100)
    interest=_number(p,"interest_rate_pct",0,100); fx=_number(p,"currency_shock_pct",-80,300)
    energy=_number(p,"energy_shock_pct",-90,500); fxw=_number(p,"fx_exposure_pct",0,100)/100
    ew=_number(p,"energy_exposure_pct",0,100)/100
    parts={"inflation_pressure":inflation*.25,"interest_pressure":interest*.20,
           "growth_pressure":max(0,-growth)*.15,"currency_pressure":max(0,fx)*fxw*.20,
           "energy_pressure":max(0,energy)*ew*.20}
    return {"scenario_type":"transparent_weighted_stress_indicator","stress_index":round(sum(parts.values()),3),
            "components":{k:round(v,3) for k,v in parts.items()},
            "interpretation":"Indice pédagogique sans unité, fondé sur des poids conventionnels ; ni probabilité ni mesure officielle.",
            "assumptions":p,"limitations":["Poids non estimés statistiquement.","Aucune donnée en direct ni série historique utilisée.","Interactions, réponses des autorités et délais non modélisés.","Ni prévision macroéconomique ni conseil financier."]}

def psychology_review(p: dict) -> dict:
    decision=_text(p,"decision",1000)
    if not decision: raise ValueError("Décris la décision à examiner.")
    confidence=_number(p,"confidence_pct",0,100); evidence=_number(p,"evidence_count",0,100)
    selected=p.get("biases",[])
    if not isinstance(selected,list) or len(selected)>7 or any(not isinstance(x,str) or x not in BIAS_CATALOG for x in selected):
        raise ValueError("Liste de biais invalide.")
    questions={"confirmation":"Quelles preuves contredisent ton hypothèse ?","anchoring":"Que conclurais-tu si tu découvrais cette information aujourd'hui ?","overconfidence":"Quelles données pourraient invalider ta confiance ?","loss_aversion":"Évalues-tu pertes et gains avec la même méthode ?","availability":"Une anecdote récente influence-t-elle trop ton jugement ?","herding":"Quelle preuve indépendante soutient l'avis du groupe ?","sunk_cost":"Si tu repartais de zéro, ferais-tu le même choix ?"}
    score=min(100,len(selected)*12+(15 if confidence>=85 and evidence<3 else 0))
    return {"decision":decision,"review_risk_score":score,"risk_label":"élevé" if score>=60 else "à examiner" if score>=25 else "signaux limités",
            "selected_biases":[{"code":x,"label":BIAS_CATALOG[x],"question":questions[x]} for x in selected],
            "checks":["Écrire une hypothèse contraire.","Séparer faits, interprétations et émotions.","Comparer plusieurs options, y compris ne rien faire.","Définir les critères de révision."],
            "limitations":["Outil éducatif d'auto-réflexion, pas un test psychologique validé.","Score heuristique, pas une mesure clinique.","Aucun diagnostic n'est posé."]}

def strategy_review(p: dict) -> dict:
    objective=_text(p,"objective",500)
    if not objective: raise ValueError("L'objectif stratégique est obligatoire.")
    groups={}; labels={"strengths":"Forces","weaknesses":"Faiblesses","opportunities":"Opportunités","threats":"Menaces"}
    for key in labels:
        values=p.get(key,[])
        if not isinstance(values,list) or len(values)>10 or any(not isinstance(x,str) or not x.strip() or len(x)>240 for x in values):
            raise ValueError(f"Liste invalide : {key}.")
        groups[key]=[x.strip() for x in values]
    actions=[]
    if groups["strengths"] and groups["opportunities"]: actions.append("Associer une force à une opportunité et tester à petite échelle.")
    if groups["weaknesses"] and groups["opportunities"]: actions.append("Combler les ressources manquantes avant de poursuivre l'opportunité.")
    if groups["strengths"] and groups["threats"]: actions.append("Mobiliser les forces pour réduire les menaces.")
    if groups["weaknesses"] and groups["threats"]: actions.append("Préparer un plan de réduction des vulnérabilités.")
    if not actions: actions.append("Compléter les quatre dimensions SWOT avec des éléments observables.")
    return {"objective":objective,"swot":groups,"coverage":{k:len(v) for k,v in groups.items()},"review_actions":actions,
            "next_steps":["Hiérarchiser impact et contrôlabilité.","Attribuer responsable, échéance et indicateur.","Définir un seuil d'arrêt ou de révision.","Vérifier les hypothèses indépendamment."],
            "limitations":["Analyse qualitative des éléments saisis.","Aucune étude de marché ou validation externe effectuée.","Pistes de travail, pas recommandations garanties."]}
