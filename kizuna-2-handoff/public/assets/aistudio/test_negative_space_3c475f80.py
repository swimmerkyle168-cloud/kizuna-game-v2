import json, unittest

class TestNegativeSpace(unittest.TestCase):
    def test_negative_space(self):
        with open("tools/kizuna-ascii-pipeline/fixtures/frost_golden/expected/DENSE_CRYSTALWARDEN.json") as f:
            spr = json.load(f)["DENSE_CRYSTALWARDEN"]
        w, g = spr["w"], spr["g"]
        non_space = sum(1 for y in range(6, 18) for x in range(82, 94) if g[y*w + x] != " ")
        self.assertLessEqual(non_space, 4)
