"""Optional HTTP adapter. Run with: uvicorn backend.api:app --host 127.0.0.1 --port 8000"""
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from .engine import company_metrics, portfolio_summary, compound_future_value, bond_annual_coupon
from .data_quality import assess_observation
from utp.runtime import create_investor_lab_runtime

utp_runtime = create_investor_lab_runtime()

app = FastAPI(title="Investor Lab Engine", version="0.1.0",
              description="Educational calculations only; no live prices or trade execution.")

class CompanyInput(BaseModel):
    price: float = Field(ge=0)
    revenue: float = Field(ge=0)
    net_income: float
    equity: float = Field(ge=0)
    debt: float = Field(ge=0)
    shares: float = Field(ge=0)
    dividend_per_share: float = Field(default=0, ge=0)

class Position(BaseModel):
    quantity: float = Field(ge=0)
    price: float = Field(ge=0)
    average_cost: float = Field(ge=0)

class PortfolioInput(BaseModel):
    positions: list[Position]

class CompoundInput(BaseModel):
    principal: float = Field(ge=0)
    monthly_rate: float = Field(gt=-1)
    months: int = Field(ge=0, le=1200)
    monthly_contribution: float = Field(default=0, ge=0)

class BondInput(BaseModel):
    nominal: float = Field(ge=0)
    annual_coupon_rate_pct: float = Field(ge=0)
    quantity: int = Field(ge=0)

class ObservationQualityInput(BaseModel):
    observed_date: str
    source: str = ""

@app.post("/v1/market/data-quality")
def market_data_quality(input: ObservationQualityInput):
    try:
        return assess_observation(observed_date=input.observed_date, source=input.source)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.get("/health")
def health():
    return {"status": "ok", "service": "investor-lab-engine", "market_data": "not_connected"}

@app.get("/v1/utp/health")
def utp_health():
    """Expose UTP module status; this endpoint reports this process only."""
    return utp_runtime.health()

@app.post("/v1/utp/modules/{module_name}/status")
def utp_module_status(module_name: str, status: str):
    """Update a registered module status for local diagnostics."""
    try:
        utp_runtime.set_status(module_name, status)
        return {"updated": True, "module": module_name, "status": status}
    except KeyError:
        raise HTTPException(status_code=404, detail="Unknown UTP module")
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.post("/v1/company/metrics")
def company(input: CompanyInput):
    try:
        return company_metrics(**input.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.post("/v1/portfolio/summary")
def portfolio(input: PortfolioInput):
    try:
        return portfolio_summary([p.model_dump() for p in input.positions])
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.post("/v1/compound")
def compound(input: CompoundInput):
    try:
        return {"future_value": compound_future_value(**input.model_dump()),
                "contribution_timing": "end_of_month", "status": "hypothetical"}
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.post("/v1/bond/coupon")
def bond(input: BondInput):
    try:
        return {"annual_gross_coupon": bond_annual_coupon(**input.model_dump()),
                "status": "simplified_estimate"}
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
