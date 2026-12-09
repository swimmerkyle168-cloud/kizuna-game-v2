import hashlib, json, unittest

class TestFontContract(unittest.TestCase):
    def test_font_contract(self):
        with open("tools/kizuna-ascii-pipeline/config/font_contract_v1.json") as f:
            fc = json.load(f)
        with open(fc["fontFile"], "rb") as ff:
            h = hashlib.sha256(ff.read()).hexdigest()
        self.assertEqual(h, fc["fontSha256"])
        self.assertEqual(fc["fullBossCellWidthPx"], 9)
        self.assertEqual(fc["fullBossCellHeightPx"], 15)
