# Use the library in an app

The library is a Nuxt layer. An app extends it:

```ts
export default defineNuxtConfig({
  extends: ['@ostendorf-cloud/ui'],
})
```

- The app needs `typescript` as a dependency, because Vue resolves the prop types of the components with it.
- The upstream components are available as `UiButton`, `UiCard` and so on.
- The layer loads Tailwind 4 and scans its own components, so the app needs no extra source rule for the library.
- The app sets its brand by overriding the CSS variables of the tokens in its own CSS, loaded after the layer. It never changes a component. The tokens are in `app/assets/css/tokens.css`.
- Colours are semantic variables with a light and a dark value. The theme is set by `@nuxtjs/color-mode` with the class `dark` on the `html` element.
