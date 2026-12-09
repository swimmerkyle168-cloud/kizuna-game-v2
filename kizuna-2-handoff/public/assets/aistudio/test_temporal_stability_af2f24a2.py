import os, sys, unittest
from PIL import Image
sys.path.insert(0, os.path.abspath("tools/kizuna-ascii-pipeline/scripts"))
import frost_renderer as fr

class TestTemporalStability(unittest.TestCase):
    def test_temporal_stability(self):
        im = Image.open("tools/kizuna-ascii-pipeline/fixtures/frost_golden/source/frost_source_1024x1024.png").convert("RGBA")
        _, p1, _, _ = fr.convert_image_to_pure_ascii(im, cols=128, font_size=14)
        _, p2, _, _ = fr.convert_image_to_pure_ascii(im, cols=128, font_size=14)
        self.assertEqual(p1, p2)
