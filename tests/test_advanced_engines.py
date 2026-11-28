import unittest
from backend.advanced_engines import company_intelligence, economic_scenario, psychology_review, strategy_review

class AdvancedEnginesTests(unittest.TestCase):
    def test_company_ratios_and_unverified_source(self):
        r=company_intelligence({"company":"A","financial_year":"2025","source_url":"https://example.org/report","revenue":1000,"net_income":100,"equity":500,"debt":600,"cash":50})
        self.assertEqual(r["metrics"]["net_margin_pct"],10)
        self.assertEqual(r["metrics"]["debt_to_equity"],1.2)
        self.assertFalse(r["provenance"]["verified"])
    def test_company_rejects_nan(self):
        with self.assertRaises(ValueError):
            company_intelligence({"company":"A","financial_year":"2025","source_url":"","revenue":float("nan"),"net_income":1,"equity":1,"debt":0,"cash":0})
    def test_economic_stress_components(self):
        r=economic_scenario({"growth_pct":-2,"inflation_pct":5,"interest_rate_pct":4,"currency_shock_pct":10,"energy_shock_pct":20,"fx_exposure_pct":50,"energy_exposure_pct":25})
        self.assertAlmostEqual(r["stress_index"],sum(r["components"].values()),places=3)
    def test_psychology_reflection_score(self):
        r=psychology_review({"decision":"Choisir un projet","confidence_pct":90,"evidence_count":1,"biases":["confirmation","overconfidence"]})
        self.assertEqual(r["review_risk_score"],39)
    def test_psychology_rejects_unknown_bias(self):
        with self.assertRaises(ValueError):
            psychology_review({"decision":"X","confidence_pct":50,"evidence_count":5,"biases":["unknown"]})
    def test_strategy_swot_actions(self):
        r=strategy_review({"objective":"Lancer un service","strengths":["équipe"],"weaknesses":["budget"],"opportunities":["besoin"],"threats":["concurrence"]})
        self.assertEqual(len(r["review_actions"]),4)
        self.assertEqual(r["coverage"]["strengths"],1)

if __name__=="__main__": unittest.main()
