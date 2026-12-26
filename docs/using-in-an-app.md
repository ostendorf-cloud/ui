# Use the library in an app

## Get the package

The package is published to npmjs.com and to GitHub Packages under the scope `@ostendorf-cloud`, with the same version on both.

From npmjs.com, add the package. The install needs no token and no `.npmrc`. Each version on npmjs.com carries a provenance statement that links it to the release workflow and the commit:

```sh
pnpm add @ostendorf-cloud/ui
```

The rest of this section is for GitHub Packages, which asks for a token on every install. The app maps the scope to the registry in its own `.npmrc`. The file holds no credential:

```ini
@ostendorf-cloud:registry=https://npm.pkg.github.com
```

pnpm does not expand environment variables in credential keys of a repository `.npmrc`. It ignores such a line and warns, because a repository could otherwise send the token of a build to another registry. The token has to come from outside the repository, in one of the ways that pnpm supports, see [pnpm.io/npmrc](https://pnpm.io/npmrc). The token needs the `read:packages` scope.

- On a machine of a person, save the token to the user configuration of pnpm. It stays out of the repository:

  ```sh
  pnpm config set //npm.pkg.github.com/:_authToken "$TOKEN"
  ```

- In GitHub Actions, run the same command in a step before the install, with the token from the environment of the job. Give the job `packages: read`:

  ```yaml
  - run: pnpm config set //npm.pkg.github.com/:_authToken "$NODE_AUTH_TOKEN"
    env:
      NODE_AUTH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
  ```

- In a container build, pass the token as a build secret and give it to the install command only, through an environment variable named after the key. This keeps it out of the image:

  ```sh
  env "pnpm_config_//npm.pkg.github.com/:_authToken=$(cat /run/secrets/npm_token)" pnpm install
  ```

Then add the package:

```sh
pnpm add @ostendorf-cloud/ui
```

## Extend the layer

The library is a Nuxt layer. An app extends it:

```ts
export default defineNuxtConfig({
  extends: ['@ostendorf-cloud/ui'],
})
```

- The app needs `typescript` as a dependency, because Vue resolves the prop types of the components with it.
- The upstream components are available as `UiButton`, `UiCard` and so on. The own components are available as `CustomThemeSwitch` and so on. They hold no text: every label is a prop. A header places the language switch and the theme switch with `CustomHeaderControls`, not as two separate controls. If the app wraps the theme switch in `ClientOnly` with a fallback of a fixed width, the fallback is one icon button now (`size-9`).
- The layer loads Tailwind 4 and scans its own components, so the app needs no extra source rule for the library.
- The app sets its brand by overriding the CSS variables of the tokens in its own CSS, loaded after the layer. It never changes a component. The tokens are in `app/assets/css/tokens.css`.
- Colors are semantic variables with a light and a dark value. The theme is set by `@nuxtjs/color-mode` with the class `dark` on the `html` element. The layer configures it and stores the color mode only after the visitor chose light or dark, so the app sets no `colorMode` options, also not `persistOnLoad`.

`UiTooltip` needs a `UiTooltipProvider` above it. Without one, the page fails with error 500 and the message "Injection `Symbol(reka-ui…:TooltipProviderContext)` not found". Put the provider once around the content of the app in `app.vue`:

```vue
<template>
  <UiTooltipProvider>
    <NuxtPage />
  </UiTooltipProvider>
</template>
```

`UiSidebarProvider` brings its own provider, so tooltips inside it work without this one.

## Content security policy

The charts, the resizable panels, the scroll area, the select and the combobox work under the content security policy of [static-server](https://github.com/ostendorf-cloud/static-server): `style-src 'self'` plus the hashes of the served document. The app configures nothing for it.

For the charts, a Vite plugin of the layer replaces the modules which write styles, so they work without a hash. For the other four, the layer adds `<style media="not all">` elements to the head. They style nothing, and their hashes allow the elements with the same text that reka-ui adds at run time. A policy that does not hash the document needs the hashes of these elements added by hand. The splitter still reports one violation for an empty style element when it sets a cursor, and the cursor changes all the same.

At run time, `componentToString` returns an element, although its type says `string`. Pass the result to the `template` of `UiChartCrosshair`, or use it as a function in the `triggers` of `UiChartTooltip`. Both accept an element. Do not treat it as text.

## Skill for coding agents

The skill `use-ui` tells a coding agent how an app uses the library: install, layer, component names, labels and tokens. Install it in one of two ways, one of them is enough.

As a plugin, for Claude Code:

```sh
claude plugin marketplace add ostendorf-cloud/ui
claude plugin install ui@ui
```

With `npx skills`, run in the folder of the app, for Claude Code, Codex and Antigravity:

```sh
npx skills add ostendorf-cloud/ui --skill use-ui -a claude-code -a codex -a antigravity
```

## Next

- [Components of the library](components.md) lists the upstream groups and which own component replaces which.
- [Own components](custom-components.md) has the props of every `Custom` component.
- [Composables](composables.md) has the hooks such as `useSidebar`.
