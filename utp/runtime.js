(() => {
  "use strict";
  const startedAt = new Date().toISOString();
  const modules = new Map();
  const listeners = new Map();
  const logs = [];
  const MAX_LOGS = 100;

  function log(level, module, message, details = null) {
    const entry = { at: new Date().toISOString(), level, module, message, details };
    logs.push(entry);
    if (logs.length > MAX_LOGS) logs.shift();
    window.dispatchEvent(new CustomEvent("utp:log", { detail: entry }));
    return entry;
  }

  function register(name, descriptor = {}) {
    if (!/^[a-z][a-z0-9._-]{1,39}$/.test(name)) throw new Error("Nom de module UTP invalide.");
    modules.set(name, {
      name,
      version: descriptor.version || "0.1.0",
      description: descriptor.description || "Module sans description",
      status: "ready",
      registeredAt: new Date().toISOString()
    });
    log("info", name, "Module enregistré");
    emit("module.registered", { name });
    return modules.get(name);
  }

  function on(topic, handler) {
    if (typeof handler !== "function") throw new TypeError("Le gestionnaire doit être une fonction.");
    if (!listeners.has(topic)) listeners.set(topic, new Set());
    listeners.get(topic).add(handler);
    return () => listeners.get(topic)?.delete(handler);
  }

  function emit(topic, payload = {}) {
    const event = { topic, payload, at: new Date().toISOString(), source: "investor-lab" };
    for (const handler of listeners.get(topic) || []) {
      try { handler(event); } catch (error) { log("error", "event-bus", String(error)); }
    }
    window.dispatchEvent(new CustomEvent("utp:event", { detail: event }));
    return event;
  }

  function health() {
    return {
      name: "UTP / Investor Lab Runtime",
      status: "operational",
      startedAt,
      uptimeSeconds: Math.max(0, Math.floor((Date.now() - Date.parse(startedAt)) / 1000)),
      moduleCount: modules.size,
      eventTopics: listeners.size,
      modules: Array.from(modules.values()),
      recentLogs: logs.slice(-12).reverse()
    };
  }

  register("interface", { description: "Interface web et navigation" });
  register("portfolio", { description: "Portefeuille virtuel et suivi des positions" });
  register("research", { description: "Analyse fondamentale, veille et thèses" });
  register("research-core", { description: "Dossiers documentés, provenance et éléments contradictoires" });
  register("decision-core", { description: "Comparaison multi-critères, pondération transparente et contrôle des données manquantes" });
  register("simulation-core", { description: "Simulation d’entreprise déterministe, hypothèses explicites et limites documentées" });
  register("market-simulation", { description: "Modèle stylisé offre-demande, chocs et élasticités ; aucune cotation réelle" });
  register("market-radar", { description: "Classement exploratoire BRVM Prestige, données publiques différées et rapprochement des actualités" });
  register("valuation-scenarios", { description: "Scénarios de valeur conditionnels à hypothèses explicites, sans prévision garantie" });
  register("company-intelligence", { description: "Ratios issus des données saisies, source non authentifiée" });
  register("news-feed-engine", { description: "Lecture à la demande des titres RSS/Atom institutionnels via backend autorisé" });
  register("economic-engine", { description: "Indice de stress macroéconomique déterministe fondé sur les hypothèses utilisateur" });
  register("psychology-engine", { description: "Grille éducative de réflexion sur les biais, sans diagnostic clinique" });
  register("strategy-engine", { description: "Analyse SWOT qualitative et pistes de revue stratégique" });
  register("utp-supervisor", { description: "État du runtime navigateur, modules, événements et journaux locaux" });
  register("multidisciplinary-intelligence", { description: "Analyse croisée finance, psychologie, commerce, technologie et sciences" });
  register("knowledge-core", { description: "Base locale, provenance des sources et relations thématiques" });
  register("knowledge-graph", { description: "Visualisation navigable des liens thématiques entre connaissances" });
  register("data-quality", { description: "Contrôle de récence et présence des références" });
  register("risk-engine", { description: "Concentration et simulations de portefeuille" });
  register("calculators", { description: "Calculateurs pédagogiques" });
  register("python-engine", { description: "Moteur Python facultatif via API locale ou distante sécurisée" });
  register("c-finance-core", { description: "Bibliothèque C appelée par le moteur Python lorsqu'elle est compilée" });
  register("android-bridge", { description: "Fonctions natives Android via Capacitor" });

  window.InvestorLabUTP = Object.freeze({ register, on, emit, health, log });
  document.addEventListener("DOMContentLoaded", () => {
    const refresh = document.getElementById("utpRefresh");
    const status = document.getElementById("utpStatus");
    const moduleList = document.getElementById("utpModules");
    const logList = document.getElementById("utpLogs");
    const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    function render() {
      const snapshot = health();
      if (status) status.textContent = snapshot.status === "operational" ? "Noyau actif · " + snapshot.moduleCount + " modules déclarés · " + snapshot.uptimeSeconds + " s" : "État indisponible";
      if (moduleList) moduleList.innerHTML = snapshot.modules.map(m => '<li><b>' + escapeHtml(m.name) + '</b> — ' + escapeHtml(m.description) + ' <small>(' + escapeHtml(m.status) + ')</small></li>').join("");
      if (logList) logList.innerHTML = snapshot.recentLogs.map(l => '<li><small>' + escapeHtml(new Date(l.at).toLocaleTimeString("fr-FR")) + '</small> · ' + escapeHtml(l.module) + ' — ' + escapeHtml(l.message) + '</li>').join("") || "<li>Aucun événement.</li>";
    }
    refresh?.addEventListener("click", () => { log("info", "supervisor", "Diagnostic manuel demandé"); render(); });
    window.addEventListener("utp:log", render);
    render();
  });
})();