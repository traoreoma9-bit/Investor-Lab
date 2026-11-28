"""Optional HTTP adapter. Run with: uvicorn backend.api:app --host 127.0.0.1 --port 8000"""
import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from .engine import company_metrics, portfolio_summary, compound_future_value, bond_annual_coupon
from .data_quality import assess_observation
from .rules_engine import OFFICIAL_SOURCES, RULE_CATALOG, evaluate_observation, review_legal_text
from .intelligence_engine import DOMAINS, analyze_decision
from .research_core import analyze_dossier
from .decision_core import evaluate_scenarios
from .simulation_core import simulate_business
from .market_simulation import simulate_market
from .advanced_engines import company_intelligence, economic_scenario, psychology_review, strategy_review
from .news_core import refresh_news_feeds, ALLOWED_FEED_DOMAINS
from .knowledge_core import KINDS as KNOWLEDGE_KINDS, DOMAINS as KNOWLEDGE_DOMAINS, validate_entry, search_entries, find_relations, build_knowledge_graph
from utp.runtime import create_investor_lab_runtime

utp_runtime = create_investor_lab_runtime()

app = FastAPI(title="Investor Lab Engine", version="0.1.0",
              description="Educational calculations only; no live prices or trade execution.")
_default_origins = "https://traoreoma9-bit.github.io,https://localhost,capacitor://localhost,http://localhost"
_allowed_origins = [x.strip() for x in os.getenv("INVESTOR_LAB_CORS_ORIGINS", _default_origins).split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=_allowed_origins,
                   allow_credentials=False, allow_methods=["GET", "POST"],
                   allow_headers=["Content-Type"])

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

class LegalReviewInput(BaseModel):
    jurisdiction: str = ""
    publication_date: str = ""
    effective_date: str = ""
    official_source: str = ""
    current_version_checked: bool = False
    scope_defined: bool = False

class KnowledgeEntryInput(BaseModel):
    kind: str = Field(min_length=1, max_length=24)
    domain: str = Field(min_length=1, max_length=32)
    title: str = Field(min_length=1, max_length=180)
    content: str = Field(min_length=1, max_length=6000)
    source_name: str = Field(default="", max_length=180)
    source_url: str = Field(default="", max_length=1000)
    source_date: str = Field(default="", max_length=10)
    jurisdiction: str = Field(default="", max_length=120)
    tags: list[str] = Field(default_factory=list, max_length=20)

class KnowledgeSearchInput(BaseModel):
    entries: list[dict] = Field(max_length=500)
    query: str = Field(default="", max_length=200)
    domain: str = Field(default="", max_length=32)
    kind: str = Field(default="", max_length=24)

class KnowledgeRelationsInput(BaseModel):
    entries: list[dict] = Field(max_length=500)
    entry_id: str = Field(min_length=1, max_length=100)
    limit: int = Field(default=8, ge=0, le=20)

class KnowledgeGraphInput(BaseModel):
    entries: list[dict] = Field(max_length=500)
    limit_nodes: int = Field(default=40, ge=0, le=100)
    limit_edges: int = Field(default=80, ge=0, le=300)

class DecisionInput(BaseModel):
    criteria: list[dict] = Field(min_length=1, max_length=12)
    alternatives: list[dict] = Field(min_length=2, max_length=10)
    minimum_coverage: float = Field(default=0.6, gt=0, le=1)

class BusinessSimulationInput(BaseModel):
    initial_revenue: float = Field(ge=0)
    operating_margin_pct: float = Field(ge=-100, le=100)
    annual_growth_pct: float = Field(ge=-100, le=300)
    tax_rate_pct: float = Field(ge=0, le=100)
    capex_pct_revenue: float = Field(ge=0, le=200)
    initial_debt: float = Field(ge=0)
    interest_rate_pct: float = Field(ge=0, le=100)
    years: int = Field(default=5, ge=1, le=10)

