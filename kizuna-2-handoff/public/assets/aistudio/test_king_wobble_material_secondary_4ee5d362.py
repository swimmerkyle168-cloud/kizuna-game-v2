import json, unittest

class TestKingWobbleMaterialSecondary(unittest.TestCase):
    def test_king_wobble_material_secondary(self):
        with open("tools/kizuna-ascii-pipeline/fixtures/king_wobble_secondary/expected/wobble-arm-b-sprites-12.json") as f:
            wdata = json.load(f)
        required_keys = [
            "DENSE_WOBBLE_IDENTITY",
            "DENSE_WOBBLE_A03_03_RELEASE_THROW",
            "DENSE_WOBBLE_A03_IMPACT",
            "DENSE_WOBBLE_A07_TOMATO_PROJ_01",
            "DENSE_WOBBLE_A07_PULP_BURST",
            "DENSE_WOBBLE_A07_SPLAT_RESULT",
        ]
        for k in required_keys:
            self.assertIn(k, wdata)
            self.assertEqual(len(wdata[k]["g"]), wdata[k]["w"] * wdata[k]["h"])
