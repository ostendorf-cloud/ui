# Profil, Anmeldedienste und Sitzungen

Mit accounts-go ab v0.8.0 kannst du Vor- und Nachname getrennt bearbeiten lassen, Links zu verknüpften Anmeldediensten anzeigen und App-Sitzungen im Browser verwalten.

1. Ergänze `labels.editor.names` um die übersetzten Feldnamen und Beschriftungen zum Löschen. Mit `labels.editor` allein bearbeitet man weiterhin nur den Anzeigenamen. Die Anzeige verwendet zuerst den Anzeigenamen, dann Vor- und Nachname und zuletzt die E-Mail-Adresse. Eine Änderung betrifft nur die übergebenen Felder. Mit `null` löschst du den gespeicherten Wert des Felds.
2. Setze `labels.manageProvider` etwa auf `Konto bei {provider} verwalten`. Wenn accounts-go für ein verknüpftes Konto eine gültige HTTPS-Adresse liefert, zeigt die App den Link neben den lokalen Kontoaktionen.
3. Ergänze `labels.sessions` und übergib die aktive Sprache als `locale`. Die Liste markiert die aktuelle Sitzung und zeigt die Zeiten in der Zeitzone des Browsers. Weitere Seiten lassen sich bei Bedarf laden.
4. Verwende die Bedienelemente einmal in `CustomAccounts` oder über `management="{ state, labels, locale }"` in `CustomSettingsAccount`. Übergib den gemeinsamen Zustand aus `useAccounts`.
5. Leere beim Ereignis `logout-all` den Cache des Kontos und aktualisiere die App-Oberfläche. Das Ereignis folgt erst, wenn der Server alle App-Sitzungen einschließlich der aktuellen beendet hat.

Die [Vorschau](../../.playground/app/accounts/labels.ts) enthält die Beschriftungen für Deutsch und Englisch. Das [englische Beispiel](../using-in-an-app.md#profile-names-providers-and-sessions) zeigt die Übergabe an die Einstellungskarte.

Unter Einstellungen zeigt `CustomAccounts` Passwort, Zwei-Faktor-Authentifizierung und E-Mail-Bestätigung in eigenen Zeilen. Passkeys stehen mit ihrem Hinzufügedatum in einer Liste. Bei verknüpften Anmeldediensten steht die zugehörige E-Mail-Adresse, sofern sie vorliegt. Wenn Bestätigungsmails aktiviert sind, entscheidet der Server, ob er eine Mail verschickt.

Die Sprache wählst du unter „Darstellung“. Zum Abmelden öffnest du das Benutzermenü der App.

## Anmeldung über einen einzelnen Dienst

Wenn deine App einen OIDC-Dienst ohne die Konten-API nutzt, übergib die feste Kennung `id`. Mit `kind` kannst du das Logo wählen. Übersetze die ganze Beschriftung, etwa „Anmelden“ oder „Mit Google anmelden“. Die Schaltfläche löst `choose(id)` synchron aus. Starte die Weiterleitung direkt in der Funktion und ersetze `/login/` durch den Pfad deiner App. Mit `busy` sperrst du die Schaltfläche während der Weiterleitung. Der Standardwert ist `false`.

```vue
<script setup lang="ts">
const { t } = useI18n()
const provider = { id: 'work', kind: 'google' }
const busy = ref(false)

function choose(id: string) {
  busy.value = true
  window.location.assign('/login/' + encodeURIComponent(id))
}
</script>

<template>
  <CustomSignIn
    primary
    :provider="provider"
    :heading="t('signInHeading')"
    :button-label="t('signIn')"
    :busy="busy"
    @choose="choose"
  />
</template>
```

Deine App ermittelt die Konfiguration des Dienstes und übernimmt Weiterleitungen und Sitzungen. Wenn du accounts-go nutzt, behalte auch bei einem einzelnen Dienst `state` und `labels` für Kontoaktionen und die Rückkehr zur App.
