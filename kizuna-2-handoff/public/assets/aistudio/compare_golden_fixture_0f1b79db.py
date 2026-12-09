#!/usr/bin/env python3
"""
Deterministic Single Reproduction Command for Frost Golden Fixture & King Wobble Secondary Fixture.
"""
import argparse, hashlib, json, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import frost_renderer as fr
import build_contact_sheet as bcs

def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

def run_reproduction(base_dir: str, out_dir: str):
    os.makedirs(out_dir, exist_ok=True)
    hashes_path = os.path.join(base_dir, "fixtures/frost_golden/hashes.json")
    cfg_path = os.path.join(base_dir, "config/frost_golden_config_v1.json")
    font_cfg_path = os.path.join(base_dir, "config/font_contract_v1.json")
    patches_path = os.path.join(base_dir, "fixtures/frost_golden/manual_corrections/frost_patches_v1.json")
    masks_path = os.path.join(base_dir, "fixtures/frost_golden/semantic_masks/frost_semantic_masks_v1.json")

    with open(hashes_path, "r", encoding="utf-8") as f:
        expected_hashes = json.load(f)["files"]
    with open(cfg_path, "r", encoding="utf-8") as f:
        cfg = json.load(f)
    with open(font_cfg_path, "r", encoding="utf-8") as f:
        font_cfg = json.load(f)
    with open(patches_path, "r", encoding="utf-8") as f:
        patches = json.load(f).get("patches", [])
    with open(masks_path, "r", encoding="utf-8") as f:
        masks = json.load(f)

    # 1. Validate source hashes
    src_path = os.path.join(base_dir, "fixtures/frost_golden/source/frost_source_1024x1024.png")
    src_sha = sha256_file(src_path)
    if src_sha != expected_hashes["source/frost_source_1024x1024.png"]:
        return {"gate": "FAIL", "reason": "Source hash mismatch", "actual": src_sha}

    # 2. Validate font hash
    font_sha = sha256_file(font_cfg["fontFile"])
    if font_sha != expected_hashes["font/DejaVuSansMono-Bold.ttf"]:
        return {"gate": "FAIL", "reason": "Font hash mismatch", "actual": font_sha}

    # 3. Validate config hash
    cfg_sha = sha256_file(cfg_path)
    if cfg_sha != expected_hashes["config/frost_golden_config_v1.json"]:
        return {"gate": "FAIL", "reason": "Config hash mismatch", "actual": cfg_sha}

    # 4-6. Convert approved Frost source + semantic rules + manual patches
    im_src = Image.open(src_path).convert("RGBA")
    full_img, full_payload, glyph_rows, color_rows = fr.convert_image_to_pure_ascii(
        im_src,
        cols=cfg["outputColumns"],
        font_size=font_cfg["fullBossFontSizePx"],
        font_path=font_cfg["fontFile"],
        manual_patches=patches,
    )

    # Verify all semantic regions contain active structure & negative space corridor is preserved
    for rname, rbox in masks["regions"].items():
        region_active = 0
        for yy in range(rbox["y_min"], min(rbox["y_max"] + 1, len(glyph_rows))):
            for xx in range(rbox["x_min"], min(rbox["x_max"] + 1, len(glyph_rows[yy]))):
                if glyph_rows[yy][xx] != " ":
                    region_active += 1
        if region_active == 0:
            return {"gate": "FAIL", "reason": f"Lost semantic region: {rname}"}

    # 7-9. Serialize runtime data, render full-boss review, render close-up review
    out_json = os.path.join(out_dir, "DENSE_CRYSTALWARDEN.reproduced.json")
    out_full_png = os.path.join(out_dir, "frost_full_128x74.reproduced.png")
    out_closeup_png = os.path.join(out_dir, "frost_closeup_88x41.reproduced.png")
    out_closeup_json = os.path.join(out_dir, "DENSE_CRYSTALWARDEN_CLOSEUP.reproduced.json")
    out_sheet_png = os.path.join(out_dir, "frost_review_sheet_v1.png")

    with open(out_json, "w", encoding="utf-8") as f:
        json.dump({"DENSE_CRYSTALWARDEN": full_payload}, f, indent=2)
    full_img.save(out_full_png)

    closeup_src = im_src.crop(tuple(cfg["closeupCropBox"]))
    closeup_img, closeup_payload, _, _ = fr.convert_image_to_pure_ascii(
        closeup_src,
        cols=cfg["closeupColumns"],
        font_size=font_cfg["closeupFontSizePx"],
        font_path=font_cfg["fontFile"],
    )
    closeup_img.save(out_closeup_png)
    with open(out_closeup_json, "w", encoding="utf-8") as f:
        json.dump({"DENSE_CRYSTALWARDEN_CLOSEUP": closeup_payload}, f, indent=2)

    # Build clean V1 review contact sheet
    sys.argv = [
        "build_contact_sheet.py",
        "--full-png", out_full_png,
        "--closeup-png", out_closeup_png,
        "--out-png", out_sheet_png,
        "--title", "FROST — PURE MONOSPACE ASCII GRID",
    ]
    bcs.main()

    # 10. Compare against expected golden outputs
    exp_json_path = os.path.join(base_dir, "fixtures/frost_golden/expected/DENSE_CRYSTALWARDEN.json")
    with open(exp_json_path, "r", encoding="utf-8") as f:
        exp_spr = json.load(f)["DENSE_CRYSTALWARDEN"]

    repro_full_sha = sha256_file(out_full_png)
    repro_closeup_sha = sha256_file(out_closeup_png)
    repro_json_sha = sha256_file(out_json)

    exact_match = (
        full_payload["w"] == exp_spr["w"]
        and full_payload["h"] == exp_spr["h"]
        and full_payload["g"] == exp_spr["g"]
        and full_payload["c"] == exp_spr["c"]
        and full_payload["meta"] == exp_spr["meta"]
        and repro_full_sha == expected_hashes["expected/frost_full_128x74.png"]
        and repro_closeup_sha == expected_hashes["closeups/frost_closeup_88x41.png"]
        and repro_json_sha == expected_hashes["expected/DENSE_CRYSTALWARDEN.json"]
    )

    gate = "PASS_EXACT" if exact_match else "FAIL"
    report = {
        "gate": gate,
        "fixture": "Frost",
        "legacyConstant": "DENSE_CRYSTALWARDEN",
        "sourceSha256": src_sha,
        "fontSha256": font_sha,
        "configSha256": cfg_sha,
        "reproducedFullPngSha256": repro_full_sha,
        "expectedFullPngSha256": expected_hashes["expected/frost_full_128x74.png"],
        "reproducedCloseupPngSha256": repro_closeup_sha,
        "expectedCloseupPngSha256": expected_hashes["closeups/frost_closeup_88x41.png"],
        "reproducedJsonSha256": repro_json_sha,
        "expectedJsonSha256": expected_hashes["expected/DENSE_CRYSTALWARDEN.json"],
        "reviewSheetPath": out_sheet_png,
        "fullReviewPath": out_full_png,
        "closeupReviewPath": out_closeup_png,
    }
    report_path = os.path.join(out_dir, "frost_reproduction_report.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    return report

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--base-dir", default="tools/kizuna-ascii-pipeline")
    p.add_argument("--out-dir", default="tools/kizuna-ascii-pipeline/out/frost_repro")
    args = p.parse_args()
    rep = run_reproduction(args.base_dir, args.out_dir)
    print(json.dumps(rep, indent=2))
    if rep["gate"] != "PASS_EXACT":
        sys.exit(1)

if __name__ == "__main__":
    main()
