import math
import unittest
from backend.engine import company_metrics, compound_future_value, portfolio_summary, bond_annual_coupon

class EngineTests(unittest.TestCase):
    def test_company_metrics(self):
        result = company_metrics(price=100, revenue=1000, net_income=100,
                                 equity=500, debt=250, shares=10, dividend_per_share=5)
        self.assertAlmostEqual(result["net_margin_pct"], 10)
        self.assertAlmostEqual(result["roe_pct"], 20)
        self.assertAlmostEqual(result["debt_to_equity"], 0.5)
        self.assertAlmostEqual(result["eps"], 10)
        self.assertAlmostEqual(result["per"], 10)
        self.assertAlmostEqual(result["dividend_yield_pct"], 5)

    def test_zero_denominators_are_unavailable(self):
        result = company_metrics(price=0, revenue=0, net_income=10, equity=0,
                                 debt=10, shares=0)
        self.assertIsNone(result["per"])
        self.assertIsNone(result["roe_pct"])

    def test_compound(self):
        self.assertAlmostEqual(compound_future_value(1000, .01, 2, 100), 1221.1)

    def test_portfolio(self):
        result = portfolio_summary([
            {"quantity": 2, "price": 100, "average_cost": 80},
            {"quantity": 3, "price": 50, "average_cost": 40},
        ])
        self.assertEqual(result["market_value"], 350)
        self.assertEqual(result["cost_basis"], 280)
        self.assertEqual(result["unrealized_gain_loss"], 70)

    def test_bond_coupon(self):
        self.assertEqual(bond_annual_coupon(10000, 6, 3), 1800)

    def test_reject_invalid_input(self):
        with self.assertRaises(ValueError):
            compound_future_value(1000, -1, 12)
        with self.assertRaises(ValueError):
            portfolio_summary([{"quantity": -1, "price": 10, "average_cost": 10}])

if __name__ == "__main__":
    unittest.main()
