import json, unittest

class TestGridGeometry(unittest.TestCase):
    def test_grid_geometry(self):
        with open("tools/kizuna-ascii-pipeline/fixtures/frost_golden/expected/DENSE_CRYSTALWARDEN.json") as f:
            spr = json.load(f)["DENSE_CRYSTALWARDEN"]
        self.assertEqual(spr["w"], 128)
        self.assertEqual(spr["h"], 74)
        self.assertEqual(len(spr["g"]), 128 * 74)
        self.assertEqual(len(spr["c"]), 128 * 74)
