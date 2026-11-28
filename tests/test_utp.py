import unittest
from utp.runtime import UTPRuntime, create_investor_lab_runtime


class UTPRuntimeTests(unittest.TestCase):
    def test_default_modules_registered(self):
        runtime = create_investor_lab_runtime()
        self.assertGreaterEqual(runtime.health()["module_count"], 6)
        self.assertEqual(runtime.health()["status"], "operational")

    def test_event_bus_delivers_payload(self):
        runtime = UTPRuntime()
        received = []
        runtime.subscribe("sample", received.append)
        event = runtime.emit("sample", {"value": 42})
        self.assertEqual(received[0]["payload"]["value"], 42)
        self.assertEqual(event["topic"], "sample")

    def test_bad_subscriber_does_not_break_others(self):
        runtime = UTPRuntime()
        received = []
        runtime.subscribe("sample", lambda _: (_ for _ in ()).throw(RuntimeError("boom")))
        runtime.subscribe("sample", received.append)
        runtime.emit("sample")
        self.assertEqual(len(received), 1)
        self.assertTrue(any(x["level"] == "error" for x in runtime.logs))

    def test_module_status_validation(self):
        runtime = UTPRuntime()
        runtime.register("test-module")
        runtime.set_status("test-module", "busy")
        self.assertEqual(runtime.modules["test-module"].status, "busy")
        with self.assertRaises(ValueError):
            runtime.set_status("test-module", "unknown")

    def test_duplicate_module_rejected(self):
        runtime = UTPRuntime()
        runtime.register("same")
        with self.assertRaises(ValueError):
            runtime.register("same")


class DataQualityTests(unittest.TestCase):
    def test_recent_https_source_scores_higher_than_old_missing_source(self):
        from datetime import date
        from backend.data_quality import assess_observation
        today = date(2026, 11, 28)
        recent = assess_observation(observed_date="2026-11-27", source="https://example.org/report", today=today)
        old = assess_observation(observed_date="2025-01-01", source="", today=today)
        self.assertGreater(recent["score"], old["score"])
        self.assertEqual(recent["label"], "recent_sourced_reference")

    def test_future_date_is_flagged(self):
        from datetime import date
        from backend.data_quality import assess_observation
        result = assess_observation(observed_date="2026-12-01", source="source", today=date(2026, 11, 28))
        self.assertEqual(result["score"], 0)
        self.assertEqual(result["label"], "date_future")

    def test_invalid_date_rejected(self):
        from backend.data_quality import assess_observation
        with self.assertRaises(ValueError):
            assess_observation(observed_date="not-a-date", source="source")


if __name__ == "__main__":
    unittest.main()
