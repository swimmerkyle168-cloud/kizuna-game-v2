import json, unittest

class TestColorRetention(unittest.TestCase):
    def test_color_retention(self):
        with open("tools/kizuna-ascii-pipeline/fixtures/frost_golden/expected/DENSE_CRYSTALWARDEN.json") as f:
            spr = json.load(f)["DENSE_CRYSTALWARDEN"]
        g, c = spr["g"], spr["c"]
        active_colors = [c[i] for i, ch in enumerate(g) if ch != " "]
        cyan_blue = sum(1 for hx in active_colors if int(hx[5:7], 16) >= int(hx[1:3], 16))
        bright = sum(1 for hx in active_colors if int(hx[5:7], 16) >= 220)
        self.assertGreater(cyan_blue / len(active_colors), 0.90)
        self.assertGreater(bright, 300)
