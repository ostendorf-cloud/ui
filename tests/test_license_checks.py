# SPDX-License-Identifier: Apache-2.0
"""Exercise the pinned license checks with UI's repository settings."""

import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LICENSE_CHECKS = ("license-headers", "license-spdx")


class LicenseChecks(unittest.TestCase):
    def test_legal_paths_are_exempt_and_other_sources_require_headers(self) -> None:
        env = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}
        checker = subprocess.run(
            ["mise", "which", "oc-checks"],
            cwd=ROOT,
            env=env,
            capture_output=True,
            text=True,
            check=True,
            timeout=30,
        ).stdout.strip()

        with tempfile.TemporaryDirectory() as directory:
            fixture = Path(directory)
            for name in ("checks.toml", "LICENSE"):
                shutil.copyfile(ROOT / name, fixture / name)
            for name, content in (
                ("app/components/legal/LegalRights.vue", "<!-- Content. -->\n"),
                ("app/legal/text.ts", "// Content.\n"),
                ("app/covered.ts", "// SPDX-License-Identifier: Apache-2.0\n"),
            ):
                path = fixture / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(content, encoding="utf-8")

            self.run_git(fixture, env, "init", "--quiet")
            self.run_git(fixture, env, "add", ".")
            for command in LICENSE_CHECKS:
                with self.subTest(command=command, missing_header=False):
                    result = self.run_check(fixture, env, checker, command)
                    self.assertEqual(result.returncode, 0, result.stderr)

            (fixture / "app" / "unheaded.ts").write_text("// Content.\n", encoding="utf-8")
            self.run_git(fixture, env, "add", "app/unheaded.ts")
            for command in LICENSE_CHECKS:
                with self.subTest(command=command, missing_header=True):
                    result = self.run_check(fixture, env, checker, command)
                    self.assertEqual(result.returncode, 1, result.stderr)
                    self.assertIn("app/unheaded.ts:1: no SPDX-License-Identifier", result.stderr)

    def run_git(self, fixture: Path, env: dict[str, str], *args: str) -> None:
        subprocess.run(["git", *args], cwd=fixture, env=env, check=True, timeout=30)

    def run_check(
        self, fixture: Path, env: dict[str, str], checker: str, command: str
    ) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            [checker, command],
            cwd=fixture,
            env=env,
            capture_output=True,
            text=True,
            check=False,
            timeout=30,
        )
