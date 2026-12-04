#!/usr/bin/env python3
"""
EdgeRelay Permanent Unpacker (stdlib-only, auto-py-to-exe --onefile compatible).
Losslessly restores src/* from any worker.js built by build.py using embedded markers.
"""

import argparse
import sys
from pathlib import Path

import build


def resolve_base_dir(explicit_dir=None):
    if explicit_dir:
        return Path(explicit_dir).resolve()
    candidates = [
        Path(sys.executable).resolve().parent if getattr(sys, "frozen", False) else Path(__file__).resolve().parent,
        Path.cwd().resolve(),
    ]
    for c in candidates:
        if (c / "worker.js").is_file():
            return c
    return candidates[0]


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    parser = argparse.ArgumentParser(description="Unpack EdgeRelay worker.js back into modular src/ files")
    parser.add_argument("--worker", help="Path to worker.js (default: ./worker.js)")
    parser.add_argument("--out", help="Output root directory where src/ will be created (default: project root)")
    parser.add_argument("--force", action="store_true", help="Overwrite existing src/ without prompting")
    parser.add_argument("--ci", "--no-pause", dest="no_pause", action="store_true", help="Do not pause before exiting")
    args = parser.parse_args()

    should_pause = getattr(sys, "frozen", False) and not args.no_pause
    exit_code = 0

    try:
        base = resolve_base_dir(args.out)
        worker_file = Path(args.worker).resolve() if args.worker else (base / "worker.js")
        if not worker_file.is_file():
            raise FileNotFoundError(f"worker.js not found: {worker_file}")

        if (base / "src").exists() and not args.force and not args.no_pause:
            ans = input(f"'{base / 'src'}' already exists. Overwrite from {worker_file.name}? [y/N]: ").strip().lower()
            if ans not in ("y", "yes"):
                print("Cancelled.")
                sys.exit(0)

        written = build.unpack(worker_file, base)
        print(f"\n[OK] Restored {len(written)} modular file(s) from {worker_file.name} -> {base / 'src'}:")
        for rel, lines in written:
            print(f"  {rel} ({lines} lines)")
    except Exception as exc:
        print(f"[ERROR] Unpack failed: {exc}", file=sys.stderr)
        exit_code = 1

    if should_pause:
        try:
            input("\nPress Enter to exit...")
        except EOFError:
            pass

    sys.exit(exit_code)


if __name__ == "__main__":
    main()