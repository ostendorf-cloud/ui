# Seitenlayout prüfen

Prüfe das Layout bei jedem Pull Request, der eine Seite ändert. Für die Durchsicht verwendest du die Messwerte. Du brauchst keine Bildschirmfotos zu vergleichen.

Installiere Playwright in deiner App. Übergib `checkLayout` die Playwright-Seite und die Adressen der Seiten, die du prüfen willst.

```ts
import { checkLayout } from '@ostendorf-cloud/ui/scripts/layout.mjs'

await checkLayout(
  page,
  ['https://example.com/orders', 'https://example.com/settings'],
  async (page) => {
    await page.locator('main h1').waitFor()
  },
)
```

Lass die App im Test das Farbschema des Systems übernehmen. Die Prüfung öffnet jede Seite einmal im hellen und einmal im dunklen Modus. Die optionale Funktion wartet nach jedem Aufruf, bis die Daten da sind. Danach misst die Prüfung das Layout bei 390, 1280, 1920 und 2560 Pixeln Breite und meldet alle Fehler zusammen.

Die Prüfung erkennt Karten, Seitenrahmen und Menüs der Bibliothek. Für eigene Elemente kennzeichnest du Karten mit `data-layout-card`, Inhaltsspalten mit `data-layout-column` und Seitenrahmen mit `data-layout-frame`. Braucht ein Feld mehr Platz, gib den Grund an, etwa `data-layout-wide="Vollständiger Pfad für den Import"`. Gib bei eigenen Bedienelementen in `data-layout-control="user-menu language sign-out"` nur die Funktionen an, die das Element hat.

Rufe vor `checkLayout` die Funktion `checkLayoutCoverage('app/pages', urls)` auf. Sie prüft, ob für jede Nuxt-Seitendatei eine Adresse gemessen wird. Für `index.vue` gilt die Route des Ordners. Gib für dynamische oder eigene Routen in `routes` einen konkreten Pfad an. Als Schlüssel dient der relative Dateiname. Gib in `exceptions` für jede ausgelassene Datei einen Grund an.

Bei 1920 und 2560 Pixeln darf der Seiteninhalt höchstens 1280 Pixel breit sein. Für Einstellungen und Konto gilt eine Grenze von 880 Pixeln. Die Prüfung misst auch Inhalte ohne Seitenrahmen. Bei der Breite und der Zentrierung im Bereich neben der Navigation gilt eine Toleranz von einem Pixel. Der äußere Seitenrahmen richtet sich an der Mitte des nutzbaren Bereichs von `main` aus, auch wenn ein weiteres Element den Rahmen umschließt. Endet die Route auf `/settings` oder `/account`, gilt die Grenze von 880 Pixeln auch ohne markierten Rahmen. Leserahmen behalten ihre Textbreite. Listen füllen ihre Inhaltsspalte im begrenzten Rahmen aus.

Die Einstellungsgruppen stehen als Reiter über den Karten und lassen sich bei Bedarf seitlich scrollen. Kennzeichne eigene Gruppennavigation mit `data-layout-settings-tabs`. Setze bei `CustomSettingsRow` den Text in den Standard-Slot und die Bedienelemente in den Slot `control`. Setze bei eigenen Zeilen `data-layout-settings-row` und `data-layout-label`. In den beiden breiten Ansichten schließt das letzte Bedienelement am rechten Rand des Karteninhalts ab. Vor einem Schalter kann ein Betragsfeld stehen. Der Schalter darf höchstens eine Kartenbreite von seiner Beschriftung entfernt sein. Stehen Kacheln von `CustomMark` in den Zeilen einer Karte untereinander, müssen sie links auf einer Linie liegen.

Im Modellbereich kannst du mit dem optionalen Slot `scope` zwischen Person und Haushalt wechseln. Setze den Stand der Einwilligung in `consent-status`. Der Slot `sharing-details` öffnet längere Hinweise unter den drei Spalten. Mit `automation` kannst du einen Regler für die Mindestpunktzahl einfügen. Speichere Änderungen in der App und zeige das Ergebnis im Slot an.

Verwende in den Zeilen einer Liste und in benachbarten Listen dieselben Bedienelemente. Stecken zusammengehörige Listen in getrennten Containern, setze `data-layout-rows` am gemeinsamen Elternelement. Kennzeichne jede Zeile mit einem stabilen Schlüssel aus Typ und Kennung, etwa `data-layout-record="order:7"`. Die Prüfung erkennt auch doppelte Einträge, wenn die Zeilen jeweils einen einzelnen Link zur selben lokalen Detailseite enthalten. Gleicher Text allein zählt nicht als Beleg.

Aktiviere `templates` aus der ESLint-Konfiguration der Bibliothek. Die Regel meldet Schaltflächen, deren Beschriftung zwischen Aktivieren und Deaktivieren wechselt. Verwende dafür einen Schalter mit gleichbleibender Beschriftung.
