import unittest
from datetime import date
from backend.research_core import analyze_dossier

class ResearchCoreTests(unittest.TestCase):
    def test_detects_mixed_declared_evidence(self):
        result = analyze_dossier({
            "question": "La mesure a-t-elle un effet ?",
            "sources": [
                {"title":"Etude A","url":"https://example.org/a","source_type":"academic","publication_date":"2026-10-01","stance":"supports"},
                {"title":"Rapport B","url":"https://example.net/b","source_type":"official","publication_date":"2026-10-02","stance":"contradicts"},
            ],
        }, today=date(2026, 11, 28))
        self.assertEqual(result["evidence_status"], "mixed_evidence")
        self.assertEqual(result["distinct_hosts"], 2)
        self.assertEqual(result["metadata_status"], "metadata_complete")

    def test_flags_missing_or_invalid_provenance(self):
        result = analyze_dossier({
            "question": "Question",
            "sources": [{"title":"Source","url":"http://example.org","source_type":"other","publication_date":"2027-01-01","stance":"context"}],
        }, today=date(2026, 11, 28))
        self.assertEqual(result["metadata_status"], "metadata_incomplete")
        self.assertIn("URL HTTPS", result["incomplete_sources"][0]["missing"])
        self.assertIn("date future", result["incomplete_sources"][0]["missing"])

    def test_requires_question_and_valid_stance(self):
        with self.assertRaises(ValueError):
            analyze_dossier({"question":"", "sources":[]})
        with self.assertRaises(ValueError):
            analyze_dossier({"question":"Q", "sources":[{"stance":"maybe"}]})

    def test_no_sources_means_insufficient_evidence(self):
        result = analyze_dossier({"question":"Q", "sources":[]})
        self.assertEqual(result["evidence_status"], "insufficient_evidence")
        self.assertEqual(result["metadata_status"], "no_sources")

if __name__ == "__main__":
    unittest.main()
