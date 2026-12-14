// Angaben für Impressum, Datenschutz und AGB. Hier einmal eintragen, dann stimmen alle Rechtsseiten.
// Leere Felder werden auf den Seiten einfach weggelassen. Vor dem Start Adresse und UID ergänzen.
export const COMPANY = {
  name: 'Movie Nation GmbH',
  street: 'Haldenstrasse 98',
  city: '8195 Wasterkingen',
  country: 'Schweiz',
  uid: '',
  email: 'hallo@misfilmli.ch',
  responsible: 'Zeki Bulgurcu',
  updated: '14. Dezember 2026',
};

// Name und Adresse als eine Zeile, ohne leere Teile
export const adresseZeile = () =>
  [COMPANY.name, COMPANY.street, COMPANY.city, COMPANY.country].filter(Boolean).join(', ');
