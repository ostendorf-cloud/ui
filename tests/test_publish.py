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
NPMJS = {
    "GITHUB_ACTIONS": "true",
    "ACTIONS_ID_TOKEN_REQUEST_URL": "https://example.com",
    "RELEASE_TAG": "v1.2.3",
}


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
        self.assertEqual(publish.problems(NPMJS, "1.2.3", "npmjs"), [])
        self.assertEqual(publish.problems({**GOOD, "NODE_AUTH_TOKEN": ""}, "1.2.3", "pack"), [])

    def test_outside_github_actions(self) -> None:
        env = {**GOOD, "GITHUB_ACTIONS": ""}
        self.assertEqual(publish.problems(env, "1.2.3"), ["publish runs in GitHub Actions only"])

    def test_missing_token(self) -> None:
        env = {k: v for k, v in GOOD.items() if k != "NODE_AUTH_TOKEN"}
        self.assertEqual(publish.problems(env, "1.2.3"), ["NODE_AUTH_TOKEN is not set"])

    def test_npmjs_needs_the_id_token_permission(self) -> None:
        env = {k: v for k, v in NPMJS.items() if k != "ACTIONS_ID_TOKEN_REQUEST_URL"}
        self.assertEqual(
            publish.problems(env, "1.2.3", "npmjs"), ["the job has no permission id-token: write"]
        )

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
    def test_tarball_name(self) -> None:
        self.assertEqual(
            publish.tarball_name("@ostendorf-cloud/ui", "1.2.3"), "ostendorf-cloud-ui-1.2.3.tgz"
        )

    def test_registry_options_pin_the_scope(self) -> None:
        self.assertEqual(
            publish.registry_options("@ostendorf-cloud/ui", "https://example.com"),
            ["--registry=https://example.com", "--@ostendorf-cloud:registry=https://example.com"],
        )

    def test_publish_to_npmjs_has_provenance(self) -> None:
        tarball = Path("dist/a.tgz")
        command = publish.publish_command(
            "@s/a", tarball, publish.NPMJS_REGISTRY, provenance=True, dry_run=False
        )
        self.assertIn("--provenance", command)
        self.assertIn("--registry=https://registry.npmjs.org", command)
        self.assertNotIn("--dry-run", command)

    def test_publish_to_github_has_no_provenance_and_can_dry_run(self) -> None:
        tarball = Path("dist/a.tgz")
        command = publish.publish_command(
            "@s/a", tarball, publish.GITHUB_REGISTRY, provenance=False, dry_run=True
        )
        self.assertNotIn("--provenance", command)
        self.assertEqual(command[-1], "--dry-run")

    def test_only_github_gets_the_token(self) -> None:
        github = publish.registry_env({"NODE_AUTH_TOKEN": "t", "A": "b"}, "github")
        self.assertEqual(github["npm_config_//npm.pkg.github.com/:_authToken"], "t")
        self.assertNotIn("NODE_AUTH_TOKEN", github)
        npmjs = publish.registry_env({"NODE_AUTH_TOKEN": "t", "NPM_TOKEN": "t", "A": "b"}, "npmjs")
        self.assertEqual(npmjs, {"A": "b"})


class HasVersionTest(unittest.TestCase):
    def run_with(self, code: int, out: str) -> bool:
        done = mock.Mock(returncode=code, stdout=out)
        with mock.patch("subprocess.run", return_value=done):
            return publish.has_version("@s/a", "1.2.3", publish.NPMJS_REGISTRY, {})

    def test_version_present(self) -> None:
        self.assertTrue(self.run_with(0, "1.2.3\n"))

    def test_version_absent(self) -> None:
        self.assertFalse(self.run_with(1, ""))
        self.assertFalse(self.run_with(0, ""))


class MainTest(unittest.TestCase):
    def test_refuses_outside_github_actions(self) -> None:
        environment = mock.patch.dict(os.environ, {"GITHUB_ACTIONS": ""}, clear=False)
        with environment, mock.patch("subprocess.run") as run:
            self.assertEqual(publish.main(["publish.py", "github"]), 1)
            run.assert_not_called()

    def test_wrong_usage(self) -> None:
        self.assertEqual(publish.main(["publish.py"]), 2)
        self.assertEqual(publish.main(["publish.py", "--force"]), 2)
        self.assertEqual(publish.main(["publish.py", "pack", "--dry-run"]), 2)
        self.assertEqual(publish.main(["publish.py", "npmjs", "--force"]), 2)


if __name__ == "__main__":
    unittest.main()
