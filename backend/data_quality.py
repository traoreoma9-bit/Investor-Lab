"""Transparent heuristics for user-entered market observations.
This checks recency and source references only; it does not authenticate prices or publishers.
"""
from datetime import date

def assess_observation(*, observed_date: str, source: str, today: date | None = None) -> dict:
    today = today or date.today()
    try:
        parsed = date.fromisoformat(observed_date)
    except (TypeError, ValueError):
        raise ValueError("observed_date must use YYYY-MM-DD")
    source_text = str(source or "").strip()
    has_source = bool(source_text)
    https = source_text.lower().startswith("https://")
    if parsed > today:
        return {"score": 0, "label": "date_future", "age_days": (parsed-today).days,
                "checks": {"date_valid": True, "not_future": False, "source_present": has_source},
                "warning": "Date future; verify it. Score does not authenticate source or price."}
    age = (today - parsed).days
    recency = 50 if age <= 1 else 40 if age <= 7 else 25 if age <= 30 else 10 if age <= 90 else 0
    score = min(100, recency + (25 if https else 15 if has_source else 0) + (25 if has_source else 0))
    label = "recent_sourced_reference" if age <= 7 and https else "stale" if age > 90 else "check_source_and_date" if age <= 30 and has_source else "limited_reference"
    return {"score": score, "label": label, "age_days": age,
            "checks": {"date_valid": True, "not_future": True, "source_present": has_source, "https_reference": https},
            "warning": "Indicative score only; source authenticity and price accuracy are not verified."}
