#!/usr/bin/env python3
import argparse, glob, os, subprocess, sys

def main():
    p = argparse.ArgumentParser(description="Convert a sequence of frame PNGs using the Frost pure ASCII renderer.")
    p.add_argument("--input-glob", required=True)
    p.add_argument("--out-dir", required=True)
    p.add_argument("--prefix", required=True)
    p.add_argument("--cols", type=int, default=128)
    args = p.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    frames = sorted(glob.glob(args.input_glob))
    script_dir = os.path.dirname(os.path.abspath(__file__))
    for idx, frame in enumerate(frames):
        name = f"{args.prefix}_{idx:02d}"
        cmd = [
            sys.executable, os.path.join(script_dir, "convert_asset.py"),
            "--input", frame,
            "--out-json", os.path.join(args.out_dir, f"{name}.json"),
            "--out-png", os.path.join(args.out_dir, f"{name}.png"),
            "--constant", name.upper(),
            "--cols", str(args.cols),
        ]
        subprocess.run(cmd, check=True)

if __name__ == "__main__":
    main()
