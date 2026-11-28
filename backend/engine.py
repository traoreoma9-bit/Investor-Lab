"""Pure, auditable financial calculations for Investor Lab.

No market data is fetched here. Inputs must be supplied with their source/date by
the caller. The optional C library accelerates selected numeric routines; the
Python implementation remains the reference fallback.
"""
from __future__ import annotations
import ctypes
import math
from pathlib import Path
from typing import Any

_LIB = None
_lib_path = Path(__file__).resolve().parents[1] / "native" / "libinvestor_finance.so"
try:
    _LIB = ctypes.CDLL(str(_lib_path))
    _LIB.il_compound_future_value.argtypes = [ctypes.c_double, ctypes.c_double, ctypes.c_uint, ctypes.c_double]
    _LIB.il_compound_future_value.restype = ctypes.c_double
    _LIB.il_portfolio_value.argtypes = [ctypes.POINTER(ctypes.c_double), ctypes.POINTER(ctypes.c_double), ctypes.c_size_t]
    _LIB.il_portfolio_value.restype = ctypes.c_double
    _LIB.il_portfolio_cost.argtypes = [ctypes.POINTER(ctypes.c_double), ctypes.POINTER(ctypes.c_double), ctypes.c_size_t]
    _LIB.il_portfolio_cost.restype = ctypes.c_double
    _LIB.il_portfolio_concentration.argtypes = [ctypes.POINTER(ctypes.c_double), ctypes.POINTER(ctypes.c_double), ctypes.c_size_t]
    _LIB.il_portfolio_concentration.restype = ctypes.c_double
except (OSError, AttributeError):
    _LIB = None


def _finite_nonnegative(name: str, value: float) -> float:
    value = float(value)
    if not math.isfinite(value) or value < 0:
        raise ValueError(f"{name} must be a finite non-negative number")
    return value


def company_metrics(*, price: float, revenue: float, net_income: float,
                    equity: float, debt: float, shares: float,
                    dividend_per_share: float = 0.0) -> dict[str, Any]:
    price = _finite_nonnegative("price", price)
    revenue = _finite_nonnegative("revenue", revenue)
    equity = _finite_nonnegative("equity", equity)
    debt = _finite_nonnegative("debt", debt)
    shares = _finite_nonnegative("shares", shares)
    dividend_per_share = _finite_nonnegative("dividend_per_share", dividend_per_share)
    net_income = float(net_income)
    if not math.isfinite(net_income):
        raise ValueError("net_income must be finite")
    eps = net_income / shares if shares > 0 else None
    return {
        "net_margin_pct": net_income / revenue * 100 if revenue > 0 else None,
        "roe_pct": net_income / equity * 100 if equity > 0 else None,
        "debt_to_equity": debt / equity if equity > 0 else None,
        "eps": eps,
        "per": price / eps if eps is not None and eps > 0 else None,
        "dividend_yield_pct": dividend_per_share / price * 100 if price > 0 else None,
        "data_status": "calculated_from_user_inputs",
    }


def compound_future_value(principal: float, monthly_rate: float,
                          months: int, monthly_contribution: float = 0.0) -> float:
    principal = _finite_nonnegative("principal", principal)
    monthly_contribution = _finite_nonnegative("monthly_contribution", monthly_contribution)
    monthly_rate = float(monthly_rate)
    if not math.isfinite(monthly_rate) or monthly_rate <= -1:
        raise ValueError("monthly_rate must be finite and greater than -1")
    if isinstance(months, bool) or int(months) != months or months < 0 or months > 1200:
        raise ValueError("months must be an integer between 0 and 1200")
    if _LIB is not None:
        result = _LIB.il_compound_future_value(principal, monthly_rate, int(months), monthly_contribution)
        if math.isfinite(result):
            return result
    total = principal
    for _ in range(int(months)):
        total = total * (1 + monthly_rate) + monthly_contribution
    return total


def portfolio_summary(positions: list[dict[str, Any]]) -> dict[str, Any]:
    if not isinstance(positions, list):
        raise ValueError("positions must be a list")
    qty, prices, costs = [], [], []
    for item in positions:
        q = _finite_nonnegative("quantity", item.get("quantity", 0))
        p = _finite_nonnegative("price", item.get("price", 0))
        avg = _finite_nonnegative("average_cost", item.get("average_cost", 0))
        qty.append(q); prices.append(p); costs.append(avg)
    n = len(qty)
    qarr = (ctypes.c_double * n)(*qty)
    parr = (ctypes.c_double * n)(*prices)
    carr = (ctypes.c_double * n)(*costs)
    if _LIB is not None and n:
        value = float(_LIB.il_portfolio_value(qarr, parr, n))
        cost = float(_LIB.il_portfolio_cost(qarr, carr, n))
        concentration = float(_LIB.il_portfolio_concentration(qarr, parr, n))
    else:
        values = [q * p for q, p in zip(qty, prices)]
        value = sum(values)
        cost = sum(q * avg for q, avg in zip(qty, costs))
        concentration = max(values, default=0) / value * 100 if value > 0 else 0.0
    values = [q * p for q, p in zip(qty, prices)]
    weights = [v / value for v in values] if value > 0 else []
    hhi = sum(w * w for w in weights) * 10000
    effective_positions = 10000 / hhi if hhi > 0 else 0.0
    top_three_weight = sum(sorted(weights, reverse=True)[:3]) * 100
    concentration_band = ("very_high" if hhi >= 2500 else
                          "high" if hhi >= 1800 else
                          "moderate" if hhi >= 1000 else "lower")
    return {
        "position_count": n,
        "market_value": value,
        "cost_basis": cost,
        "unrealized_gain_loss": value - cost,
        "largest_position_pct": concentration,
        "hhi_0_to_10000": hhi,
        "effective_position_count": effective_positions,
        "top_three_positions_pct": top_three_weight,
        "concentration_band": concentration_band,
        "calculation_engine": "C-accelerated" if _LIB is not None else "Python",
        "data_status": "based_on_user_entered_prices",
        "risk_note": "Concentration indicators are descriptive heuristics, not a complete risk measure.",
    }


def bond_annual_coupon(nominal: float, annual_coupon_rate_pct: float,
                       quantity: int) -> float:
    nominal = _finite_nonnegative("nominal", nominal)
    rate = _finite_nonnegative("annual_coupon_rate_pct", annual_coupon_rate_pct)
    if isinstance(quantity, bool) or int(quantity) != quantity or quantity < 0:
        raise ValueError("quantity must be a non-negative integer")
    return nominal * rate / 100 * int(quantity)
