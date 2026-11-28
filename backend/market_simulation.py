"""Deterministic educational market model with explicit supply and demand shocks."""
from __future__ import annotations
from math import isfinite


def _value(data: dict, key: str, *, minimum: float, maximum: float) -> float:
    value = data.get(key)
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not isfinite(value):
        raise ValueError(f"Paramètre numérique invalide : {key}.")
    value = float(value)
    if not minimum <= value <= maximum:
        raise ValueError(f"{key} doit être compris entre {minimum} et {maximum}.")
    return value


def simulate_market(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ValueError("Les paramètres doivent former un objet.")
    price = _value(payload, "initial_price", minimum=0.01, maximum=1e12)
    demand = _value(payload, "base_demand", minimum=0.01, maximum=1e12)
    supply = _value(payload, "base_supply", minimum=0.01, maximum=1e12)
    demand_elasticity = _value(payload, "demand_elasticity", minimum=0, maximum=5)
    supply_elasticity = _value(payload, "supply_elasticity", minimum=0, maximum=5)
    demand_shock = _value(payload, "demand_shock_pct", minimum=-90, maximum=300)
    supply_shock = _value(payload, "supply_shock_pct", minimum=-90, maximum=300)
    speed = _value(payload, "adjustment_speed", minimum=0.01, maximum=1)
    periods = payload.get("periods", 6)
    if isinstance(periods, bool) or not isinstance(periods, int) or not 1 <= periods <= 24:
        raise ValueError("La durée doit être comprise entre 1 et 24 périodes.")

    demand_factor = 1 + demand_shock / 100
    supply_factor = 1 + supply_shock / 100
    rows = []
    for period in range(1, periods + 1):
        ratio = price / payload["initial_price"]
        current_demand = demand * demand_factor * ratio ** (-demand_elasticity)
        current_supply = supply * supply_factor * ratio ** supply_elasticity
        traded = min(current_demand, current_supply)
        shortage = max(0.0, current_demand - current_supply)
        surplus = max(0.0, current_supply - current_demand)
        imbalance = (current_demand - current_supply) / max(current_demand, current_supply)
        next_price = price * max(0.01, 1 + speed * imbalance)
        rows.append({
            "period": period,
            "price": round(price, 4),
            "demand": round(current_demand, 4),
            "supply": round(current_supply, 4),
            "traded_quantity": round(traded, 4),
            "shortage": round(shortage, 4),
            "surplus": round(surplus, 4),
            "imbalance_pct": round(imbalance * 100, 4),
        })
        price = min(1e12, max(0.01, next_price))

    return {
        "method": "deterministic_partial_adjustment_supply_demand",
        "assumptions": {
            "initial_price": payload["initial_price"], "base_demand": demand,
            "base_supply": supply, "demand_elasticity": demand_elasticity,
            "supply_elasticity": supply_elasticity, "demand_shock_pct": demand_shock,
            "supply_shock_pct": supply_shock, "adjustment_speed": speed,
            "periods": periods,
        },
        "periods": rows,
        "next_period_price": round(price, 4),
        "limitations": [
            "Modèle pédagogique stylisé : aucune donnée réelle de marché n'est utilisée.",
            "Les chocs et élasticités sont constants pendant toute la simulation.",
            "Le modèle suppose des courbes de demande et d'offre à élasticité constante et un ajustement partiel du prix.",
            "Il ignore stocks, délais de production, coûts, concurrence stratégique, réglementation, anticipations et interventions publiques.",
            "Les quantités sont des unités abstraites ; le modèle ne représente pas un carnet d'ordres ni la BRVM.",
            "Les résultats ne sont ni des prévisions, ni des prix cibles, ni des conseils financiers.",
        ],
    }
