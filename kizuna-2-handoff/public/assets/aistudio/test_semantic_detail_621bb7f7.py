import json, unittest

class TestSemanticDetail(unittest.TestCase):
    def test_semantic_detail(self):
        with open("tools/kizuna-ascii-pipeline/fixtures/frost_golden/expected/DENSE_CRYSTALWARDEN.json") as f:
            spr = json.load(f)["DENSE_CRYSTALWARDEN"]
        with open("tools/kizuna-ascii-pipeline/fixtures/frost_golden/semantic_masks/frost_semantic_masks_v1.json") as f:
            masks = json.load(f)
        w, h, g = spr["w"], spr["h"], spr["g"]
        for rname, rbox in masks["regions"].items():
            cnt = sum(
                1
                for y in range(rbox["y_min"], min(rbox["y_max"] + 1, h))
                for x in range(rbox["x_min"], min(rbox["x_max"] + 1, w))
                if g[y*w + x] != " "
            )
            self.assertGreaterEqual(cnt, 40, f"Semantic region {rname} lacks detail: {cnt}")
