# SPDX-License-Identifier: Apache-2.0
"""Publishes the package to GitHub Packages and to npmjs.com from a GitHub Actions job.

Three commands, each one step of the workflow:

- pack builds the tarball once, in dist/. Both registries get this file.
- github publishes the tarball to GitHub Packages with the token in NODE_AUTH_TOKEN.
- npmjs publishes the tarball to npmjs.com with provenance. It uses npm Trusted Publishing: the
  job needs the permission id-token: write and the environment holds no token.

A version that a registry already has is skipped, so a repeated run is no error. The registry is
passed to every npm command, because publishConfig and the scope line of .npmrc would otherwise
send the package to the wrong registry. The token reaches npm through an environment variable
named after the registry key. It is never written to a file and never printed.

Usage: publish.py pack | github [--dry-run] | npmjs [--dry-run]
Environment: GITHUB_ACTIONS, RELEASE_TAG, NODE_AUTH_TOKEN (github only)
"""

import json
import os
import re
import subprocess
import sys
from collections.abc import Mapping
from pathlib import Path

GITHUB_REGISTRY = "https://npm.pkg.github.com"
NPMJS_REGISTRY = "https://registry.npmjs.org"
GITHUB_KEY = "//npm.pkg.github.com/:_authToken"
OUT_DIR = Path("dist")
TAG = re.compile(r"v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)")
USAGE = "usage: publish.py pack | github [--dry-run] | npmjs [--dry-run]"


def tag_version(tag: str) -> str | None:
    """The version of a release tag such as v1.2.3, or None when it is no version tag."""
    match = TAG.fullmatch(tag)
    return match.group(1) if match else None


def problems(env: Mapping[str, str], package_version: str, command: str = "github") -> list[str]:
    """The reasons why the package must not be published, empty when it may be."""
    found = []
    if env.get("GITHUB_ACTIONS") != "true":
        found.append("publish runs in GitHub Actions only")
    if command == "github" and not env.get("NODE_AUTH_TOKEN"):
        found.append("NODE_AUTH_TOKEN is not set")
    if command == "npmjs" and not env.get("ACTIONS_ID_TOKEN_REQUEST_URL"):
        found.append("the job has no permission id-token: write")
    tag = env.get("RELEASE_TAG", "")
    version = tag_version(tag)
    if version is None:
        found.append(f"RELEASE_TAG is not a version tag: {tag!r}")
    elif version != package_version:
        found.append(f"the version {package_version} in package.json differs from the tag {tag}")
    return found


def tarball_name(name: str, version: str) -> str:
    """The file name that pnpm pack gives the tarball, for example ostendorf-cloud-ui-1.2.3.tgz."""
    return f"{name.removeprefix('@').replace('/', '-')}-{version}.tgz"


def registry_options(name: str, registry: str) -> list[str]:
    """Options that pin every npm command to one registry, also for the scope of the package."""
    options = [f"--registry={registry}"]
    if name.startswith("@"):
        options.append(f"--{name.split('/')[0]}:registry={registry}")
    return options


def pack_command() -> list[str]:
    """The command that builds the tarball."""
    return ["pnpm", "pack", "--pack-destination", str(OUT_DIR)]


def view_command(name: str, version: str, registry: str) -> list[str]:
    """The command that prints the version when the registry has it."""
    return ["npm", "view", f"{name}@{version}", "version", *registry_options(name, registry)]


def publish_command(
    name: str, tarball: Path, registry: str, *, provenance: bool, dry_run: bool
) -> list[str]:
    """The npm command that publishes the tarball to one registry."""
    command = [
        "npm",
        "publish",
        str(tarball),
        "--access",
        "public",
        *registry_options(name, registry),
    ]
    if provenance:
        command.append("--provenance")
    return command + ["--dry-run"] if dry_run else command


def registry_env(env: Mapping[str, str], command: str) -> dict[str, str]:
    """The environment of the npm commands of one registry.

    GitHub Packages gets the token. npmjs.com gets none, so npm uses the OIDC token of the job.
    """
    result = {k: v for k, v in env.items() if k not in ("NODE_AUTH_TOKEN", "NPM_TOKEN")}
    if command == "github":
        result[f"npm_config_{GITHUB_KEY}"] = env["NODE_AUTH_TOKEN"]
    return result


def has_version(name: str, version: str, registry: str, env: Mapping[str, str]) -> bool:
    """True when the registry already has this version."""
    done = subprocess.run(
        view_command(name, version, registry),
        env=dict(env),
        capture_output=True,
        text=True,
        check=False,
    )
    return done.returncode == 0 and done.stdout.strip() == version


def main(argv: list[str]) -> int:
    args = argv[1:]
    if not args or args[0] not in ("pack", "github", "npmjs") or len(args) > 2:
        print(USAGE, file=sys.stderr)
        return 2
    command = args[0]
    if len(args) == 2 and (args[1] != "--dry-run" or command == "pack"):
        print(USAGE, file=sys.stderr)
        return 2
    dry_run = len(args) == 2
    package = Path("package.json")
    if not package.is_file():
        print("package.json: not found, run in the repository root", file=sys.stderr)
        return 2
    manifest = json.loads(package.read_text(encoding="utf-8"))
    name, version = manifest.get("name", ""), manifest.get("version", "")
    found = problems(os.environ, version, command)
    for problem in found:
        print(f"publish: {problem}", file=sys.stderr)
    if found:
        return 1
    if command == "pack":
        return subprocess.run(pack_command(), check=False).returncode
    tarball = OUT_DIR / tarball_name(name, version)
    if not tarball.is_file():
        print(f"publish: {tarball} not found, run pack first", file=sys.stderr)
        return 1
    registry = GITHUB_REGISTRY if command == "github" else NPMJS_REGISTRY
    env = registry_env(os.environ, command)
    if has_version(name, version, registry, env):
        print(f"publish: {name}@{version} is already on {registry}, skipped")
        return 0
    # An absolute path, because npm reads a relative "dist/x.tgz" as a GitHub shorthand.
    publish = publish_command(
        name, tarball.resolve(), registry, provenance=command == "npmjs", dry_run=dry_run
    )
    return subprocess.run(publish, env=env, check=False).returncode


if __name__ == "__main__":
    sys.exit(main(sys.argv))
