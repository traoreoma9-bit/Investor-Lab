"""Small, testable UTP orchestration kernel for Investor Lab.

This is an embedded application runtime, not a distributed autonomous network.
It deliberately does not fetch market data or execute financial transactions.
"""
from __future__ import annotations

from dataclasses import dataclass, asdict
from datetime import datetime, timezone
from collections import defaultdict, deque
from typing import Callable, Any


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


@dataclass
class Module:
    name: str
    version: str = "0.1.0"
    description: str = ""
    status: str = "ready"
    registered_at: str = ""


class UTPRuntime:
    def __init__(self, log_limit: int = 100):
        if log_limit < 1:
            raise ValueError("log_limit must be positive")
        self.started_at = utc_now()
        self.modules: dict[str, Module] = {}
        self.listeners: dict[str, list[Callable[[dict[str, Any]], None]]] = defaultdict(list)
        self.logs: deque[dict[str, Any]] = deque(maxlen=log_limit)
        self.emit("runtime.started", {"service": "investor-lab"})

    def register(self, name: str, *, version: str = "0.1.0",
                 description: str = "") -> Module:
        if not isinstance(name, str) or not name or len(name) > 40:
            raise ValueError("invalid module name")
        if name in self.modules:
            raise ValueError(f"module already registered: {name}")
        module = Module(name, version, description, "ready", utc_now())
        self.modules[name] = module
        self.log("info", name, "Module registered")
        self.emit("module.registered", {"name": name})
        return module

    def set_status(self, name: str, status: str) -> None:
        if name not in self.modules:
            raise KeyError(name)
        if status not in {"ready", "busy", "degraded", "stopped", "error"}:
            raise ValueError("unsupported module status")
        self.modules[name].status = status
        self.log("info", name, f"Status changed to {status}")
        self.emit("module.status", {"name": name, "status": status})

    def subscribe(self, topic: str, handler: Callable[[dict[str, Any]], None]) -> None:
        if not topic or not callable(handler):
            raise ValueError("topic and callable handler are required")
        self.listeners[topic].append(handler)

    def emit(self, topic: str, payload: dict[str, Any] | None = None) -> dict[str, Any]:
        event = {"topic": topic, "payload": payload or {}, "at": utc_now()}
        for handler in tuple(self.listeners.get(topic, ())):
            try:
                handler(event)
            except Exception as exc:  # keep one faulty subscriber from stopping others
                self.log("error", "event-bus", str(exc))
        self.log("debug", "event-bus", f"Event: {topic}")
        return event

    def log(self, level: str, module: str, message: str) -> dict[str, Any]:
        entry = {"at": utc_now(), "level": level, "module": module, "message": message}
        self.logs.append(entry)
        return entry

    def health(self) -> dict[str, Any]:
        statuses = [m.status for m in self.modules.values()]
        overall = "degraded" if any(s in {"degraded", "error"} for s in statuses) else "operational"
        return {
            "name": "UTP / Investor Lab",
            "status": overall,
            "started_at": self.started_at,
            "module_count": len(self.modules),
            "modules": [asdict(m) for m in self.modules.values()],
            "recent_logs": list(self.logs)[-12:],
            "market_data": "not_connected",
            "trade_execution": False,
        }


def create_investor_lab_runtime() -> UTPRuntime:
    runtime = UTPRuntime()
    for name, description in (
        ("portfolio", "Virtual portfolio"),
        ("research", "Fundamental analysis and research"),
        ("research-core", "Structured research dossiers, source provenance and declared counterevidence"),
        ("decision-core", "Transparent weighted multi-criteria scenario comparison with coverage checks"),
        ("simulation-core", "Deterministic educational business scenarios with explicit assumptions and limitations"),
        ("market-simulation", "Stylized supply-demand model with explicit shocks and elasticities; no live prices"),
        ("company-intelligence", "User-supplied financial statement ratios and review flags"),
        ("economic-engine", "Deterministic macroeconomic stress indicator from user assumptions"),
        ("psychology-engine", "Non-clinical cognitive-bias reflection checklist"),
        ("strategy-engine", "Qualitative SWOT review and action prompts"),
        ("utp-supervisor", "Process-local module health, events and diagnostic logs"),
        ("multidisciplinary-intelligence", "Cross-domain decision frameworks: finance, psychology, commerce, technology and sciences"),
        ("knowledge-core", "Local knowledge records with provenance, metadata checks and thematic links"),
        ("knowledge-graph", "Bounded graph of thematic associations across knowledge records"),
        ("market-watch", "Sourced observations and news"),
        ("data-quality", "Transparent recency and source-reference checks"),
        ("risk-engine", "HHI, top-three concentration and scenario diagnostics"),
        ("python-engine", "Auditable financial calculations"),
        ("c-finance-core", "Optional optimized numerical routines"),
        ("android-bridge", "Capacitor native Android adapter"),
    ):
        runtime.register(name, description=description)
    return runtime
