# SPDX-License-Identifier: Apache-2.0
"""Finds fixed text in Vue components.

A component of the library holds no text of its own: every label is a prop. The check reads the
template of each Vue file and reports:

- visible text,
- static text attributes such as `aria-label="Close"`,
- string literals in bound text attributes such as `:aria-label="a ? 'Open' : 'Close'"`,
- string literals in interpolations such as `{{ a ? "Open" : "" }}`,
- string literals in `v-text`, such as `v-text="'Close'"`,
- string literals for text-like props in `withDefaults`, such as `title: "Search"`,
- a script constant with letters that the template shows, such as `const label = "Close"` used in
  `{{ label }}`, `v-text` or a bound text attribute.

What it cannot see: text that comes from an import, from a computed value, from an object or an
array of labels, from a constant that spans several lines, or from `v-html`. It is a safety net
for the usual mistakes, not a proof that a component holds no text.

Usage:
    check_fixed_text.py <directory>
    check_fixed_text.py <directory> --upstream <directory> --known <json file>

With `--upstream` the check also reads the upstream components. Each upstream file with fixed
text must be listed in the known file, either as `wrapped` (the name of its own component in the
first directory) or as a `gap` with a reason. An entry that no longer matches fails too.
"""

import argparse
import json
import re
import sys
from pathlib import Path

TEXT_ATTRIBUTES = (
    "aria-label",
    "title",
    "placeholder",
    "alt",
    "aria-description",
    "aria-valuetext",
    "aria-roledescription",
    "label",
)

TEXT_PROP = re.compile(
    r"(?:title|description|label|placeholder|text|message|heading|caption)$", re.I
)
LETTERS = re.compile(r"[A-Za-z]")
STRING_LITERAL = re.compile(r"""(["'`])((?:\\.|(?!\1).)*)\1""", re.S)
ATTRIBUTE = re.compile(r"""([^\s=/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?""")
TEMPLATE_OPEN = re.compile(r"^<template(?:\s[^>]*)?>", re.M)
WITH_DEFAULTS = re.compile(r"withDefaults\(")
CONSTANT = re.compile(
    r"""^[ \t]*const\s+(\w+)\s*=\s*(["'`])((?:\\.|(?!\2).)*)\2[ \t]*;?[ \t]*$""", re.M
)
DEFAULT_PAIR = re.compile(r"""(\w+)\s*:\s*(["'`])((?:\\.|(?!\2).)*)\2""", re.S)


def template_of(source: str) -> tuple[str, int]:
    """The top level template of a Vue file and the line on which it starts, 1 based."""
    opening = TEMPLATE_OPEN.search(source)
    if opening is None:
        return "", 1
    closing = source.rfind("</template>")
    if closing < opening.end():
        return "", 1
    body = source[opening.end() : closing]
    return body, source.count("\n", 0, opening.end()) + 1


def read_tag(template: str, start: int) -> int:
    """The index of the `>` that ends the tag at `start`, quotes respected."""
    quote = ""
    index = start + 1
    while index < len(template):
        char = template[index]
        if quote:
            if char == quote:
                quote = ""
        elif char in "\"'":
            quote = char
        elif char == ">":
            return index
        index += 1
    return len(template) - 1


def starts_markup(template: str, index: int) -> bool:
    """Whether a `<` at `index` opens a tag, a closing tag or a comment."""
    following = template[index + 1 : index + 2]
    return template.startswith("<!--", index) or following == "/" or following.isalpha()


def literals(expression: str) -> list[str]:
    """The string literals of an expression that contain letters."""
    return [m.group(2) for m in STRING_LITERAL.finditer(expression) if LETTERS.search(m.group(2))]


def tag_findings(tag: str, line: int, shown: list[str]) -> list[tuple[int, str]]:
    """Findings in the attributes of one tag. Expressions that show text go to `shown`."""
    findings: list[tuple[int, str]] = []
    body = re.sub(r"^</?[^\s/>]*", "", tag)
    for match in ATTRIBUTE.finditer(body):
        name = match.group(1)
        value = match.group(2) if match.group(2) is not None else match.group(3)
        if value is None:
            continue
        bound = name.startswith(":") or name.startswith("v-bind:") or name == "v-text"
        base = re.sub(r"^(?::|v-bind:)", "", name)
        if base not in TEXT_ATTRIBUTES and name != "v-text":
            continue
        if bound:
            shown.append(value)
            for found in literals(value):
                findings.append((line, f"string literal in {name}: {found}"))
        elif LETTERS.search(value):
            findings.append((line, f'static attribute: {base}="{value}"'))
    return findings


