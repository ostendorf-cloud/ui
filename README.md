<div align="center">

<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/wordmark-dark.svg">
    <img src=".github/assets/wordmark.svg" alt="ui" height="48">
  </picture>
</h1>

**A shared UI library for Nuxt web apps: the components of shadcn-vue, own components and neutral default tokens, shipped as a Nuxt layer**

[![Release](https://img.shields.io/github/v/release/ostendorf-cloud/ui?style=flat-square&labelColor=24292f&color=00656e)](https://github.com/ostendorf-cloud/ui/releases/latest)
[![License](https://img.shields.io/badge/license-Apache--2.0-00656e?style=flat-square&labelColor=24292f)](LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/ostendorf-cloud/ui/check.yaml?label=CI&style=flat-square&labelColor=24292f)](https://github.com/ostendorf-cloud/ui/actions/workflows/check.yaml)
[![Scorecard](https://img.shields.io/ossf-scorecard/github.com/ostendorf-cloud/ui?label=scorecard&style=flat-square&labelColor=24292f&color=00656e)](https://scorecard.dev/viewer/?uri=github.com/ostendorf-cloud/ui)

**[📚 Documentation](docs/using-in-an-app.md)** · **[🤝 Contributing](CONTRIBUTING.md)** · **[🔒 Security](SECURITY.md)**

</div>

---

## ✨ What it is

`@ostendorf-cloud/ui` is a Nuxt layer with the components of [shadcn-vue](https://www.shadcn-vue.com), own components and neutral color tokens for light and dark. Your apps share one set of components and one version number.

- The components of shadcn-vue come unmodified in `app/components/ui/` and update with the package.
- The own components in `app/components/custom/` hold no text. You pass every label as a prop, so the app owns its language. The legal pages are the exception: they bring German and English text.
- [Account controls](docs/using-in-an-app.md#profile-names-providers-and-sessions) support separate profile names, linked provider account links and browser session management with accounts-go v0.8.0. Apps opt in with translated labels.
- [Shared parts of a site](docs/using-in-an-app.md#shared-parts-of-a-site) add the stored language, a start page, a header, a footer, and an imprint and a privacy page. Each one is optional.
- Your app sets its brand by overriding the CSS variables of the tokens. It never edits a component.

With shadcn-vue alone, the CLI copies the components into each app. You can edit them there, and every app updates by hand. This layer fits when several apps should look the same and update together, and it does not fit when you need to change a component in one app.

## 📋 What you need

- Nuxt 4.7.1 or later and Vue 3.5 or later.
- TypeScript 5 or 6 as a dependency of your app, because Vue resolves the prop types of the components with it.
- Node.js 26 or later, as in `engines` of the package.
- Tailwind 4. The package depends on `tailwindcss` 4.3 and `@tailwindcss/vite`, so you install neither.

## 📦 Install

The package is on npmjs.com. No token and no `.npmrc` are needed:

```sh
pnpm add @ostendorf-cloud/ui
```

If pnpm stops because it ignored the esbuild build script, run `pnpm approve-builds esbuild`. Then run `pnpm add @ostendorf-cloud/ui` again.

The same version is on GitHub Packages. That registry asks for a token on every install, also for a public package, see [Get the package](docs/using-in-an-app.md#get-the-package).

## 🚀 Quick start

Extend the layer in `nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  extends: ['@ostendorf-cloud/ui'],
})
```

Use a component in `app/app.vue`:

```vue
<template>
  <UiButton>Save</UiButton>
</template>
```

Run `pnpm nuxt dev`. The page shows a button in the neutral default tokens.

## 📚 Documentation

- [Use the library in an app](docs/using-in-an-app.md)
- [Components of the library](docs/components.md)
- [Own components](docs/custom-components.md)
- [Composables](docs/composables.md)
- [Releases and updates](docs/releases.md)
- [Skill for coding agents](docs/using-in-an-app.md#skill-for-coding-agents)

## 🤝 Contributing

Setup, the checks and the playground are in [CONTRIBUTING.md](CONTRIBUTING.md).

## 📄 License

[Apache-2.0](LICENSE). The components under `app/components/ui/` come from shadcn-vue and stay under the MIT license, see [NOTICE](NOTICE). The legal texts under `app/components/legal/` and `app/legal/` are content, all rights reserved, so the Apache license does not cover them.
