import unittest
from datetime import date
from backend.knowledge_core import validate_entry, search_entries, find_relations, build_knowledge_graph

class KnowledgeCoreTests(unittest.TestCase):
    def base(self, **changes):
        item = {"id":"k1","kind":"fact","domain":"finance","title":"Inflation annuelle",
                "content":"Exemple pédagogique sur l'inflation.","source_name":"Institut exemple",
                "source_url":"https://example.org/data","source_date":"2026-11-20",
                "jurisdiction":"UEMOA","tags":["inflation","macro"]}
        item.update(changes)
        return item

    def test_fact_requires_provenance(self):
        with self.assertRaises(ValueError):
            validate_entry(self.base(source_url=""))

    def test_rule_requires_jurisdiction(self):
        with self.assertRaises(ValueError):
            validate_entry(self.base(kind="rule", jurisdiction=""))
        with self.assertRaises(ValueError):
            validate_entry(self.base(kind="rule", source_name="", source_url="", source_date=""))

    def test_rejects_http_and_future_date(self):
        with self.assertRaises(ValueError):
            validate_entry(self.base(source_url="http://example.org"))
        with self.assertRaises(ValueError):
            validate_entry(self.base(source_date="2027-01-01"), today=date(2026, 11, 28))

    def test_normalizes_tags_and_scores_metadata_only(self):
        result = validate_entry(self.base(tags=["Inflation", "macro", "inflation"]), today=date(2026,11,28))
        self.assertEqual(result["tags"], ["inflation", "macro"])
        self.assertEqual(result["metadata_completeness"], 100)
        self.assertIn("ne vérifie ni la véracité", result["quality_note"])


    def test_graph_builds_cross_domain_edges_and_respects_limits(self):
        entries = [
            {"id":"a","domain":"finance","kind":"fact","title":"Taux","tags":["banque","taux"],"source_date":"2026-11-20"},
            {"id":"b","domain":"economics","kind":"definition","title":"Monnaie","tags":["banque","taux"],"source_date":"2026-11-21"},
            {"id":"c","domain":"law","kind":"rule","title":"Réglementation","tags":["droit"],"source_date":"2026-11-22"},
        ]
        graph = build_knowledge_graph(entries, limit_nodes=2, limit_edges=1)
        self.assertEqual(graph["node_count"], 2)
        self.assertEqual(graph["edge_count"], 1)
        self.assertEqual(graph["edges"][0]["source"], "b")
        self.assertEqual(graph["edges"][0]["target"], "a")
        self.assertEqual(graph["truncated_nodes"], 1)
        self.assertIn("ne prouvent ni causalité", graph["disclaimer"])

    def test_search_and_cross_domain_relations(self):
        entries = [
            {"id":"a","domain":"finance","kind":"fact","title":"Taux","content":"taux directeur","tags":["taux","banque"],"source_date":"2026-11-20"},
            {"id":"b","domain":"economics","kind":"definition","title":"Politique monétaire","content":"taux","tags":["taux","banque"],"source_date":"2026-11-21"},
            {"id":"c","domain":"law","kind":"rule","title":"Texte","content":"autre","tags":["droit"],"source_date":"2026-11-22"},
        ]
        self.assertEqual(len(search_entries(entries, "taux")), 2)
        links = find_relations(entries, "a")
        self.assertEqual(links[0]["entry"]["id"], "b")
        self.assertEqual(links[0]["shared_tags"], ["banque", "taux"])

if __name__ == "__main__":
    unittest.main()
