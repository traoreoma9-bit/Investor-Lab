import unittest
from backend.intelligence_engine import DOMAINS, analyze_decision

class MultidisciplinaryEngineTests(unittest.TestCase):
    def test_domains_cover_major_disciplines(self):
        for key in ("finance", "psychology", "commerce", "technology", "economics", "law", "science", "agriculture", "education", "energy", "infrastructure"):
            self.assertIn(key, DOMAINS)
        self.assertEqual(len(DOMAINS), 15)

    def test_generates_cross_domain_review(self):
        result = analyze_decision("Créer une entreprise", "Application mobile", ["finance", "commerce", "technology"])
        self.assertEqual(result["status"], "framework_generated")
        self.assertEqual(len(result["domains"]), 3)
        self.assertGreaterEqual(len(result["cross_domain_checks"]), 3)

    def test_requires_topic_and_valid_domain(self):
        with self.assertRaises(ValueError):
            analyze_decision(" ", domains=["finance"])
        with self.assertRaises(ValueError):
            analyze_decision("Projet", domains=["unknown"])

if __name__ == "__main__":
    unittest.main()
