import unittest
from datetime import date
from backend.rules_engine import evaluate_observation, review_legal_text, OFFICIAL_SOURCES, RULE_CATALOG

class RulesEngineTests(unittest.TestCase):
    def test_catalog_has_official_reference_links(self):
        self.assertGreaterEqual(len(OFFICIAL_SOURCES), 4)
        self.assertTrue(all(item["url"].startswith("https://") for item in OFFICIAL_SOURCES))
        self.assertGreaterEqual(len(RULE_CATALOG), 5)

    def test_future_or_invalid_observation_is_blocked(self):
        result = evaluate_observation("2026-12-01", "https://example.org", today=date(2026, 11, 28))
        self.assertEqual(result["status"], "blocked")
        self.assertTrue(any(x["rule_id"] == "IL-DATA-002" and x["status"] == "blocked" for x in result["findings"]))

    def test_missing_source_is_blocked(self):
        result = evaluate_observation("2026-11-27", "", today=date(2026, 11, 28))
        self.assertEqual(result["status"], "blocked")
        self.assertTrue(any(x["rule_id"] == "IL-DATA-001" and x["status"] == "blocked" for x in result["findings"]))

    def test_valid_observation_still_requires_source_review(self):
        result = evaluate_observation("2026-11-27", "https://example.org/report", today=date(2026, 11, 28))
        self.assertEqual(result["status"], "review_required")
        self.assertTrue(any(x["status"] == "review" for x in result["findings"]))

    def test_legal_review_is_never_legal_approval(self):
        result = review_legal_text(jurisdiction="UMOA", publication_date="2025-01-01",
            effective_date="2025-02-01", official_source="https://example.org/text",
            current_version_checked=True, scope_defined=True)
        self.assertEqual(result["status"], "review_required")
        self.assertIn("ne détermine pas", result["disclaimer"])

if __name__ == "__main__":
    unittest.main()
