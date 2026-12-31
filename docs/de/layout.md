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

`CustomPageFrame` zentriert die Rahmen `full` und `split` bis zu einer Breite von 1280 Pixeln und `settings` bis zu 1040 Pixeln. Mit einer Klasse wie `max-w-5xl` kannst du die maximale Breite ändern. `CustomSettingsCard` zeigt Titel und Beschreibung über dem Inhalt. Setze bei `CustomSettingsRow` den Text in den Standard-Slot und die Bedienelemente in den Slot `control`. Die Layoutprüfung meldet einen Schalter, wenn er weiter von seiner Beschriftung entfernt liegt, als die Karte breit ist.

Verwende in den Zeilen einer Liste und in benachbarten Listen dieselben Bedienelemente. Stecken zusammengehörige Listen in getrennten Containern, setze `data-layout-rows` am gemeinsamen Elternelement. Kennzeichne jede Zeile mit einem stabilen Schlüssel aus Typ und Kennung, etwa `data-layout-record="order:7"`. Die Prüfung erkennt auch doppelte Einträge, wenn die Zeilen jeweils einen einzelnen Link zur selben lokalen Detailseite enthalten. Gleicher Text allein zählt nicht als Beleg.

Aktiviere `templates` aus der ESLint-Konfiguration der Bibliothek. Die Regel meldet Schaltflächen, deren Beschriftung zwischen Aktivieren und Deaktivieren wechselt. Verwende dafür einen Schalter mit gleichbleibender Beschriftung.
