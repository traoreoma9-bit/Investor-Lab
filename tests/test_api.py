"""Smoke tests for the FastAPI adapter.

These tests call the same route functions used by FastAPI without requiring
an external network service or an additional HTTP client dependency.
"""
import unittest

from backend import api


class ApiSmokeTests(unittest.TestCase):
    def test_health_reports_real_market_data_limitation(self):
        result = api.health()
        self.assertEqual(result["status"], "ok")
        self.assertEqual(result["service"], "investor-lab-engine")
        self.assertEqual(result["market_data"], "not_connected")

    def test_expected_api_routes_are_registered(self):
        routes = {
            (method, route.path)
            for route in api.app.routes
            for method in (getattr(route, "methods", None) or set())
        }
        expected = {
            ("GET", "/health"),
            ("GET", "/v1/utp/health"),
            ("GET", "/v1/utp/supervisor"),
            ("GET", "/v1/news/sources"),
            ("POST", "/v1/news/feeds/refresh"),
            ("POST", "/v1/company/metrics"),
            ("POST", "/v1/portfolio/summary"),
            ("POST", "/v1/compound"),
            ("POST", "/v1/bond/coupon"),
            ("POST", "/v1/decision/evaluate"),
            ("POST", "/v1/research/analyze"),
            ("POST", "/v1/market/simulate"),
        }
        self.assertTrue(expected.issubset(routes), expected - routes)

    def test_openapi_schema_is_generated(self):
        schema = api.app.openapi()
        self.assertEqual(schema["info"]["title"], "Investor Lab Engine")
        self.assertIn("/health", schema["paths"])
        self.assertIn("/v1/news/feeds/refresh", schema["paths"])

    def test_company_metrics_endpoint(self):
        result = api.company(api.CompanyInput(
            price=100, revenue=1000, net_income=100,
            equity=500, debt=250, shares=10,
            dividend_per_share=5,
        ))
        self.assertAlmostEqual(result["net_margin_pct"], 10)
        self.assertAlmostEqual(result["roe_pct"], 20)
        self.assertAlmostEqual(result["per"], 10)

    def test_portfolio_endpoint(self):
        result = api.portfolio(api.PortfolioInput(positions=[
            api.Position(quantity=2, price=100, average_cost=80),
            api.Position(quantity=3, price=50, average_cost=40),
        ]))
        self.assertEqual(result["market_value"], 350)
        self.assertEqual(result["cost_basis"], 280)
        self.assertEqual(result["unrealized_gain_loss"], 70)

    def test_compound_and_bond_endpoints(self):
        compound = api.compound(api.CompoundInput(
            principal=1000, monthly_rate=0.01, months=2,
            monthly_contribution=100,
        ))
        self.assertAlmostEqual(compound["future_value"], 1221.1)
        self.assertEqual(compound["status"], "hypothetical")

        coupon = api.bond(api.BondInput(
            nominal=10000, annual_coupon_rate_pct=6, quantity=3,
        ))
        self.assertEqual(coupon["annual_gross_coupon"], 1800)
        self.assertEqual(coupon["status"], "simplified_estimate")

    def test_news_catalog_does_not_claim_market_quotes(self):
        result = api.news_sources()
        self.assertIn("https://www.bceao.int/rss.xml", [
            item["feed_url"] for item in result["recommended_feeds"]
        ])
        self.assertIn("titres, dates et liens", result["policy"].lower())

    def test_supervisor_exposes_unconnected_services(self):
        result = api.utp_supervisor()
        checks = result["checks"]
        self.assertEqual(checks["market_data"], "not_connected")
        self.assertEqual(checks["external_ai"], "not_connected")
        self.assertFalse(checks["trade_execution"])


if __name__ == "__main__":
    unittest.main()
