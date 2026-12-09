import json, unittest

class TestPureGlyphContract(unittest.TestCase):
    def test_pure_glyph_contract(self):
        with open("tools/kizuna-ascii-pipeline/fixtures/frost_golden/expected/DENSE_CRYSTALWARDEN.json") as f:
            spr = json.load(f)["DENSE_CRYSTALWARDEN"]
        self.assertTrue(spr["meta"]["pureMonospace"])
        self.assertEqual(spr["meta"]["pixelUnderlayAlpha"], 0.0)
        self.assertEqual(spr["meta"]["blurRadius"], 0.0)
        self.assertEqual(spr["meta"]["glowRadius"], 0.0)
        self.assertEqual(spr["meta"]["legacyConstant"], "DENSE_CRYSTALWARDEN")
        self.assertEqual(spr["meta"]["playerName"], "Frost")
