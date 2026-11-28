"""Educational business scenario simulator; deterministic, assumption-driven."""
from __future__ import annotations
from math import isfinite


def _number(data, key, *, minimum=None, maximum=None, default=None):
    value = data.get(key, default)
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not isfinite(value):
        raise ValueError(f"Valeur numérique invalide : {key}.")
    value = float(value)
    if minimum is not None and value < minimum:
        raise ValueError(f"{key} doit être supérieur ou égal à {minimum}.")
    if maximum is not None and value > maximum:
        raise ValueError(f"{key} doit être inférieur ou égal à {maximum}.")
    return value


def simulate_business(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ValueError("Les paramètres doivent former un objet.")
    revenue = _number(payload, "initial_revenue", minimum=0)
    margin = _number(payload, "operating_margin_pct", minimum=-100, maximum=100)
    growth = _number(payload, "annual_growth_pct", minimum=-100, maximum=300)
    tax = _number(payload, "tax_rate_pct", minimum=0, maximum=100)
    capex = _number(payload, "capex_pct_revenue", minimum=0, maximum=200)
    debt = _number(payload, "initial_debt", minimum=0)
    interest = _number(payload, "interest_rate_pct", minimum=0, maximum=100)
    years = payload.get("years", 5)
    if isinstance(years, bool) or not isinstance(years, int) or not 1 <= years <= 10:
        raise ValueError("La durée doit être comprise entre 1 et 10 ans.")
    if revenue == 0 and debt == 0 and capex > 0:
        raise ValueError("Investissements impossibles à interpréter sans activité initiale ni dette.")

    rows = []
    cumulative_cash = 0.0
    current_revenue = revenue
    for year in range(1, years + 1):
        current_revenue *= 1 + growth / 100
        operating_profit = current_revenue * margin / 100
        interest_cost = debt * interest / 100
        taxable_profit = operating_profit - interest_cost
        tax_cost = max(0.0, taxable_profit) * tax / 100
        net_result = taxable_profit - tax_cost
        investment = current_revenue * capex / 100
        free_cash_proxy = net_result - investment
        cumulative_cash += free_cash_proxy
        rows.append({
            "year": year,
            "revenue": round(current_revenue, 2),
            "operating_profit": round(operating_profit, 2),
            "interest_cost": round(interest_cost, 2),
            "tax_cost": round(tax_cost, 2),
            "net_result": round(net_result, 2),
            "investment": round(investment, 2),
            "cash_after_investment_proxy": round(free_cash_proxy, 2),
            "cumulative_cash_proxy": round(cumulative_cash, 2),
            "debt_assumed_constant": round(debt, 2),
        })

    return {
        "method": "deterministic_annual_scenario",
        "assumptions": {
            "initial_revenue": revenue, "operating_margin_pct": margin,
            "annual_growth_pct": growth, "tax_rate_pct": tax,
            "capex_pct_revenue": capex, "initial_debt": debt,
            "interest_rate_pct": interest, "years": years,
        },
        "years": rows,
        "limitations": [
            "Les paramètres sont des hypothèses saisies, pas des données vérifiées.",
            "Le taux de croissance, la marge, les impôts et les investissements sont supposés constants.",
            "La dette est supposée constante ; remboursements, nouveaux emprunts et variation du besoin en fonds de roulement ne sont pas modélisés.",
            "Le résultat après investissement est un indicateur simplifié, pas un flux de trésorerie disponible normalisé.",
            "Le modèle ignore inflation, change, amortissements, frais exceptionnels, saisonnalité et réactions concurrentielles.",
            "Ce résultat pédagogique n'est ni une prévision ni un conseil financier.",
        ],
    }
