# SPDX-License-Identifier: Apache-2.0
"""Publishes the package to GitHub Packages from a GitHub Actions job.

The checks before the publish:

- the script runs in GitHub Actions only,
- the tag is a version tag and equals the version in package.json,
- a token is in the environment variable NODE_AUTH_TOKEN.

The token reaches pnpm through an environment variable named after the registry key, which is a
supported way for pnpm 12. It is never written to a file and never printed.

Usage: publish.py [--dry-run]
Environment: GITHUB_ACTIONS, RELEASE_TAG, NODE_AUTH_TOKEN
"""

import json
import os
import re
import subprocess
import sys
from collections.abc import Mapping
from pathlib import Path

REGISTRY_KEY = "//npm.pkg.github.com/:_authToken"
TAG = re.compile(r"v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)")


def tag_version(tag: str) -> str | None:
    """The version of a release tag such as v1.2.3, or None when it is no version tag."""
    match = TAG.fullmatch(tag)
    return match.group(1) if match else None


def problems(env: Mapping[str, str], package_version: str) -> list[str]:
    """The reasons why the package must not be published, empty when it may be."""
    found = []
    if env.get("GITHUB_ACTIONS") != "true":
        found.append("publish runs in GitHub Actions only")
    if not env.get("NODE_AUTH_TOKEN"):
        found.append("NODE_AUTH_TOKEN is not set")
    tag = env.get("RELEASE_TAG", "")
    version = tag_version(tag)
    if version is None:
        found.append(f"RELEASE_TAG is not a version tag: {tag!r}")
    elif version != package_version:
        found.append(f"the version {package_version} in package.json differs from the tag {tag}")
    return found


def publish_command(dry_run: bool) -> list[str]:
    """The pnpm command that publishes the package."""
    command = ["pnpm", "publish", "--no-git-checks"]
    return command + ["--dry-run"] if dry_run else command


def main(argv: list[str]) -> int:
    if len(argv) > 2 or (len(argv) == 2 and argv[1] != "--dry-run"):
        print("usage: publish.py [--dry-run]", file=sys.stderr)
        return 2
    dry_run = len(argv) == 2
    package = Path("package.json")
    if not package.is_file():
        print("package.json: not found, run in the repository root", file=sys.stderr)
        return 2
    version = json.loads(package.read_text(encoding="utf-8")).get("version", "")
    found = problems(os.environ, version)
    for problem in found:
        print(f"publish: {problem}", file=sys.stderr)
    if found:
        return 1
    env = dict(os.environ)
    env[f"pnpm_config_{REGISTRY_KEY}"] = env["NODE_AUTH_TOKEN"]
    return subprocess.run(publish_command(dry_run), env=env, check=False).returncode


if __name__ == "__main__":
    sys.exit(main(sys.argv))
