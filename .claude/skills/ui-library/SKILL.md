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

- The library is a Nuxt layer that ships its source files. It is published to npmjs.com and GitHub Packages with the same version.
- `app/components/ui/` holds the unmodified output of the pinned shadcn-vue CLI. Only `task generate` changes it.
- `app/components/custom/` holds the own components, with the prefix `Custom`.
- `app/components/legal/` and `app/legal/` hold legal text, all rights reserved. A changed sentence needs both languages, a `legal-change: <id>` comment in each and the confirmation of the owner.
- `app/csp/` holds replacements for modules that write styles, which a strict content security policy blocks. `app/csp/plugin.ts` swaps them in. When an update changes `ui/chart/ChartStyle.vue`, `ui/chart/utils.ts` or `styles/css.js` of unovis, compare the replacement.
- `app/plugins/` holds the Nuxt plugins that every app with the layer runs.
- `app/assets/css/tokens.css` is the only place with color values. Every token has a light and a dark value.
- An upstream component with fixed text is wrapped in `app/components/custom/`, and the text becomes a required prop. A part that cannot be wrapped is listed with a reason under `gaps` in `scripts/upstream_text.json`.

## An own component

- Works with keyboard. Has a visible focus ring.
- Takes every label from the caller. Only `CustomStructuredSiteFooter` takes the German and English license wording and fixed attribution with the current year from `app/footer-license.ts`. The legal pages take their text from `app/legal/`.
- Uses tokens only. Works in light and dark.
- Is shown on `.playground/app/pages/custom.vue` with every variant and state.
- Is described in `docs/custom-components.md`. One that replaces an upstream component is also in the table of `docs/components.md`.

## Releases

- A changed prop or a removed component is a breaking change: `!` after the type and a `BREAKING CHANGE:` footer.
- A change of how an app uses the library also changes `skills/use-ui/SKILL.md`.
- A change of that skill is a `fix` or `feat` commit. Plugin users get it with the next release.

## Never

- Edit a file in `app/components/ui/` by hand.
- A color, font or radius of one product in the library. The app overrides tokens.
- Business logic or an API call in a component.

## Check

- `task check` passes.
- `task dev`: look at the component in light and dark, with keyboard only.
