# SPDX-License-Identifier: Apache-2.0
"""Writes and verifies the checksum manifest of the upstream components.

The files in app/components/ui come from the shadcn-vue CLI and are never edited by hand. The task
`generate` writes the manifest after the CLI ran. The check fails when a file differs from the
manifest, when a file is missing and when a file is not listed.

Usage: ui_manifest.py write|check [<directory> [<manifest>]]
"""

import hashlib
import sys
from pathlib import Path

DEFAULT_DIRECTORY = "app/components/ui"
DEFAULT_MANIFEST = "upstream.sha256"


def digest(path: Path) -> str:
    """The SHA-256 of a file as hex."""
    return hashlib.sha256(path.read_bytes()).hexdigest()


def collect(directory: Path) -> dict[str, str]:
    """Relative path to checksum for every file below the directory, with forward slashes."""
    return {
        path.relative_to(directory).as_posix(): digest(path)
        for path in sorted(directory.rglob("*"))
        if path.is_file()
    }


def render(entries: dict[str, str]) -> str:
    """The manifest text: one `checksum  path` line per file, sorted by path."""
    return "".join(f"{entries[name]}  {name}\n" for name in sorted(entries))


def parse(text: str) -> dict[str, str]:
    """The entries of a manifest text."""
    entries: dict[str, str] = {}
    for line in text.splitlines():
        checksum, _, name = line.partition("  ")
        if checksum and name:
            entries[name] = checksum
    return entries


def differences(expected: dict[str, str], actual: dict[str, str]) -> list[str]:
    """One message per file that is changed, missing or not listed."""
    problems = []
    for name in sorted(expected.keys() | actual.keys()):
        if name not in actual:
            problems.append(f"{name}: missing, the manifest lists it")
        elif name not in expected:
            problems.append(f"{name}: not in the manifest")
        elif expected[name] != actual[name]:
            problems.append(f"{name}: changed, run the task generate instead of editing by hand")
    return problems


def main(argv: list[str]) -> int:
    if len(argv) < 2 or argv[1] not in ("write", "check") or len(argv) > 4:
        print("usage: ui_manifest.py write|check [<directory> [<manifest>]]", file=sys.stderr)
        return 2
    directory = Path(argv[2] if len(argv) > 2 else DEFAULT_DIRECTORY)
    manifest = Path(argv[3] if len(argv) > 3 else DEFAULT_MANIFEST)
    if not directory.is_dir():
        print(f"{directory}: not a directory", file=sys.stderr)
        return 2
    actual = collect(directory)
    if argv[1] == "write":
        manifest.write_text(render(actual), encoding="utf-8")
        return 0
    if not manifest.is_file():
        print(f"{manifest}: not found, run the task generate", file=sys.stderr)
        return 1
    problems = differences(parse(manifest.read_text(encoding="utf-8")), actual)
    if not actual:
        problems.append(f"{directory}: no file found")
    for problem in problems:
        print(f"{directory}/{problem}", file=sys.stderr)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
