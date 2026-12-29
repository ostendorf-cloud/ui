# Components of the library

The library has three kinds of components. The upstream components come from shadcn-vue and have the prefix `Ui`. The own components have the prefix `Custom`. The blocks of legal text have the prefix `Legal`, see [Legal pages](custom-components.md#legal-pages). An app uses all of them without an import, because Nuxt registers them from the layer.

## Upstream components

The folder `app/components/ui/<group>/` holds one group. Nuxt registers component exports from the group's `index.ts` with the `Ui` prefix. For example, `DialogContent` is `UiDialogContent`, and the Sonner component is `UiToaster` because its export is `Toaster`. The files are unmodified output of the shadcn-vue CLI, and `task check:upstream` fails when a file differs from its checksum.

**Deutsch.** Nuxt registriert die Komponenten, die die `index.ts` der jeweiligen Gruppe exportiert, mit dem Präfix `Ui`. Sonner exportiert die Komponente als `Toaster`. Verwende deshalb `UiToaster`.

The props, slots and events of a component are the ones of shadcn-vue. Read them in the source file of the component or on the page of its group at shadcn-vue.com, which has examples. The library has these groups:

- [`accordion`](https://www.shadcn-vue.com/docs/components/accordion)
- [`alert`](https://www.shadcn-vue.com/docs/components/alert)
- [`alert-dialog`](https://www.shadcn-vue.com/docs/components/alert-dialog)
- [`aspect-ratio`](https://www.shadcn-vue.com/docs/components/aspect-ratio)
- [`attachment`](https://www.shadcn-vue.com/docs/components/attachment)
- [`avatar`](https://www.shadcn-vue.com/docs/components/avatar)
- [`badge`](https://www.shadcn-vue.com/docs/components/badge)
- [`breadcrumb`](https://www.shadcn-vue.com/docs/components/breadcrumb)
- [`bubble`](https://www.shadcn-vue.com/docs/components/bubble)
- [`button`](https://www.shadcn-vue.com/docs/components/button)
- [`button-group`](https://www.shadcn-vue.com/docs/components/button-group)
- [`calendar`](https://www.shadcn-vue.com/docs/components/calendar)
- [`card`](https://www.shadcn-vue.com/docs/components/card)
- [`carousel`](https://www.shadcn-vue.com/docs/components/carousel)
- [`chart`](https://www.shadcn-vue.com/docs/components/chart)
- [`checkbox`](https://www.shadcn-vue.com/docs/components/checkbox)
- [`code-block`](https://www.shadcn-vue.com/docs/components/code-block)
- [`collapsible`](https://www.shadcn-vue.com/docs/components/collapsible)
- [`combobox`](https://www.shadcn-vue.com/docs/components/combobox)
- [`command`](https://www.shadcn-vue.com/docs/components/command)
- [`context-menu`](https://www.shadcn-vue.com/docs/components/context-menu)
- [`dialog`](https://www.shadcn-vue.com/docs/components/dialog)
- [`drawer`](https://www.shadcn-vue.com/docs/components/drawer)
- [`dropdown-menu`](https://www.shadcn-vue.com/docs/components/dropdown-menu)
- [`empty`](https://www.shadcn-vue.com/docs/components/empty)
- [`field`](https://www.shadcn-vue.com/docs/components/field)
- [`form`](https://www.shadcn-vue.com/docs/components/form)
- [`hover-card`](https://www.shadcn-vue.com/docs/components/hover-card)
- [`input`](https://www.shadcn-vue.com/docs/components/input)
- [`input-group`](https://www.shadcn-vue.com/docs/components/input-group)
- [`input-otp`](https://www.shadcn-vue.com/docs/components/input-otp)
- [`item`](https://www.shadcn-vue.com/docs/components/item)
- [`kbd`](https://www.shadcn-vue.com/docs/components/kbd)
- [`label`](https://www.shadcn-vue.com/docs/components/label)
- [`marker`](https://www.shadcn-vue.com/docs/components/marker)
- [`menubar`](https://www.shadcn-vue.com/docs/components/menubar)
- [`message`](https://www.shadcn-vue.com/docs/components/message)
- [`message-scroller`](https://www.shadcn-vue.com/docs/components/message-scroller)
- [`native-select`](https://www.shadcn-vue.com/docs/components/native-select)
- [`navigation-menu`](https://www.shadcn-vue.com/docs/components/navigation-menu)
- [`number-field`](https://www.shadcn-vue.com/docs/components/number-field)
- [`pagination`](https://www.shadcn-vue.com/docs/components/pagination)
- [`pin-input`](https://www.shadcn-vue.com/docs/components/pin-input)
- [`popover`](https://www.shadcn-vue.com/docs/components/popover)
- [`progress`](https://www.shadcn-vue.com/docs/components/progress)
- [`questionnaire`](https://www.shadcn-vue.com/docs/components/questionnaire)
- [`radio-group`](https://www.shadcn-vue.com/docs/components/radio-group)
- [`range-calendar`](https://www.shadcn-vue.com/docs/components/range-calendar)
- [`resizable`](https://www.shadcn-vue.com/docs/components/resizable)
- [`scroll-area`](https://www.shadcn-vue.com/docs/components/scroll-area)
- [`select`](https://www.shadcn-vue.com/docs/components/select)
- [`separator`](https://www.shadcn-vue.com/docs/components/separator)
- [`sheet`](https://www.shadcn-vue.com/docs/components/sheet)
- [`sidebar`](https://www.shadcn-vue.com/docs/components/sidebar)
- [`skeleton`](https://www.shadcn-vue.com/docs/components/skeleton)
- [`slider`](https://www.shadcn-vue.com/docs/components/slider)
- [`sonner`](https://www.shadcn-vue.com/docs/components/sonner)
- [`spinner`](https://www.shadcn-vue.com/docs/components/spinner)
- [`stepper`](https://www.shadcn-vue.com/docs/components/stepper)
- [`switch`](https://www.shadcn-vue.com/docs/components/switch)
- [`table`](https://www.shadcn-vue.com/docs/components/table)
- [`tabs`](https://www.shadcn-vue.com/docs/components/tabs)
- [`tags-input`](https://www.shadcn-vue.com/docs/components/tags-input)
- [`textarea`](https://www.shadcn-vue.com/docs/components/textarea)
- [`toggle`](https://www.shadcn-vue.com/docs/components/toggle)
- [`toggle-group`](https://www.shadcn-vue.com/docs/components/toggle-group)
- [`tooltip`](https://www.shadcn-vue.com/docs/components/tooltip)
- [`trace`](https://www.shadcn-vue.com/docs/components/trace)

The sibling files `index.ts`, `use*.ts` and `utils.ts` of a group export types, constants and composables. See [Composables](composables.md).

## Upstream parts with fixed English text

Some upstream parts hold an English word that no prop changes, for example the hidden label "Close" of a dialog. The library replaces each of them with an own component that takes the text as a prop. Use the own component in an app that is not English only.

| Upstream component                                                                                                          | Use instead                                                                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `UiBreadcrumb`                                                                                                              | `CustomBreadcrumb`                                                                                                                              |
| `UiCarousel`, `UiCarouselItem`, `UiCarouselNext`, `UiCarouselPrevious`                                                      | `CustomCarousel`, `CustomCarouselItem`, `CustomCarouselNext`, `CustomCarouselPrevious`                                                          |
| `UiCommandDialog`                                                                                                           | `CustomCommandDialog`                                                                                                                           |
| `UiDialogContent`, `UiDialogFooter`, `UiDialogScrollContent`                                                                | `CustomDialogContent`, `CustomDialogFooter`, `CustomDialogScrollContent`                                                                        |
| `UiMessageScrollerButton`, `UiMessageScrollerViewport`                                                                      | `CustomMessageScrollerButton`, `CustomMessageScrollerViewport`                                                                                  |
| `UiPagination` with its first, last, previous, next and ellipsis parts                                                      | `CustomPagination`                                                                                                                              |
| `UiQuestionnaireNext`, `UiQuestionnairePrevious`, `UiQuestionnaireProgress`, `UiQuestionnaireSkip`, `UiQuestionnaireSubmit` | `CustomQuestionnaireNext`, `CustomQuestionnairePrevious`, `CustomQuestionnaireProgress`, `CustomQuestionnaireSkip`, `CustomQuestionnaireSubmit` |
| `UiSheetContent`                                                                                                            | `CustomSheetContent`                                                                                                                            |
| `UiSidebarRail`, `UiSidebarTrigger`                                                                                         | `CustomSidebarRail`, `CustomSidebarTrigger`                                                                                                     |
| `UiSpinner`                                                                                                                 | `CustomSpinner`                                                                                                                                 |

The props, slots and events of the own components are in [Own components](custom-components.md).

Three upstream parts still hold fixed English text and have no replacement. They are listed with a reason under `gaps` in `scripts/upstream_text.json`:

- `UiBreadcrumbEllipsis` hides its text from assistive technology, so nobody hears it.
- `UiCodeBlockCopyButton` fixes its accessible name and its live region text.
- `UiSidebar` fixes the title and the description of its sheet on small screens.

## Playground

`task dev` starts a playground that shows the components on one page per topic: actions, conversation, custom, data, forms, navigation and overlays. The pages are in `.playground/app/pages/`, and each one is a working example of how the components compose.
