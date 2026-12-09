import os, sys, unittest
sys.path.insert(0, os.path.abspath("tools/kizuna-ascii-pipeline/scripts"))
import compare_golden_fixture as cgf

class TestFrostGoldenReproduction(unittest.TestCase):
    def test_frost_golden_reproduction(self):
        rep = cgf.run_reproduction("tools/kizuna-ascii-pipeline", "tools/kizuna-ascii-pipeline/out/test_repro")
        self.assertEqual(rep["gate"], "PASS_EXACT", f"Expected PASS_EXACT, got {rep}")
