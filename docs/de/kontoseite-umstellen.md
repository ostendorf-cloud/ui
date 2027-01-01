# Kontofunktionen nach „Dein Konto“ verschieben

Deine App zeigt persönliche Funktionen unter „Dein Konto“ und App-Optionen unter „Einstellungen“. Verwende eine veröffentlichte Version der UI-Bibliothek mit `CustomAccountPage` und `CustomSidebarNavigation`.

1. Liste die vorhandenen Kontofunktionen und ihre Adressen auf. Verschiebe das Profil, die Anmeldung, angemeldete Geräte, Sprache und Aussehen, API-Schlüssel, alle Exporte und die Kontolöschung nach „Dein Konto“. Biete im Bereich `profile` die Aktion `sendMail` zum Anfordern einer Bestätigungsmail an, wenn sie verfügbar ist. Benachrichtigungen, KI und weitere App-Optionen bleiben in den Einstellungen.

   Wenn `state.choices` die Aktion `sendMail` enthält, rufe in der Profilseitenleiste `state.sendConfirmationMail()` auf und zeige `state.message` an. Schlägt die Anfrage fehl, kann die Person ihre Profiländerungen in der geöffneten Seitenleiste speichern.

2. Binde `CustomAccountPage` unter `localePath(accountPath)` und `CustomSettingsPage` unter `localePath(settingsPath)` ein. Importiere die Pfade aus `#ui/account-page`. Ohne Sprachpräfix lauten sie `/account` und `/settings`. Übergib den Einstellungen nur App-Gruppen und setze `app-only`. In diesem Modus blendet die Seite auch reservierte IDs für Kontofunktionen aus.
3. Übergib der Kontoseite das Profil und für jede unterstützte Aktion einen Eintrag in `panels` mit einem gleichnamigen Slot. Verwende `#devices` und `#appearance`, wenn die App die Funktionen anbietet. Schreibe in `#appearance` je eine Zeile mit Beschriftung für Sprache und Aussehen. `CustomLanguageSwitch` und `CustomThemeSwitch` ergänzen dort die farbige Kachel, und das Aussehen zeigt alle drei Möglichkeiten. Binde vorhandene Eingaben und Bestätigungen in die Seitenleiste der Aktion ein. Zeige Angaben an, die die App oder der Server liefert.
4. Leite alte Seiten und Lesezeichen auf die neue Adresse mit Sprachpräfix weiter. Öffne eine Aktion über `?panel=<panel-id>`, zum Beispiel `?panel=profile`. Übernimm Abfrageparameter und Fragmente, die das Ziel auswertet. Lass E-Mail-Bestätigungen und Rücksprünge von Anmeldediensten über die bisherigen Handler laufen. Ändere das Ziel erst nach der Verarbeitung der Bestätigung.
5. Übergib `CustomUserMenu` über `account-navigation` die Ziele `accountTo` und `settingsTo` und den übersetzten Namen `label` für „Dein Konto“. Setze `CustomSidebarNavigation` in `UiSidebarContent` ein. Stelle die Übersicht zuerst in eine Gruppe ohne Namen. Gib den weiteren Gruppen Namen und jedem Eintrag ein Symbol. Übernimm bestehende Zähler in den Slot `trailing`. Behalte die Menütaste auf dem Handy.
6. Rufe `checkAccountPlacement(page)` aus `@ostendorf-cloud/ui/scripts/layout.mjs` auf, sobald die Seite für angemeldete Personen bereit ist. Markiere eigene Kontofunktionen zum Beispiel mit `data-ui-account-part="profile"`. Prüfe auch die früheren Fundstellen, die neue Kontoseite und ihre geöffneten Seitenleisten. Prüfe E-Mail-Links und Rücksprünge in den Tests der jeweiligen Abläufe.

Mit `accountDescription` und `settingsDescription` in `account-navigation` kannst du unter den Links einen übersetzten Hinweis anzeigen, etwa „Profil, Anmeldung, Geräte, Daten“ oder „KI, Benachrichtigungen“. Ohne Hinweis bleibt der jeweilige Link einzeilig.

Öffne alte Lesezeichen und prüfe eine Test-E-Mail und die Rückkehr von einem Anmeldedienst. Öffne die Seitenleisten per Tastatur und schließe sie mit der Zurück-Taste des Browsers. Prüfe die Navigation auf dem Handy in beiden Farbschemata mit Demodaten.

Die [englische Anleitung](../account-page-migration.md) enthält die Zuordnung für einzelne Aktionen und Links zu den vorhandenen Komponenten.

## Alle anderen Geräte abmelden

Aktualisiere zuerst den Server auf accounts-go v0.9.0 oder neuer. Prüfe in den [Änderungen zu v0.9.0](https://github.com/ostendorf-cloud/accounts-go/releases/tag/v0.9.0), was sich bei der Freigabe der Handy-Anmeldung und beim Aufräumen von Sitzungen und Profilen ändert. Prüfe am Browser-Endpunkt, ob `POST /v1/sessions/logout-others` mit Sitzungscookie und CSRF-Nachweis funktioniert. Aktualisiere danach die UI-Bibliothek mit den regulären Abhängigkeitsupdates.

Lass `CustomAccountSessions` mit demselben Kontostatus im Slot `#devices`. Wenn deine App den Kontostatus über einen Store bereitstellt, reiche `logoutOthers` und `canLogoutOthers` weiter. Binde den Button „Alle anderen abmelden“ über `#devices-action` ein, sobald der Server die Aktion unterstützt und `state.logoutOthers` verfügbar ist. Im mobilen Modus fehlt die Aktion. Den [Code für den Slot](../account-page-migration.md#sign-out-all-other-devices) findest du in der englischen Anleitung.

Der aktuelle Browser bleibt angemeldet. Nach dem Abmelden lädt die App die Sitzungen wieder ab der ersten Seite. Wenn das Abmelden fehlschlägt, kannst du den Button erneut betätigen. Falls nur das Laden fehlschlägt, ruft „Sitzungen erneut laden“ die Liste ab. Leere den Cache bei `logout-all` wie bisher.
