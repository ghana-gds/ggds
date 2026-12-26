#!/usr/bin/env python3
"""Ship the coat of arms the GGDS stylesheets link to.

ghana-arms-mark.svg is a byte-for-byte copy of ghana-arms.svg, the official
coat of arms, for the banner, the header and the footer's watermark. The file
name stays because sites already link to it.

Nothing here redraws, rounds, recolours or simplifies the artwork. Both were
tried and both came out wrong: rounding (20 December 2026) garbled the eagles
and shield, because the paths use relative commands; and a one-colour cut-out
of the seal for the footer (21 December 2026) lost the star and the motto. The
footer now shows this same file, greyed and faded in CSS.

Run from anywhere (standard library only):

    python3 -I scripts/marks.py
"""

import shutil
import sys
from pathlib import Path

MARKS = Path(__file__).resolve().parent.parent / "packages" / "icons" / "marks"
ARMS_SRC = MARKS / "ghana-arms.svg"
ARMS_OUT = MARKS / "ghana-arms-mark.svg"


def main():
    shutil.copyfile(ARMS_SRC, ARMS_OUT)
    same = ARMS_OUT.read_bytes() == ARMS_SRC.read_bytes()
    print(f"arms: {ARMS_OUT.stat().st_size} bytes, identical to {ARMS_SRC.name}: {same}")
    assert same, "ghana-arms-mark.svg is not the artwork byte for byte"


if __name__ == "__main__":
    sys.exit(main())