def template_findings(template: str, first_line: int, shown: list[str]) -> list[tuple[int, str]]:
    """Pairs of line number and finding for a template. Expressions that show text go to `shown`."""
    findings: list[tuple[int, str]] = []

    def line_at(index: int) -> int:
        return first_line + template.count("\n", 0, index)

    def flush(text: str, start: int) -> None:
        if text.strip() and LETTERS.search(text):
            findings.append(
                (line_at(start + len(text) - len(text.lstrip())), f"visible text: {text.strip()}")
            )

    index = 0
    text = ""
    text_start = 0
    while index < len(template):
        if template.startswith("{{", index):
            end = template.find("}}", index)
            end = len(template) if end == -1 else end
            shown.append(template[index + 2 : end])
            for found in literals(template[index + 2 : end]):
                findings.append((line_at(index), f"string literal in an interpolation: {found}"))
            index = end + 2
            continue
        if template[index] == "<" and starts_markup(template, index):
            flush(text, text_start)
            text = ""
            if template.startswith("<!--", index):
                end = template.find("-->", index)
                index = len(template) if end == -1 else end + 3
            else:
                end = read_tag(template, index)
                found_in_tag = tag_findings(template[index : end + 1], line_at(index), shown)
                findings.extend(found_in_tag)
                index = end + 1
            continue
        if not text:
            text_start = index
        text += template[index]
        index += 1
    flush(text, text_start)
    return findings


def script_findings(source: str) -> list[tuple[int, str]]:
    """Findings in the defaults of `withDefaults` for text-like props."""
    findings: list[tuple[int, str]] = []
    for call in WITH_DEFAULTS.finditer(source):
        depth = 0
        end = len(source)
        for position in range(call.end() - 1, len(source)):
            if source[position] == "(":
                depth += 1
            elif source[position] == ")":
                depth -= 1
                if depth == 0:
                    end = position
                    break
        for pair in DEFAULT_PAIR.finditer(source, call.end(), end):
            if TEXT_PROP.search(pair.group(1)) and LETTERS.search(pair.group(3)):
                line = source.count("\n", 0, pair.start()) + 1
                findings.append((line, f"default text of {pair.group(1)}: {pair.group(3)}"))
    return findings


def constant_findings(source: str, shown: list[str]) -> list[tuple[int, str]]:
    """Findings for single line string constants of the script that the template shows."""
    opening = TEMPLATE_OPEN.search(source)
    script = source[: opening.start()] if opening else source
    findings: list[tuple[int, str]] = []
    for match in CONSTANT.finditer(script):
        name, text = match.group(1), match.group(3)
        if LETTERS.search(text) and any(re.search(rf"\b{name}\b", e) for e in shown):
            line = script.count("\n", 0, match.start()) + 1
            findings.append((line, f"constant shown in the template: {name} = {text}"))
    return findings


def find_fixed_text(source: str) -> list[tuple[int, str]]:
    """Pairs of line number and finding for a Vue file, sorted by line."""
    template, first_line = template_of(source)
    shown: list[str] = []
    found = template_findings(template, first_line, shown)
    return sorted(found + script_findings(source) + constant_findings(source, shown))


def vue_files(directory: Path) -> list[Path]:
    return sorted(directory.rglob("*.vue"))


def check_own(directory: Path) -> tuple[list[str], int]:
    """Problems of the own components and the number of files read."""
    problems = []
    files = vue_files(directory)
    for path in files:
        for line, finding in find_fixed_text(path.read_text(encoding="utf-8")):
            problems.append(f"{path}:{line}: fixed text: {finding}")
    return problems, len(files)


def check_upstream(
    upstream: Path, own: Path, known: dict[str, dict[str, str]]
) -> tuple[list[str], int]:
    """Problems of the upstream components against the known list, and the files read."""
    problems = []
    wrapped = known.get("wrapped", {})
    gaps = known.get("gaps", {})
    files = vue_files(upstream)
    with_text = set()
    for path in files:
        relative = path.relative_to(upstream).as_posix()
        findings = find_fixed_text(path.read_text(encoding="utf-8"))
        if not findings:
            continue
        with_text.add(relative)
        if relative not in wrapped and relative not in gaps:
            first = findings[0]
            problems.append(
                f"{path}:{first[0]}: fixed text without a wrapper or a known gap: {first[1]}"
            )
    for relative, name in sorted(wrapped.items()):
        if relative not in with_text:
            problems.append(f"{relative}: listed as wrapped but has no fixed text any more")
        if not (own / f"{name}.vue").is_file():
            problems.append(f"{relative}: the wrapper {name}.vue does not exist")
    for relative, reason in sorted(gaps.items()):
        if relative not in with_text:
            problems.append(f"{relative}: listed as a gap but has no fixed text any more")
        if not reason.strip():
            problems.append(f"{relative}: a known gap needs a reason")
    return problems, len(files)


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(prog="check_fixed_text.py")
    parser.add_argument("directory", type=Path)
    parser.add_argument("--upstream", type=Path)
    parser.add_argument("--known", type=Path)
    try:
        args = parser.parse_args(argv[1:])
    except SystemExit:
        return 2
    if bool(args.upstream) != bool(args.known):
        print("--upstream and --known go together", file=sys.stderr)
        return 2
    for directory in (args.directory, args.upstream):
        if directory is not None and not directory.is_dir():
            print(f"{directory}: not a directory", file=sys.stderr)
            return 2
    problems, read = check_own(args.directory)
    if read == 0:
        problems.append(f"{args.directory}: no Vue file was read")
    if args.upstream:
        if not args.known.is_file():
            print(f"{args.known}: not found", file=sys.stderr)
            return 2
        known = json.loads(args.known.read_text(encoding="utf-8"))
        more, upstream_read = check_upstream(args.upstream, args.directory, known)
        problems += more
        if upstream_read == 0:
            problems.append(f"{args.upstream}: no Vue file was read")
    for problem in problems:
        print(problem, file=sys.stderr)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
