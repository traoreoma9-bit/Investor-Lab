import unittest
from backend.decision_core import evaluate_scenarios


class DecisionCoreTests(unittest.TestCase):
    def setUp(self):
        self.payload = {
            "criteria": [
                {"id": "cost", "label": "Coût", "weight": 2, "direction": "lower"},
                {"id": "impact", "label": "Impact", "weight": 3, "direction": "higher"},
            ],
            "alternatives": [
                {"id": "a", "label": "Option A", "values": {"cost": 10, "impact": 96}},
                {"id": "b", "label": "Option B", "values": {"cost": 20, "impact": 100}},
            ],
        }

    def test_normalizes_and_ranks_with_direction_and_weight(self):
        result = evaluate_scenarios(self.payload)
        self.assertEqual(result["ranked_ids"], ["b", "a"])
        self.assertEqual(next(x for x in result["results"] if x["id"] == "a")["score"], 40.0)
        self.assertEqual(next(x for x in result["results"] if x["id"] == "b")["score"], 60.0)

    def test_missing_values_reduce_coverage_and_can_block_ranking(self):
        data = {
            "criteria": self.payload["criteria"],
            "alternatives": [
                {"id": "a", "label": "A", "values": {"cost": 10}},
                {"id": "b", "label": "B", "values": {"cost": 20, "impact": 90}},
            ],
            "minimum_coverage": 0.6,
        }
        result = evaluate_scenarios(data)
        a = next(x for x in result["results"] if x["id"] == "a")
        self.assertEqual(a["status"], "insufficient_data")
        self.assertIsNone(a["rank"])
        self.assertEqual(result["ranked_ids"], ["b"])

    def test_rejects_duplicate_criteria_and_invalid_weights(self):
        data = dict(self.payload)
        data["criteria"] = [self.payload["criteria"][0], self.payload["criteria"][0]]
        with self.assertRaises(ValueError):
            evaluate_scenarios(data)
        data = dict(self.payload)
        data["criteria"] = [{"id": "x", "label": "X", "weight": 0}]
        with self.assertRaises(ValueError):
            evaluate_scenarios(data)

    def test_rejects_non_finite_and_unknown_values(self):
        data = {
            "criteria": [{"id": "x", "label": "X", "weight": 1}],
            "alternatives": [
                {"id": "a", "label": "A", "values": {"x": float("inf")}},
                {"id": "b", "label": "B", "values": {"x": 2}},
            ],
        }
        with self.assertRaises(ValueError):
            evaluate_scenarios(data)

    def test_requires_two_alternatives(self):
        with self.assertRaises(ValueError):
            evaluate_scenarios({"criteria": self.payload["criteria"], "alternatives": self.payload["alternatives"][:1]})


if __name__ == "__main__":
    unittest.main()
