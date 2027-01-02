# Contributing

## Set up

```sh
mise install --locked
git config core.hooksPath hooks/git
```

The commit hook needs `mise` on PATH. It works without shell activation.

The rules for changing a component are in [`.claude/skills/ui-library/SKILL.md`](.claude/skills/ui-library/SKILL.md), and Claude Code loads them by itself.

## Checks

```sh
task check
```

Each check is its own task named `check:<name>`. CI runs one job per check, named like the check. Every check job is a required status of the default branch.

The commit, license, spelling and wording tasks use [`oc-checks`](https://github.com/ostendorf-cloud/scripts). Repository exceptions are in `checks.toml`. Run `task fix:license-headers` to add missing headers.

When Renovate updates `oc-checks`, check that it updates both `mise.toml` and `mise.lock`. Verify the archive checksums against the signed sums using the [release verification instructions](https://github.com/ostendorf-cloud/scripts#-install).

`check:web-lint` also runs `node scripts/check_eslint_config.ts` to test the rules for apps.

`check:gitignore` fails when the `.gitignore` differs from the stacks in its managed region. `task gitignore:sync` renders the region again after a tool update. Add own lines below the region, with a comment that says why.

`check:web-csp` serves the built playground under the content security policy of static-server 0.2.0 and drives the header controls, the chart page, the page `/csp`, the dialog footer, the expandable pictures and the selects on `/custom` in Chromium. It checks that no color mode is stored before a choice, that a choice is stored before the browser is idle, and that System removes the entry. For pictures it checks theme changes, image requests, layout, keyboard focus and reduced motion. It also compares the style texts in `nuxt.config.ts` with the installed reka-ui. When a reka-ui update changes a text, copy the new text to `nuxt.config.ts`. `pnpm exec playwright install chromium` downloads the browser. On a CI runner, `pnpm exec playwright install-deps chromium` installs its system libraries.

`check:web-pages` opens every page under `.playground/app/pages` of the built playground in Chromium, without a content security policy. It fails on a console error, a page error, a failed request, a response of 400 or more, and on a page without exactly one `h1` inside `main`. It also fails on a dynamic route such as `[id].vue`, because it has no value for the parameter. It needs the same browser as `check:web-csp`.

The page check also verifies full, split, reading and settings layouts at 390, 1280, 1920, 2560 and 3440 pixels in light and dark. It writes screenshots to `.playground/.output/page-frames` or to the directory set by `UI_PAGE_FRAME_SCREENSHOTS`.

`check:web-layout` runs on all playground routes and the settings examples in both themes. It reports all faults in one run. The fixtures in `tests/layout.ts` verify the messages and count the navigations. The template lint checks for buttons with opposing setting labels.

The settings layout check also opens General and AI at 390, 1280, 1920 and 2560 pixels in light and dark. It checks card edges, permalink positions and overflow, and writes full-page screenshots to `.playground/.output/settings` or the directory set by `UI_SETTINGS_SCREENSHOTS`.

After its playground run, `check:web-csp` builds `.playground-site`, checks the build with `ui-site-check` from `scripts/site/`, the command that the package ships for every site, and runs `scripts/check_site.ts`. The site is a small prerendered app with the shared parts and made-up values, because the playground is a single page app and shows no hydration fault. The script starts static-server on the build with six sets of settings and fails on a console error, such as a hydration mismatch, a policy violation, a page error or a failed request.

The text in `app/components/legal/` and `app/legal/` is legal text. It is taken over from a source, never invented. A changed sentence needs German and English, a comment `legal-change: <id>` in both and the confirmation of the owner. `tests/test_legal_text.py` compares the ids.

## Commits and pull requests

- Conventional Commit: `type(scope): subject`, at most 72 characters.
- Every commit is signed and has a `Signed-off-by` line: `git commit -s`.
- Three checks guard this: `commit-subjects` (the subject form), `commit-signoff` (the `Signed-off-by` line) and `commit-signatures` (GitHub reports every commit as verified).
- One feature per pull request, with its tests and its documentation.
- Pull requests are squash merged.

The account checks in `check:web-pages` capture the identity dialog and a password change at 390, 1440 and 2560 pixels in light and dark. They write PNG files to `.playground/.output/identity-confirmation` or the directory set by `UI_IDENTITY_SCREENSHOTS`.
