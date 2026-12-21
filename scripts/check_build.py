# SPDX-License-Identifier: Apache-2.0
"""Checks that the CSS of a built app holds the Tailwind classes of the layer.

An app that extends the layer from node_modules only gets the classes of the components when
the layer tells Tailwind to scan its own source. This check looks for classes that appear in
the components of the layer and in no file of the playground.

Usage: check_build.py <directory with the built files>
"""

import sys
from pathlib import Path

# Classes that only the components of the layer use. A class is found as `.name{`, `.name:`,
# `.name,` or `.name ` in the minified CSS. A variant class is written with escapes.
REQUIRED = [
    ".bg-primary",
    ".text-primary-foreground",
    ".bg-secondary",
    ".bg-destructive",
    ".border-border",
    ".rounded-md",
    ".bg-severity-critical",
    ".text-severity-critical-foreground",
    ".bg-severity-high",
    ".text-severity-high-foreground",
    ".bg-severity-medium",
    ".text-severity-medium-foreground",
    ".bg-severity-low",
    ".text-severity-low-foreground",
    ".bg-severity-none",
    ".text-severity-none-foreground",
]


def read_css(directory: Path) -> str:
    """All CSS files below the directory as one text."""
    return "\n".join(p.read_text(encoding="utf-8") for p in sorted(directory.rglob("*.css")))


def missing_classes(css: str, required: list[str]) -> list[str]:
    """The required class selectors that the CSS does not define."""
    return [name for name in required if name not in css]


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print("usage: check_build.py <directory>", file=sys.stderr)
        return 2
    directory = Path(argv[1])
    if not directory.is_dir():
        print(f"{directory}: not a directory", file=sys.stderr)
        return 2
    css = read_css(directory)
    if not css:
        print(f"{directory}: no CSS file found", file=sys.stderr)
        return 1
    missing = missing_classes(css, REQUIRED)
    for name in missing:
        print(f"{directory}: the CSS does not define {name}", file=sys.stderr)
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
