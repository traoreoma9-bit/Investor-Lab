import unittest
from backend.simulation_core import simulate_business


class SimulationCoreTests(unittest.TestCase):
    def setUp(self):
        self.payload = {
            "initial_revenue": 1000000,
            "operating_margin_pct": 20,
            "annual_growth_pct": 10,
            "tax_rate_pct": 25,
            "capex_pct_revenue": 5,
            "initial_debt": 200000,
            "interest_rate_pct": 10,
            "years": 2,
        }

    def test_projects_two_years_and_exposes_assumptions(self):
        result = simulate_business(self.payload)
        self.assertEqual(len(result["years"]), 2)
        self.assertEqual(result["years"][0]["revenue"], 1100000)
        self.assertEqual(result["years"][0]["interest_cost"], 20000)
        self.assertEqual(result["assumptions"]["years"], 2)
        self.assertTrue(result["limitations"])

    def test_negative_growth_and_loss_are_supported(self):
        data = dict(self.payload, annual_growth_pct=-100, operating_margin_pct=-10)
        result = simulate_business(data)
        self.assertEqual(result["years"][0]["revenue"], 0)
        self.assertLess(result["years"][0]["net_result"], 0)

    def test_rejects_invalid_rates_and_horizon(self):
        for changes in (
            {"tax_rate_pct": 101},
            {"annual_growth_pct": -101},
            {"years": 11},
            {"initial_debt": -1},
            {"interest_rate_pct": float("inf")},
        ):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                simulate_business(dict(self.payload, **changes))

    def test_zero_tax_on_negative_taxable_profit(self):
        data = dict(self.payload, operating_margin_pct=-20)
        result = simulate_business(data)
        self.assertEqual(result["years"][0]["tax_cost"], 0)


if __name__ == "__main__":
    unittest.main()
