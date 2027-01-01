# SPDX-License-Identifier: Apache-2.0
"""Tests of the contrast check, on known colors and on CSS snippets."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import check_contrast  # noqa: E402

WHITE = "oklch(1 0 0)"
BLACK = "oklch(0 0 0)"


class ConversionTest(unittest.TestCase):
    def test_white_on_black_is_21(self) -> None:
        self.assertAlmostEqual(check_contrast.contrast(WHITE, BLACK), 21.0, places=2)

    def test_equal_colors_are_1(self) -> None:
        self.assertAlmostEqual(
            check_contrast.contrast("oklch(0.5 0.1 200)", "oklch(0.5 0.1 200)"), 1.0
        )

    def test_order_does_not_matter(self) -> None:
        self.assertEqual(
            check_contrast.contrast(WHITE, BLACK), check_contrast.contrast(BLACK, WHITE)
        )

    def test_percent_lightness(self) -> None:
        self.assertEqual(check_contrast.parse_oklch("oklch(50% 0.1 20)"), (0.5, 0.1, 20.0))

    def test_not_oklch(self) -> None:
        with self.assertRaises(ValueError):
            check_contrast.parse_oklch("#ffffff")


def snippet(light: str, dark: str) -> str:
    return f":root {{\n{light}\n}}\n\n.dark {{\n{dark}\n}}\n"


PASS = "  --severity-high: oklch(0 0 0);\n  --severity-high-foreground: oklch(1 0 0);"
FAIL = "  --severity-high: oklch(0.5 0 0);\n  --severity-high-foreground: oklch(0.55 0 0);"


class CheckTest(unittest.TestCase):
    def test_sign_in(self) -> None:
        _, failures = check_contrast.check(
            snippet(PASS, FAIL).replace("severity-high", "sign-in-demo")
        )
        self.assertTrue(failures)

    def test_passing_pairs(self) -> None:
        lines, failures = check_contrast.check(snippet(PASS, PASS))
        self.assertEqual(failures, [])
        self.assertEqual(len(lines), 2)

    def test_failing_pair_is_reported(self) -> None:
        _, failures = check_contrast.check(snippet(PASS, FAIL))
        self.assertEqual(len(failures), 1)
        self.assertIn("dark", failures[0])
        self.assertIn("--severity-high", failures[0])

    def test_missing_foreground_is_reported(self) -> None:
        _, failures = check_contrast.check(snippet("  --severity-high: oklch(0 0 0);", PASS))
        self.assertEqual(failures, ["light: --severity-high has no --severity-high-foreground"])

    def test_other_tokens_are_not_checked(self) -> None:
        _, failures = check_contrast.check(snippet("  --border: oklch(0.5 0 0);", ""))
        self.assertEqual(failures, [])

    def test_real_tokens_pass(self) -> None:
        css = check_contrast.TOKENS.read_text(encoding="utf-8")
        lines, failures = check_contrast.check(css)
        self.assertEqual(failures, [])
        for mode in ("light", "dark"):
            for tone in ("blue", "teal", "violet", "amber", "pink", "pink-soft"):
                with self.subTest(mode=mode, tone=tone):
                    self.assertTrue(
                        any(line.split()[:2] == [mode, f"--mark-{tone}"] for line in lines)
                    )


if __name__ == "__main__":
    unittest.main()
