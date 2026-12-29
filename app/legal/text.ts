// Content, all rights reserved. See NOTICE.

// The words of the legal pages in German and in English. The German text is the binding one.

export const legalWords = {
  'de-DE': {
    eyebrow: 'Rechtliches',
    binding: 'Rechtlich verbindlich ist die deutsche Fassung.',
    translation:
      'This English text is a convenience translation. The German version is the legally binding one.',
    viewGerman: 'Zur deutschen Fassung',
  },
  'en-US': {
    eyebrow: 'Legal',
    binding: 'The German version is the legally binding one.',
    translation:
      'This English text is a convenience translation. The German version is the legally binding one.',
    viewGerman: 'View the German version',
  },
} as const

export const operatorWords = {
  'de-DE': {
    representative: 'Vertreten durch:',
    contact: 'Kontakt',
    phone: 'Telefon:',
    email: 'E-Mail:',
    register: 'Registereintrag',
    vat: 'Umsatzsteuer-ID',
    vatText: 'Umsatzsteuer-Identifikationsnummer gemäß §27a Umsatzsteuergesetz:',
    responsible: 'Redaktionell verantwortlich nach § 18 Abs. 2 MStV',
    responsibleName: 'Inhaltlich verantwortlich:',
    dataProtection: 'Kontakt für Datenschutzfragen:',
  },
  'en-US': {
    representative: 'Represented by:',
    contact: 'Contact',
    phone: 'Phone:',
    email: 'Email:',
    register: 'Register entry',
    vat: 'VAT ID',
    vatText: 'VAT identification number per Section 27a of the German VAT Act:',
    responsible:
      'Editorially responsible under Section 18(2) of the German Interstate Media Treaty (MStV)',
    responsibleName: 'Content responsible:',
    dataProtection: 'Data protection contact:',
  },
} as const

// Products select individual paragraphs in the slot of CustomLegalPage.
export const mobilePrivacy = {
  'de-DE': {
    // legal-change: mobile-distribution
    distribution: 'Apple stellt die App im App Store und Testversionen über TestFlight bereit.',
    // legal-change: mobile-push
    push: 'Wenn du Mitteilungen aktivierst, registriert die App bei dem von dir gewählten Server das Gerätetoken für Mitteilungen und den öffentlichen Schlüssel deines Geräts. Für die Zustellung über den Apple Push Notification service (APNs) erhält Apple das Gerätetoken, die Art des Ereignisses und eine Kennung für das Ziel in der App. Deine Inhalte werden dabei nicht übertragen.',
    // legal-change: mobile-unlock
    unlock:
      'Mit Face ID oder Touch ID kannst du die gespeicherten Daten auf deinem iPhone entsperren. Das iPhone prüft dein Gesicht oder deinen Fingerabdruck. Die App erfährt nur, ob die Prüfung erfolgreich war.',
    // legal-change: mobile-cache
    cache:
      'Damit du deine Daten auch ohne Internetverbindung lesen kannst, speichert die App eine verschlüsselte Kopie auf deinem iPhone. Wenn du dich abmeldest, löscht die App diese Kopie auch dann, wenn der Server nicht erreichbar ist.',
  },
  'en-US': {
    // legal-change: mobile-distribution
    distribution:
      'Apple distributes the app through the App Store and test versions through TestFlight.',
    // legal-change: mobile-push
    push: 'If you enable notifications, the app registers your device token for notifications and your device’s public key with the server you chose. For delivery through the Apple Push Notification service (APNs), Apple receives the device token, the type of event and an identifier for the destination in the app. The notification contains none of your content.',
    // legal-change: mobile-unlock
    unlock:
      'You can use Face ID or Touch ID to unlock the data stored on your iPhone. Your iPhone checks your face or fingerprint. The app learns only whether the check succeeded.',
    // legal-change: mobile-cache
    cache:
      'The app stores an encrypted copy of your data on your iPhone so you can read it offline. When you sign out, the app deletes this copy even if it cannot reach the server.',
  },
} as const
