# Package setup and branding

## Set up

- Add the package from npmjs.com: `pnpm add @ostendorf-cloud/ui`. It needs no `.npmrc` and no token.
- Only an install from GitHub Packages needs `@ostendorf-cloud:registry=https://npm.pkg.github.com` in the `.npmrc` of the app and a token. The token never goes into the repository.
- Extend the layer in `nuxt.config.ts`: `extends: ['@ostendorf-cloud/ui']`.
- The app has `typescript` 5 or 6 as a dependency.
- The layer brings Tailwind 4 and registers its own source. Add no `@source` for the library and no second Tailwind setup.
- Put `UiTooltipProvider` once around the content in `app.vue`. A `UiTooltip` with no provider above it fails with error 500. `UiSidebarProvider` brings its own.

## Brand

- Override the CSS variables of `app/assets/css/tokens.css` of the package in a CSS file of the app, for light in `:root` and for dark in `.dark`.
- `@nuxtjs/color-mode` comes with the layer and sets the class `dark` on `html`. Do not configure it again, also not `persistOnLoad`: the layer stores `ui-color-mode` only after the visitor chose light or dark, and removes it for system.

## Lint

- Add both configs from `app/eslint.mjs` to the Nuxt lint config.
