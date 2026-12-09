#!/usr/bin/env python3
import argparse, json, sys

def validate_payload(spr: dict, min_active: int = 100):
    errors = []
    w, h = spr.get("w", 0), spr.get("h", 0)
    g = spr.get("g", "")
    c = spr.get("c", [])
    meta = spr.get("meta", {})
    if len(g) != w * h:
        errors.append(f"len(g)={len(g)} != w*h={w*h}")
    if len(c) != w * h:
        errors.append(f"len(c)={len(c)} != w*h={w*h}")
    if meta.get("pixelUnderlayAlpha", 0.0) != 0.0:
        errors.append("pixelUnderlayAlpha must be 0.0 in pure monospace mode")
    if meta.get("blurRadius", 0.0) != 0.0 or meta.get("glowRadius", 0.0) != 0.0:
        errors.append("blurRadius and glowRadius must be 0.0")
    active = sum(1 for ch in g if ch != " ")
    if active < min_active:
        errors.append(f"active cells {active} < {min_active}")
    return len(errors) == 0, errors

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--json", required=True)
    p.add_argument("--key", default="DENSE_CRYSTALWARDEN")
    p.add_argument("--min-active", type=int, default=4500)
    args = p.parse_args()
    with open(args.json, "r", encoding="utf-8") as f:
        spr = json.load(f)[args.key]
    ok, errs = validate_payload(spr, args.min_active)
    if not ok:
        print("FAIL:", errs)
        sys.exit(1)
    print("PASS_VALID:", args.key)

if __name__ == "__main__":
    main()
