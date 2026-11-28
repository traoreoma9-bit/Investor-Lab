import unittest

from backend.engine import company_metrics, compound_future_value, portfolio_summary, bond_annual_coupon


class FinancialEngineTests(unittest.TestCase):
    def test_company_metrics(self):
        result = company_metrics(price=100, revenue=1000, net_income=100,
                                 equity=500, debt=250, shares=10,
                                 dividend_per_share=5)
        self.assertAlmostEqual(result["net_margin_pct"], 10)
        self.assertAlmostEqual(result["roe_pct"], 20)
        self.assertAlmostEqual(result["per"], 10)
        self.assertAlmostEqual(result["dividend_yield_pct"], 5)

    def test_compound_value(self):
        self.assertAlmostEqual(compound_future_value(1000, 0.01, 2, 100), 1221.1)

    def test_portfolio_summary(self):
        result = portfolio_summary([
            {"quantity": 2, "price": 100, "average_cost": 80},
            {"quantity": 3, "price": 50, "average_cost": 40},
        ])
        self.assertAlmostEqual(result["market_value"], 350)
        self.assertAlmostEqual(result["cost_basis"], 280)
        self.assertAlmostEqual(result["unrealized_gain_loss"], 70)
        expected_hhi = ((200 / 350) ** 2 + (150 / 350) ** 2) * 10000
        self.assertAlmostEqual(result["hhi_0_to_10000"], expected_hhi)
        self.assertAlmostEqual(result["top_three_positions_pct"], 100)
        self.assertGreater(result["effective_position_count"], 1)

    def test_empty_portfolio_has_zero_concentration(self):
        result = portfolio_summary([])
        self.assertEqual(result["hhi_0_to_10000"], 0)
        self.assertEqual(result["effective_position_count"], 0)

    def test_negative_position_rejected(self):
        with self.assertRaises(ValueError):
            portfolio_summary([{"quantity": -1, "price": 10, "average_cost": 10}])

    def test_bond_coupon(self):
        self.assertAlmostEqual(bond_annual_coupon(10000, 6, 3), 1800)


if __name__ == "__main__":
    unittest.main()
