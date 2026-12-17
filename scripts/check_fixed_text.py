# SPDX-License-Identifier: Apache-2.0
"""Finds fixed text in the own components of the library.

A component of the library holds no text of its own: every label is a prop. This check reads the
template of each Vue file and reports visible text and static text attributes.

Usage: check_fixed_text.py <directory> [<directory> ...]
"""

import re
import sys
from pathlib import Path

TEXT_ATTRIBUTES = ("aria-label", "title", "placeholder", "alt", "aria-description")

TEMPLATE = re.compile(r"<template>(.*)</template>", re.S)
COMMENT = re.compile(r"<!--.*?-->", re.S)
INTERPOLATION = re.compile(r"\{\{.*?\}\}", re.S)
TEXT_NODE = re.compile(r">([^<>]+)<")
STATIC_ATTRIBUTE = re.compile(r"(?<![:@\w#-])(" + "|".join(TEXT_ATTRIBUTES) + r")=\"([^\"]*)\"")


def template_of(source: str) -> tuple[str, int]:
    """The template of a Vue file and the line on which it starts, 1 based."""
    match = TEMPLATE.search(source)
    if match is None:
        return "", 1
    return match.group(1), source.count("\n", 0, match.start(1)) + 1


def find_fixed_text(source: str) -> list[tuple[int, str]]:
    """Pairs of line number and the fixed text found in the template of a Vue file."""
    template, first_line = template_of(source)
    template = COMMENT.sub(lambda m: "\n" * m.group(0).count("\n"), template)
    findings: list[tuple[int, str]] = []
    cleaned = INTERPOLATION.sub(lambda m: "\n" * m.group(0).count("\n"), template)
    for match in TEXT_NODE.finditer(cleaned):
        text = match.group(1).strip()
        if re.search(r"[A-Za-z]", text):
            line = first_line + cleaned.count("\n", 0, match.start(1))
            findings.append((line, text))
    for match in STATIC_ATTRIBUTE.finditer(template):
        if re.search(r"[A-Za-z]", match.group(2)):
            line = first_line + template.count("\n", 0, match.start())
            findings.append((line, f'{match.group(1)}="{match.group(2)}"'))
    return sorted(findings)


def main(argv: list[str]) -> int:
    if len(argv) < 2:
        print("usage: check_fixed_text.py <directory> [<directory> ...]", file=sys.stderr)
        return 2
    found = False
    for name in argv[1:]:
        directory = Path(name)
        if not directory.is_dir():
            print(f"{directory}: not a directory", file=sys.stderr)
            return 2
        for path in sorted(directory.rglob("*.vue")):
            for line, text in find_fixed_text(path.read_text(encoding="utf-8")):
                print(f"{path}:{line}: fixed text: {text}", file=sys.stderr)
                found = True
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
