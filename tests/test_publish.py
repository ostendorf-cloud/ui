# SPDX-License-Identifier: Apache-2.0
"""Tests of the publish checks. No test publishes anything."""

import os
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import publish  # noqa: E402

GOOD = {"GITHUB_ACTIONS": "true", "NODE_AUTH_TOKEN": "x", "RELEASE_TAG": "v1.2.3"}


class TagVersionTest(unittest.TestCase):
    def test_version_tags(self) -> None:
        self.assertEqual(publish.tag_version("v1.2.3"), "1.2.3")
        self.assertEqual(publish.tag_version("1.2.3"), "1.2.3")
        self.assertEqual(publish.tag_version("v1.2.3-rc.1"), "1.2.3-rc.1")

    def test_other_text_is_no_version_tag(self) -> None:
        for text in ("", "main", "v1.2", "v1.2.3; rm -rf", "../v1.2.3"):
            self.assertIsNone(publish.tag_version(text), text)

    def test_trailing_newline_is_no_version_tag(self) -> None:
        self.assertIsNone(publish.tag_version("v1.2.3\n"))
        self.assertIsNone(publish.tag_version("v1.2.3\nv1.2.4"))


class ProblemsTest(unittest.TestCase):
    def test_good_environment(self) -> None:
        self.assertEqual(publish.problems(GOOD, "1.2.3"), [])

    def test_outside_github_actions(self) -> None:
        env = {**GOOD, "GITHUB_ACTIONS": ""}
        self.assertEqual(publish.problems(env, "1.2.3"), ["publish runs in GitHub Actions only"])

    def test_missing_token(self) -> None:
        env = {k: v for k, v in GOOD.items() if k != "NODE_AUTH_TOKEN"}
        self.assertEqual(publish.problems(env, "1.2.3"), ["NODE_AUTH_TOKEN is not set"])

    def test_version_differs_from_the_tag(self) -> None:
        found = publish.problems(GOOD, "1.2.4")
        self.assertEqual(len(found), 1)
        self.assertIn("differs from the tag", found[0])

    def test_tag_is_no_version(self) -> None:
        found = publish.problems({**GOOD, "RELEASE_TAG": "main"}, "1.2.3")
        self.assertEqual(len(found), 1)
        self.assertIn("not a version tag", found[0])

    def test_problems_do_not_contain_the_token(self) -> None:
        env = {**GOOD, "GITHUB_ACTIONS": "", "NODE_AUTH_TOKEN": "secret-value"}
        self.assertNotIn("secret-value", " ".join(publish.problems(env, "9.9.9")))


class CommandTest(unittest.TestCase):
    def test_commands(self) -> None:
        self.assertEqual(publish.publish_command(False), ["pnpm", "publish", "--no-git-checks"])
        self.assertEqual(publish.publish_command(True)[-1], "--dry-run")


class MainTest(unittest.TestCase):
    def test_refuses_outside_github_actions(self) -> None:
        environment = mock.patch.dict(os.environ, {"GITHUB_ACTIONS": ""}, clear=False)
        with environment, mock.patch("subprocess.run") as run:
            self.assertEqual(publish.main(["publish.py"]), 1)
            run.assert_not_called()

    def test_wrong_usage(self) -> None:
        self.assertEqual(publish.main(["publish.py", "--force"]), 2)


if __name__ == "__main__":
    unittest.main()
