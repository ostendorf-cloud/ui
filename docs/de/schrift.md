# Schrift

Die App verwendet Inter mit variablen Schriftstärken von 100 bis 900. Sie liefert die Dateien für Latin und Latin Extended von ihrer eigenen Origin aus. Die Latin-Datei lädt vor dem Aufbau der App. Die Datei für Latin Extended lädt erst, wenn die Seite Zeichen aus diesem Zeichensatz enthält. Bis Inter bereitsteht, hält eine an die Schriftmaße angepasste Arial-Schrift den Text möglichst ruhig. In Tabellen sind alle Ziffern gleich breit.

Wenn du eine eigene Schrift verwendest, setze `--ui-font-sans` auf `:root` in deinem globalen Stylesheet nach dem CSS der Bibliothek. Der Browser verwendet dann deine Schriftliste und ruft die Inter-Dateien nicht ab. Die Richtlinie von static-server erlaubt die Schriftdateien bereits über `font-src 'self'`.

Für Inter gilt die [SIL Open Font License 1.1](../../licenses/Inter-OFL-1.1.txt).