class MarketSimulationInput(BaseModel):
    initial_price: float = Field(gt=0, le=1e12)
    base_demand: float = Field(gt=0, le=1e12)
    base_supply: float = Field(gt=0, le=1e12)
    demand_elasticity: float = Field(ge=0, le=5)
    supply_elasticity: float = Field(ge=0, le=5)
    demand_shock_pct: float = Field(ge=-90, le=300)
    supply_shock_pct: float = Field(ge=-90, le=300)
    adjustment_speed: float = Field(ge=0.01, le=1)
    periods: int = Field(default=6, ge=1, le=24)


class CompanyIntelligenceInput(BaseModel):
    company: str = Field(min_length=1, max_length=160)
    financial_year: str = Field(min_length=1, max_length=20)
    source_url: str = Field(default="", max_length=1000)
    revenue: float = Field(ge=0, le=1e15)
    net_income: float = Field(ge=-1e15, le=1e15)
    equity: float = Field(ge=0, le=1e15)
    debt: float = Field(ge=0, le=1e15)
    cash: float = Field(ge=0, le=1e15)

class EconomicScenarioInput(BaseModel):
    growth_pct: float = Field(ge=-30, le=30)
    inflation_pct: float = Field(ge=0, le=100)
    interest_rate_pct: float = Field(ge=0, le=100)
    currency_shock_pct: float = Field(ge=-80, le=300)
    energy_shock_pct: float = Field(ge=-90, le=500)
    fx_exposure_pct: float = Field(ge=0, le=100)
    energy_exposure_pct: float = Field(ge=0, le=100)

class PsychologyReviewInput(BaseModel):
    decision: str = Field(min_length=1, max_length=1000)
    confidence_pct: float = Field(ge=0, le=100)
    evidence_count: int = Field(ge=0, le=100)
    biases: list[str] = Field(default_factory=list, max_length=7)

class StrategyReviewInput(BaseModel):
    objective: str = Field(min_length=1, max_length=500)
    strengths: list[str] = Field(default_factory=list, max_length=10)
    weaknesses: list[str] = Field(default_factory=list, max_length=10)
    opportunities: list[str] = Field(default_factory=list, max_length=10)
    threats: list[str] = Field(default_factory=list, max_length=10)

class NewsFeedRefreshInput(BaseModel):
    feed_urls: list[str] = Field(min_length=1, max_length=10)

class ResearchDossierInput(BaseModel):
    question: str = Field(min_length=1, max_length=1000)
    sources: list[dict] = Field(default_factory=list, max_length=200)

class IntelligenceInput(BaseModel):
    topic: str = Field(min_length=1, max_length=500)
    context: str = Field(default="", max_length=5000)
    domains: list[str] = Field(min_length=1, max_length=12)

@app.post("/v1/market/data-quality")
def market_data_quality(input: ObservationQualityInput):
    try:
        return assess_observation(observed_date=input.observed_date, source=input.source)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.get("/v1/rules/catalog")
def rules_catalog():
    return {"reviewed_on": "2026-11-28", "rules": RULE_CATALOG,
            "disclaimer": "Règles de contrôle documentaire et de sécurité du produit ; aucune certification juridique."}

@app.get("/v1/rules/sources")
def rules_sources():
    return {"reviewed_on": "2026-11-28", "sources": OFFICIAL_SOURCES,
            "disclaimer": "Catalogue de points d'entrée institutionnels, non exhaustif ; vérifier chaque texte et ses modifications."}

@app.post("/v1/rules/evaluate-observation")
def rules_evaluate_observation(input: ObservationQualityInput):
    return evaluate_observation(input.observed_date, input.source)

@app.post("/v1/rules/review-legal-text")
def rules_review_legal_text(input: LegalReviewInput):
    return review_legal_text(**input.model_dump())

@app.get("/v1/intelligence/domains")
def intelligence_domains():
    return {"domains": [{"id": key, "label": value["label"], "focus": value["focus"]}
                        for key, value in DOMAINS.items()]}

@app.post("/v1/intelligence/analyze")
def intelligence_analyze(input: IntelligenceInput):
    try:
        return analyze_decision(input.topic, input.context, input.domains)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.get("/v1/knowledge/catalog")
