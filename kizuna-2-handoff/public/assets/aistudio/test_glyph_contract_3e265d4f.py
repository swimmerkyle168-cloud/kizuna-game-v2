import json, unittest

class TestGlyphContract(unittest.TestCase):
    def test_glyph_contract(self):
        with open("tools/kizuna-ascii-pipeline/config/glyph_bank_v1.json") as f:
            gb = json.load(f)
        allowed = set(gb["completeAllowedSet"])
        with open("tools/kizuna-ascii-pipeline/fixtures/frost_golden/expected/DENSE_CRYSTALWARDEN.json") as f:
            g = json.load(f)["DENSE_CRYSTALWARDEN"]["g"]
        used = set(g)
        self.assertTrue(used.issubset(allowed), f"Disallowed glyphs: {used - allowed}")
        self.assertGreaterEqual(len(used - {" "}), 10)
