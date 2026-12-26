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
