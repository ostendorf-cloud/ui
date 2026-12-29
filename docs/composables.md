# Composables

The layer has no `app/composables/` folder, so Nuxt imports none of these automatically. Each composable belongs to one group of upstream components and comes from its `index.ts`. The layer sets the alias `#ui` to its `app/` folder, and an app that extends the layer can use it:

```ts
import { useSidebar } from '#ui/components/ui/sidebar'
```

Every composable that reads a context throws an error when you call it outside the component that provides the context.

## useSidebar

From `#ui/components/ui/sidebar`. Call it inside `UiSidebarProvider`. It returns:

| Name            | Type                                     | Description                                                         |
| --------------- | ---------------------------------------- | ------------------------------------------------------------------- |
| `state`         | `ComputedRef<'expanded' \| 'collapsed'>` | State of the sidebar on large screens                               |
| `open`          | `Ref<boolean>`                           | Whether the sidebar is open on large screens                        |
| `setOpen`       | `(value: boolean) => void`               | Opens or closes it                                                  |
| `isMobile`      | `Ref<boolean>`                           | True below 768 pixels                                               |
| `openMobile`    | `Ref<boolean>`                           | Whether the sheet of the sidebar is open on small screens           |
| `setOpenMobile` | `(value: boolean) => void`               | Opens or closes the sheet                                           |
| `toggleSidebar` | `() => void`                             | Toggles the sheet on small screens and the sidebar on large screens |

## useCarousel

From `#ui/components/ui/carousel`. Call it inside `UiCarousel` or `CustomCarousel`. It returns `carouselRef`, `carouselApi`, `canScrollPrev`, `canScrollNext`, `scrollPrev`, `scrollNext` and `orientation`. `carouselApi` is the Embla API of the carousel. The default slot of the carousel gives you the same values.

## useFormField

From `#ui/components/ui/form/useFormField`. Call it inside a `FormField` of vee-validate, which `#ui/components/ui/form` exports as `FormField`. To get IDs for the item, description and message, also put the caller inside a `FormItem` from the same group. It returns the `id`, the `name`, the ids `formItemId`, `formDescriptionId` and `formMessageId`, and the field state `valid`, `isDirty`, `isTouched` and `error`. The form parts of the library use it to connect a label, a control and a message.

**Deutsch.** Rufe `useFormField` innerhalb von `FormField` auf. Wenn du die IDs für das Element, die Beschreibung und die Meldung brauchst, setze die aufrufende Komponente zusätzlich in ein `FormItem`. Beide Komponenten kommen aus `#ui/components/ui/form`.

## useHighlightedCode

From `#ui/components/ui/code-block`.

```ts
const lines = useHighlightedCode(code, 'ts')
```

It takes the code and the language, each as a value, a ref or a getter. It returns a computed list of lines, and each line is a list of `HighlightedToken`. The server renders plain lines. The browser loads the highlighter and then highlights them. While the code grows, only the new lines are tokenized.

## useMessageScroller, useMessageScrollerScrollable and useMessageScrollerVisibility

From `#ui/components/ui/message-scroller`. Call them inside `UiMessageScroller`.

| Composable                       | Returns                                                                                                                                                                                                                                                   |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useMessageScroller()`           | `scrollToStart(options?)`, `scrollToEnd(options?)` and `scrollToMessage(id, options?)`. Each returns a boolean. `options.behavior` is a `ScrollBehavior`. `scrollToMessage` also takes `align` (`start`, `center`, `end` or `nearest`) and `scrollMargin` |
| `useMessageScrollerScrollable()` | A ref of `{ start: boolean, end: boolean }`, true when more content lies in that direction                                                                                                                                                                |
| `useMessageScrollerVisibility()` | A ref of `{ currentAnchorId, visibleMessageIds }`. The tracking runs while the component that calls it lives                                                                                                                                              |

## useChart

From `#ui/components/ui/chart`. Call it inside `UiChartContainer`. It returns the `id` of the chart and the `config` ref. The type `ChartConfig` maps a series key to a `label`, an `icon` and either a `color` or a `theme` with a `light` and a `dark` color.

## useCommand and useCommandGroup

From `#ui/components/ui/command`. Call `useCommand` inside `UiCommand`. It returns `allItems`, `allGroups` and `filterState`, which holds the search text and the filtered counts, items and groups. Call `useCommandGroup` inside `UiCommandGroup`. It returns the `id` of the group.

## injectQuestionnaireRootContext and injectQuestionnaireItemContext

From `#ui/components/ui/questionnaire`. They read the context of `UiQuestionnaire` and of `UiQuestionnaireItem`. `CustomQuestionnaireProgress` reads `current` and `total` of the root context. The question types `QuestionnaireItemDefinition`, `QuestionnaireChoiceDefinition`, `QuestionnaireInputType`, `QuestionnaireItemStatus` and `QuestionnaireShortcutMode` come from the same path.
