---
name: ui-library
description: 'Rules for changing this library: upstream shadcn-vue components, own components, tokens, updates, releases. Use when adding, changing or updating a component.'
paths: 'app/components/**, app/csp/**, app/assets/css/**, .playground/**, components.json, scripts/upstream_text.json'
license: Apache-2.0
metadata:
  internal: true
---

# ui-library

## Layout

- Change pinned shadcn-vue output in `app/components/ui/` only through `task generate`.
- Wrap fixed upstream text in `app/components/custom/` with required props.
- Record exceptions and reasons under `gaps` in `scripts/upstream_text.json`.
- When updating `ui/chart/ChartStyle.vue`, `ui/chart/utils.ts` or Unovis `styles/css.js`, compare the CSP replacements in `app/csp/`. Check the swaps in `app/csp/plugin.ts`.
- Keep shared Nuxt plugins in `app/plugins/`.
- Define colors only in `app/assets/css/tokens.css`. Supply light and dark values for every token.
- Treat `app/components/legal/` and `app/legal/` as reserved legal text. Get user confirmation for changed sentences. Add `legal-change: <id>` comments in both languages.

## Components

- Prefix components in `app/components/custom/` with `Custom`.
- Support keyboard navigation with visible focus rings.
- Take labels from callers.
- Use `app/footer-license.ts` only for the German and English license wording and fixed attribution with the current year in `CustomStructuredSiteFooter`.
- Take legal page text from `app/legal/`.
- Use theme tokens in both modes.
- Show every variant and state in `.playground/app/pages/custom.vue`.
- Document components in `docs/custom-components.md`. List upstream replacements in `docs/components.md`.

## Releases

- Mark changed props and removed components with `!` and a `BREAKING CHANGE:` footer.
- Update `skills/use-ui/SKILL.md` when usage changes. Commit skill changes as `fix` or `feat`.

## Never

- Add product colors, fonts or radii to the layer.
- Put business logic or API calls in components.

## Check

- Run `task check`.
- Run `task dev` and inspect both themes with the keyboard alone.
