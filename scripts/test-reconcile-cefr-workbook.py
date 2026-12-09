import importlib.util
import pathlib
import unittest
spec = importlib.util.spec_from_file_location("reconciliation", pathlib.Path(__file__).with_name("reconcile-cefr-workbook.py"))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
class MetadataTests(unittest.TestCase):
    def test_descriptor_and_placeholders(self):
        self.assertEqual(m.classify("Can do a fictional task."), "descriptor-row-candidate")
        self.assertEqual(m.classify("Shows ability in a fictional situation."), "descriptor-row-candidate")
        self.assertEqual(m.classify("No descriptors available"), "no-descriptor")
        self.assertEqual(m.classify("No descriptors available; see B1"), "no-descriptor-reference")
        self.assertEqual(m.classify("See C1"), "cross-reference-candidate")
        self.assertEqual(m.classify(""), "empty")
    def test_cell_and_bands(self):
        self.assertEqual(m.column("AA10"), "AA")
        self.assertEqual(len(m.BANDS), 10)
        with self.assertRaises(ValueError):
            m.column("invalid")
if __name__ == "__main__":
    unittest.main()
