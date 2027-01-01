# App-Bausteine

Die [Beispielseite](../../.playground/app/pages/app-parts.vue) zeigt die Bausteine zusammen.

| Komponente                              | Einsatz                                                                                                                                                                                                |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `CustomMark`                            | Zeigt ein Logo, ein Symbol oder Initialen. Ein gleichbleibender Schlüssel bestimmt die Farbe. Mit `tone` kannst du eine von neun Farben vorgeben. `soft` zeigt ein farbiges Symbol auf getöntem Grund. |
| `CustomFigureStrip`                     | Zeigt bis zu vier Kennzahlen in einer Karte. Mit `tone="income"` erscheint der Wert grün.                                                                                                              |
| `CustomDetailList`                      | Fasst Zeilen in einer Karte zusammen und richtet die Spalten aus.                                                                                                                                      |
| `CustomDetailRow`                       | Öffnet Details zur ganzen Zeile. Beschriftete Spalten rücken auf schmalen Bildschirmen unter den Titel. Eigene Schaltflächen für Entscheidungen kommen in den Slot `decision`.                         |
| `CustomConnectionTile`, `CustomAddTile` | Zeigen eine Verbindung mit Zugang, Konten, letzter Synchronisierung und Status oder bieten eine neue Verbindung an. Mit `action` ersetzt du den Pfeil durch eine Schaltfläche.                         |
| `CustomChoiceTiles`                     | Bietet eine Auswahl mit kurzen Erklärungen.                                                                                                                                                            |
| `CustomDetailPanel`                     | Öffnet Details am rechten Rand und füllt auf dem Handy den Bildschirm. Für einen teilbaren Link übergib einen öffentlichen Wert als Abfrageparameter.                                                  |
| `CustomListMenu`                        | Zeigt Optionen zum Gruppieren und Sortieren in einem Menü.                                                                                                                                             |

## Einstellungsgruppen

In `CustomSettingsPage` markiert eine farbige Linie die aktuelle Gruppe. Sie ist am Link als `aria-current="page"` ausgezeichnet. Mit der Tabulatortaste wechselst du zwischen den Links. Mit der Eingabetaste öffnest du die Gruppe. Bei Platzmangel lässt sich die Zeile seitlich scrollen.

## KI-Einstellungen

Übergib in `presentation` einen Satz zur Aufgabe der KI, verständliche Modellnamen und Verarbeitungsorte. Beschreibe in drei kurzen Listen, welche Daten die App sendet, vorher ersetzt oder nie sendet. Verlinke die ausführliche Beschreibung der App.

Nenne in der Bestätigung den Empfänger. Übergib für mehrere Bereiche den jeweiligen Status und die ausstehenden Zustimmungen, die der Leser sehen darf. Das Ereignis `area` liefert den Eintrag und den gewünschten Schalterstand. Solange eine Zustimmung aussteht, ist der Schalter gesperrt. Die App prüft die Zustimmungen und fordert sie nach einem Modellwechsel erneut an. Die [Schnittstelle](../custom-components.md#customaisettings) beschreibt die Ereignisse und Daten für die Anbindung.
