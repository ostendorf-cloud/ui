# Releases and updates

## Releases

Releases are cut with `release-me`, which is pinned in `mise.toml`. It keeps one release pull request open with the version and the changelog from the commits. The merge of that pull request creates the tag and the release. The publish job of the same workflow then publishes one tarball to GitHub Packages and to npmjs.com, each in its own step. A registry that already has the version is skipped, so a repeated run does not fail.

The version comes from the Conventional Commits since the last tag. A changed prop or a removed component is a major version: the squash commit of that change has `!` after the type and a `BREAKING CHANGE:` footer.

To repeat a publish that failed, run the workflow `release` by hand and give the existing tag. Only the publish job runs. The job fails when the version in `package.json` differs from the tag.

## Publish to npmjs.com

The step uses npm Trusted Publishing: the job proves its identity with an OIDC token, so the repository stores no npm token. npm adds a provenance statement to the version. The step runs only when the repository variable `NPMJS_PUBLISH` is `true`.

To set it up:

1. Create the organization `ostendorf-cloud` on npmjs.com.
2. Publish the package once by hand, because a trusted publisher can only be added to a package that exists. Log in with `npm login`, then run `npm publish --access public` in an empty folder with a `package.json` that holds the name `@ostendorf-cloud/ui` and the version `0.0.0`. The first real version then goes through the workflow and has provenance.
3. In the settings of the package on npmjs.com, add a trusted publisher of type GitHub Actions: organization `ostendorf-cloud`, repository `ui`, workflow `release.yaml`, no environment. Allow `npm publish`. The entry must complete its first publish within 2 days, or it expires.
4. Set the repository variable `NPMJS_PUBLISH` to `true`.

The workflow file name, the repository and `repository.url` in `package.json` must match what npmjs.com holds, with the same case. npm does not check the entry when you save it, so a mismatch shows up as a failed publish.

## Update of the upstream components

A scheduled workflow runs `task generate`. The task replaces `app/components/ui` with the output of the pinned shadcn-vue CLI and writes a checksum manifest, `upstream.sha256`. The check `upstream` fails when a file in that directory differs from the manifest, so nobody edits an upstream file by hand. The workflow opens a pull request when the files changed.

The check `fixed-text` fails when an upstream component has fixed text that is neither wrapped in `app/components/custom` nor listed with a reason in `scripts/upstream_text.json`. A pull request of the update workflow that adds such a component fails this check until the list is updated.

## Needs in the repository

Each workflow needs the variable and the secret of a GitHub App. Releases and updates start once the variable and the secret exist; until then the job is skipped.

- The release workflow uses the variable `GH_APP_RELEASE_CLIENT_ID` and the secret `GH_APP_RELEASE_PRIVATE_KEY`. Its App needs the rights contents, pull requests and issues.
- The update workflow uses the variable `GH_APP_DEPENDENCIES_CLIENT_ID` and the secret `GH_APP_DEPENDENCIES_PRIVATE_KEY`. Its App needs the rights contents and pull requests.
