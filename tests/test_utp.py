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


if __name__ == "__main__":
    unittest.main()
