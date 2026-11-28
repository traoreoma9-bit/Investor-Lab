import unittest
from backend.news_core import validate_feed_url, parse_feed_bytes

class NewsCoreTests(unittest.TestCase):
    def test_allowlisted_https(self):
        self.assertEqual(validate_feed_url("https://www.bceao.int/rss.xml"),"https://www.bceao.int/rss.xml")
    def test_reject_http_and_foreign_domains(self):
        for url in ("http://www.bceao.int/feed","https://bceao.int.attacker.example/feed","https://user:pass@www.bceao.int/feed","https://www.bceao.int:8443/feed"):
            with self.subTest(url=url), self.assertRaises(ValueError): validate_feed_url(url)
    def test_rss_returns_headlines_not_article_body(self):
        xml=b"""<rss version="2.0"><channel><title>BCEAO</title><item><title>Bulletin</title><link>https://www.bceao.int/bulletin</link><pubDate>Fri, 27 Nov 2026 10:00:00 GMT</pubDate><description>Body is excluded</description></item></channel></rss>"""
        item=parse_feed_bytes(xml,"https://www.bceao.int/rss.xml")["items"][0]
        self.assertEqual(item["title"],"Bulletin")
        self.assertNotIn("description",item)
        self.assertEqual(item["published_at"],"2026-11-27T10:00:00+00:00")
    def test_atom(self):
        xml=b"""<feed xmlns="http://www.w3.org/2005/Atom"><title>Institution</title><entry><title>Bulletin</title><link href="https://www.bceao.int/bulletin"/><updated>2026-11-27T10:00:00Z</updated></entry></feed>"""
        self.assertEqual(parse_feed_bytes(xml,"https://www.bceao.int/atom.xml")["items"][0]["url"],"https://www.bceao.int/bulletin")
    def test_malformed_xml(self):
        with self.assertRaises(ValueError): parse_feed_bytes(b"<rss>","https://www.bceao.int/rss.xml")

if __name__=="__main__": unittest.main()
