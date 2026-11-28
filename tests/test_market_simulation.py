import unittest
from backend.market_simulation import simulate_market


class MarketSimulationTests(unittest.TestCase):
    def setUp(self):
        self.payload = {
            "initial_price": 100, "base_demand": 1000, "base_supply": 800,
            "demand_elasticity": 1, "supply_elasticity": 1,
            "demand_shock_pct": 0, "supply_shock_pct": 0,
            "adjustment_speed": 0.2, "periods": 4,
        }

    def test_excess_demand_pushes_price_up(self):
        result = simulate_market(self.payload)
        self.assertGreater(result["next_period_price"], self.payload["initial_price"])
        self.assertGreater(result["periods"][0]["shortage"], 0)

    def test_supply_shock_reduces_shortage(self):
        base = simulate_market(self.payload)
        shocked = simulate_market(dict(self.payload, supply_shock_pct=40))
        self.assertLess(shocked["periods"][0]["shortage"], base["periods"][0]["shortage"])

    def test_demand_shock_increases_shortage(self):
        base = simulate_market(self.payload)
        shocked = simulate_market(dict(self.payload, demand_shock_pct=30))
        self.assertGreater(shocked["periods"][0]["shortage"], base["periods"][0]["shortage"])

    def test_rejects_invalid_inputs(self):
        for changes in (
            {"initial_price": 0}, {"demand_shock_pct": -100},
            {"adjustment_speed": 1.1}, {"periods": 25},
            {"base_supply": float("inf")},
        ):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                simulate_market(dict(self.payload, **changes))


if __name__ == "__main__":
    unittest.main()
