# SPDX-License-Identifier: Apache-2.0
"""Exercise the repository's commit-msg hook with the pinned checker."""

import os
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HOOK = ROOT / "hooks" / "git" / "commit-msg"


class Hook(unittest.TestCase):
    def run_hook(self, *args: str) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            [str(HOOK), *args],
            cwd=ROOT,
            env={key: value for key, value in os.environ.items() if not key.startswith("GIT_")},
            capture_output=True,
            text=True,
            check=False,
            timeout=30,
        )

    def test_exit_zero_for_a_good_message(self) -> None:
        text = "chore: check the hook\n\nSigned-off-by: Fixture <fixture@example.com>\n"
        with tempfile.TemporaryDirectory() as directory:
            message = Path(directory) / "commit message"
            message.write_text(text, encoding="utf-8")
            result = self.run_hook(str(message))
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_exit_one_and_a_reason_for_a_bad_message(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            message = Path(directory) / "commit message"
            message.write_text("add things\n", encoding="utf-8")
            result = self.run_hook(str(message))
        self.assertEqual(result.returncode, 1)
        self.assertIn("Conventional Commit", result.stderr)

    def test_exit_two_without_a_file(self) -> None:
        result = self.run_hook()
        self.assertEqual(result.returncode, 2)
