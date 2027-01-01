# Verbraucherstreitbeilegung im Impressum

Wenn du in `CustomLegalPage` die Komponente `CustomLegalOperator` mit `kind="imprint"` verwendest, erscheint der Hinweis zur Verbraucherstreitbeilegung automatisch direkt unter den Kontaktdaten. Übergib beiden Komponenten denselben Wert für `locale`, damit der Hinweis in der Sprache der Seite erscheint.

Der Hinweis erklärt, dass der Betreiber weder verpflichtet noch bereit ist, an einem Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.

[Beispiel für das Impressum (Englisch)](../using-in-an-app.md#4-imprint-and-privacy-page)

## Prüfung in der CI

Der Befehl `ui-site-check` prüft das Impressum und die Datenschutzerklärung in jeder Sprache einer fertig gebauten Website, auch den Hinweis zur Verbraucherstreitbeilegung. Rufe ihn in der CI nach dem Build auf und gib das Verzeichnis der gebauten Website an:

```sh
pnpm exec nuxt generate
pnpm exec ui-site-check .output/public
```

Der Befehl braucht weder Browser noch Server. Bei einem Fehler nennt er die Seite und das Problem und endet mit dem Status `1`. Eine Single-Page-App kann er nicht prüfen, weil ihr HTML keinen Seitentext enthält.

[Was der Befehl im Einzelnen prüft (Englisch)](../using-in-an-app.md#check-the-legal-pages-of-a-built-site)