def knowledge_catalog():
    return {"kinds": sorted(KNOWLEDGE_KINDS), "domains": sorted(KNOWLEDGE_DOMAINS),
            "principles": ["provenance", "date", "jurisdiction", "distinguish fact from hypothesis"],
            "disclaimer": "Catalogue et contrôles de métadonnées ; aucune vérification automatique de vérité ou de validité juridique."}

@app.post("/v1/knowledge/validate")
def knowledge_validate(input: KnowledgeEntryInput):
    try:
        return validate_entry(input.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.post("/v1/knowledge/search")
def knowledge_search(input: KnowledgeSearchInput):
    return {"results": search_entries(input.entries, input.query, input.domain, input.kind),
            "count": len(search_entries(input.entries, input.query, input.domain, input.kind)),
            "storage": "client_supplied"}

@app.post("/v1/knowledge/relations")
def knowledge_relations(input: KnowledgeRelationsInput):
    return {"relations": find_relations(input.entries, input.entry_id, input.limit),
            "method": "shared_tags_and_domain",
            "disclaimer": "Les liens sont des rapprochements thématiques, pas des preuves de causalité."}

@app.post("/v1/knowledge/graph")
def knowledge_graph(input: KnowledgeGraphInput):
    return build_knowledge_graph(input.entries, input.limit_nodes, input.limit_edges)

@app.post("/v1/simulation/business")
def business_simulation(input: BusinessSimulationInput):
    try:
        return simulate_business(input.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.post("/v1/market/simulate")
def market_simulation(input: MarketSimulationInput):
    try:
        return simulate_market(input.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.post("/v1/decision/evaluate")
def decision_evaluate(input: DecisionInput):
    try:
        return evaluate_scenarios(input.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.post("/v1/research/analyze")
def research_analyze(input: ResearchDossierInput):
    try:
        return analyze_dossier(input.model_dump())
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

@app.post("/v1/company/intelligence")
def company_intelligence_endpoint(input: CompanyIntelligenceInput):
    try:
        return company_intelligence(input.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.post("/v1/economics/scenario")
def economics_scenario_endpoint(input: EconomicScenarioInput):
    try:
        return economic_scenario(input.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.post("/v1/psychology/review")
def psychology_review_endpoint(input: PsychologyReviewInput):
    try:
        return psychology_review(input.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.post("/v1/strategy/review")
def strategy_review_endpoint(input: StrategyReviewInput):
    try:
        return strategy_review(input.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.get("/v1/utp/supervisor")
def utp_supervisor():
    return {
        "runtime": utp_runtime.health(),
        "checks": {"api_process": "operational", "market_data": "not_connected",
                   "trade_execution": False, "external_ai": "not_connected",
                   "persistence": "process_memory_only"},
        "scope": "Ce diagnostic décrit uniquement ce processus Python, pas un appareil distant."
    }

@app.get("/v1/news/sources")
def news_sources():
    return {
        "allowed_feed_domains": sorted(ALLOWED_FEED_DOMAINS),
        "official_source_pages": [
            {"name": "BCEAO", "url": "https://www.bceao.int/fr"},
            {"name": "BRVM - Actualités", "url": "https://www.brvm.org/fr/mediacentre/actualites"},
            {"name": "UMOA-Titres", "url": "https://www.umoatitres.org/"},
            {"name": "AMF-UMOA", "url": "https://www.amf-umoa.org/"},
            {"name": "Banque africaine de développement - répertoire RSS", "url": "https://www.afdb.org/en/rss-feeds"}
        ],
        "recommended_feeds": [
            {
                "name": "BCEAO — flux RSS institutionnel",
                "feed_url": "https://www.bceao.int/rss.xml",
                "source_page": "https://www.bceao.int/fr",
                "verification": "Flux XML consulté ; disponibilité à recontrôler à chaque actualisation."
            }
        ],
        "policy": "Flux HTTPS institutionnels autorisés ; titres, dates et liens uniquement."
    }

@app.post("/v1/news/feeds/refresh")
def news_feeds_refresh(input: NewsFeedRefreshInput):
    return refresh_news_feeds(input.feed_urls)
