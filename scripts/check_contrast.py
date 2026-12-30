# SPDX-License-Identifier: Apache-2.0
"""Checks the contrast of the color pairs in the token file.

A pair is `--X` and `--X-foreground`, where X starts with one of PREFIXES. The check reads the
`:root` block (light) and the `.dark` block (dark) of the token file, converts the oklch colors to
sRGB and computes the WCAG contrast ratio. A ratio below 4.5 fails.

Usage: check_contrast.py [token file]
"""

import math
import re
import sys
from pathlib import Path

TOKENS = Path(__file__).resolve().parent.parent / "app" / "assets" / "css" / "tokens.css"
# A token whose name starts with one of these has a `-foreground` partner that must contrast.
PREFIXES = ["sign-in-", "severity-", "mark-", "primary", "secondary"]
MINIMUM = 4.5
MODES = {"light": ":root", "dark": ".dark"}

_OKLCH = re.compile(r"^oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)(?:\s*/\s*[\d.%]+)?\s*\)$")


def parse_oklch(value: str) -> tuple[float, float, float]:
    """Lightness, chroma and hue in degrees of an oklch() color."""
    match = _OKLCH.match(value.strip())
    if not match:
        raise ValueError(f"not an oklch color: {value!r}")
    lightness, chroma, hue = match.groups()
    light = float(lightness[:-1]) / 100 if lightness.endswith("%") else float(lightness)
    return light, float(chroma), float(hue)


def oklch_to_srgb(light: float, chroma: float, hue: float) -> tuple[float, float, float]:
    """Gamma encoded sRGB in 0..1 of an oklch color. A color outside the gamut is clipped."""
    a = chroma * math.cos(math.radians(hue))
    b = chroma * math.sin(math.radians(hue))
    l_ = light + 0.3963377774 * a + 0.2158037573 * b
    m_ = light - 0.1055613458 * a - 0.0638541728 * b
    s_ = light - 0.0894841775 * a - 1.2914855480 * b
    lc, mc, sc = l_**3, m_**3, s_**3
    linear = (
        4.0767416621 * lc - 3.3077115913 * mc + 0.2309699292 * sc,
        -1.2684380046 * lc + 2.6097574011 * mc - 0.3413193965 * sc,
        -0.0041960863 * lc - 0.7034186147 * mc + 1.7076147010 * sc,
    )
    return tuple(_encode(min(1.0, max(0.0, c))) for c in linear)  # type: ignore[return-value]


def _encode(linear: float) -> float:
    if linear <= 0.0031308:
        return 12.92 * linear
    return 1.055 * linear ** (1 / 2.4) - 0.055


def _decode(encoded: float) -> float:
    if encoded <= 0.04045:
        return encoded / 12.92
    return ((encoded + 0.055) / 1.055) ** 2.4


def luminance(value: str) -> float:
    """The WCAG relative luminance of an oklch() color."""
    red, green, blue = (_decode(c) for c in oklch_to_srgb(*parse_oklch(value)))
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue


def contrast(first: str, second: str) -> float:
    """The WCAG contrast ratio of two oklch() colors, from 1 to 21."""
    one, two = luminance(first), luminance(second)
    high, low = max(one, two), min(one, two)
    return (high + 0.05) / (low + 0.05)


def read_block(css: str, selector: str) -> dict[str, str]:
    """The custom properties of the first block with this exact selector."""
    pattern = re.compile(r"^" + re.escape(selector) + r"\s*\{([^}]*)\}", re.MULTILINE)
    match = pattern.search(css)
    if not match:
        return {}
    return dict(re.findall(r"--([\w-]+)\s*:\s*([^;]+);", match.group(1)))


def check(css: str, prefixes: list[str] = PREFIXES) -> tuple[list[str], list[str]]:
    """The report lines and the failures of every pair in every mode."""
    lines: list[str] = []
    failures: list[str] = []
    for mode, selector in MODES.items():
        tokens = read_block(css, selector)
        for name in sorted(tokens):
            if name.endswith("-foreground") or not name.startswith(tuple(prefixes)):
                continue
            partner = f"{name}-foreground"
            if partner not in tokens:
                failures.append(f"{mode}: --{name} has no --{partner}")
                continue
            foreground = tokens[partner]
            alias = re.fullmatch(r"var\(--([\w-]+)\)", foreground)
            if alias:
                foreground = tokens[alias[1]]
            ratio = contrast(tokens[name], foreground)
            ok = ratio >= MINIMUM
            lines.append(f"{mode:5} --{name:18} {ratio:5.2f}:1 {'ok' if ok else 'FAIL'}")
            if not ok:
                failures.append(f"{mode}: --{name} has {ratio:.2f}:1, at least {MINIMUM}:1 needed")
    return lines, failures


def main(argv: list[str]) -> int:
    path = Path(argv[1]) if len(argv) > 1 else TOKENS
    lines, failures = check(path.read_text(encoding="utf-8"))
    print("\n".join(lines))
    for failure in failures:
        print(f"{path}: {failure}", file=sys.stderr)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
