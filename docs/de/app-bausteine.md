# App-Bausteine

Die [Beispielseite](../../.playground/app/pages/app-parts.vue) zeigt die Bausteine zusammen.

| Komponente                              | Einsatz                                                                                                                                                                        |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `CustomMark`                            | Zeigt ein Logo, ein Symbol oder Initialen. Ein gleichbleibender Schlüssel bestimmt die Farbe. Mit `tone` kannst du die Farbe vorgeben.                                         |
| `CustomFigureStrip`                     | Zeigt bis zu vier Kennzahlen mit Namen und formatierten Werten.                                                                                                                |
| `CustomDetailRow`                       | Öffnet Details zur ganzen Zeile. Beschriftete Spalten rücken auf schmalen Bildschirmen unter den Titel. Eigene Schaltflächen für Entscheidungen kommen in den Slot `decision`. |
| `CustomConnectionTile`, `CustomAddTile` | Zeigen eine Verbindung mit Status und letzter Synchronisierung oder bieten eine neue Verbindung an.                                                                            |
| `CustomChoiceTiles`                     | Bietet eine Auswahl mit kurzen Erklärungen.                                                                                                                                    |
| `CustomDetailPanel`                     | Öffnet Details am rechten Rand und füllt auf dem Handy den Bildschirm. Für einen teilbaren Link übergib einen öffentlichen Wert als Abfrageparameter.                          |
| `CustomListMenu`                        | Zeigt Optionen zum Gruppieren und Sortieren in einem Menü.                                                                                                                     |

## KI-Einstellungen

Übergib in `presentation` einen Satz zur Aufgabe der KI, verständliche Modellnamen und Verarbeitungsorte. Beschreibe in drei kurzen Listen, welche Daten die App sendet, vorher ersetzt oder nie sendet. Verlinke die ausführliche Beschreibung der App.

Nenne in der Bestätigung den Empfänger. Übergib für mehrere Bereiche den jeweiligen Status und die ausstehenden Zustimmungen, die der Leser sehen darf. Die App prüft die Zustimmungen und fordert sie nach einem Modellwechsel erneut an. Die [Schnittstelle](../custom-components.md#customaisettings) beschreibt die Ereignisse und Daten für die Anbindung.
