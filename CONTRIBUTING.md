# Contributing

## Set up

```sh
mise install
git config core.hooksPath hooks/git
```

The commit hook needs `python3` on the path.

The rules for changing a component are in [`.claude/skills/ui-library/SKILL.md`](.claude/skills/ui-library/SKILL.md), and Claude Code loads them by itself.

## Checks

```sh
task check
```

Each check is its own task named `check:<name>`. CI runs one job per check, named like the check. Every check job is a required status of the default branch.

`check:gitignore` fails when the `.gitignore` differs from the stacks in its managed region. `task gitignore:sync` renders the region again after a tool update. Add own lines below the region, with a comment that says why.

`check:web-csp` serves the built playground under the content security policy of static-server 0.2.0 and drives the header controls, the chart page, the page `/csp` and the dialog footer on `/custom` in Chromium. It checks that no color mode is stored before a choice, that a choice is stored before the browser is idle, and that System removes the entry. It also compares the style texts in `nuxt.config.ts` with the installed reka-ui. When a reka-ui update changes a text, copy the new text to `nuxt.config.ts`. `pnpm exec playwright install chromium` downloads the browser. On a CI runner, `pnpm exec playwright install-deps chromium` installs its system libraries.

`check:web-pages` opens every page under `.playground/app/pages` of the built playground in Chromium, without a content security policy. It fails on a console error, a page error, a failed request, a response of 400 or more, and on a page without exactly one `h1` inside `main`. It also fails on a dynamic route such as `[id].vue`, because it has no value for the parameter. It needs the same browser as `check:web-csp`.

## Commits and pull requests

- Conventional Commit: `type(scope): subject`, at most 72 characters.
- Every commit is signed and has a `Signed-off-by` line: `git commit -s`.
- Three checks guard this: `commit-subjects` (the subject form), `commit-signoff` (the `Signed-off-by` line) and `commit-signatures` (GitHub reports every commit as verified).
- One feature per pull request, with its tests and its documentation.
- Pull requests are squash merged.
