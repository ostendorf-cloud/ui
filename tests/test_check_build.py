# SPDX-License-Identifier: Apache-2.0
"""Tests of the build check, on CSS files in a temporary directory."""

import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import check_build  # noqa: E402


class MissingClassesTest(unittest.TestCase):
    def test_all_present(self) -> None:
        self.assertEqual(check_build.missing_classes(".a{x:y}.b{x:y}", [".a", ".b"]), [])

    def test_reports_the_absent_one(self) -> None:
        self.assertEqual(check_build.missing_classes(".a{x:y}", [".a", ".b"]), [".b"])


class MainTest(unittest.TestCase):
    def run_in(self, css: str | None) -> int:
        with tempfile.TemporaryDirectory() as tmp:
            if css is not None:
                (Path(tmp) / "a.css").write_text(css, encoding="utf-8")
            return check_build.main(["check_build.py", tmp])

    def test_passes_with_every_class(self) -> None:
        css = "".join(f"{name}{{x:y}}" for name in check_build.REQUIRED)
        self.assertEqual(self.run_in(css), 0)

    def test_fails_with_a_missing_class(self) -> None:
        self.assertEqual(self.run_in(".bg-primary{x:y}"), 1)

    def test_fails_without_css(self) -> None:
        self.assertEqual(self.run_in(None), 1)

    def test_wrong_usage(self) -> None:
        self.assertEqual(check_build.main(["check_build.py"]), 2)
        self.assertEqual(check_build.main(["check_build.py", "/does/not/exist"]), 2)


if __name__ == "__main__":
    unittest.main()
