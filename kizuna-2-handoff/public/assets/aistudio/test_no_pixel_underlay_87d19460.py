import json, unittest
import numpy as np
from PIL import Image

class TestNoPixelUnderlay(unittest.TestCase):
    def test_no_pixel_underlay(self):
        img = Image.open("tools/kizuna-ascii-pipeline/fixtures/frost_golden/expected/frost_full_128x74.png").convert("RGB")
        with open("tools/kizuna-ascii-pipeline/fixtures/frost_golden/expected/DENSE_CRYSTALWARDEN.json") as f:
            spr = json.load(f)["DENSE_CRYSTALWARDEN"]
        arr = np.array(img)
        bg = np.array([9, 13, 18])
        cw, ch = spr["meta"]["cellW"], spr["meta"]["cellH"]
        w, h, g = spr["w"], spr["h"], spr["g"]
        # Check interior [1:ch-1, 1:cw-1] of every empty (' ') cell and verify zero background underlay
        for y in range(h):
            for x in range(w):
                if g[y*w + x] == " ":
                    patch = arr[y*ch+1:(y+1)*ch-1, x*cw+1:(x+1)*cw-1]
                    self.assertTrue(np.all(patch == bg), f"Underlay bleed detected in empty cell ({x},{y})")
        self.assertEqual(spr["meta"]["pixelUnderlayAlpha"], 0.0)
