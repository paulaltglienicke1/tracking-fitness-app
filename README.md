# Fitness App (iPhone und Android)

Private Fitness-App für mich und Freunde. Gebaut mit Expo (React Native) und TypeScript.

## Was sie kann

- Kalorienziel aus Alter, Gewicht, Größe, Geschlecht und Ziel, plus Kalorien aus Schritten
- Mahlzeiten mit Kalorien, Eiweiß, Kohlenhydraten und Fett
- Eigene Mahlzeiten speichern
- Barcode-Scanner und Online-Suche über Open Food Facts
- Training mit Sätzen, Gewicht, Wiederholungen und Plänen
- Einkaufsliste und Notizen
- Alle Daten bleiben auf dem Gerät. Sicherung über Profil > Speicher.

## Auf dem eigenen Handy starten

1. Node.js (LTS) von https://nodejs.org installieren.
2. In diesem Ordner ein Terminal öffnen und einmalig `npm install` ausführen.
3. `npx expo start` ausführen.
4. Auf dem Handy die App "Expo Go" installieren und den QR-Code scannen. PC und Handy müssen im selben WLAN sein.

## An Freunde weitergeben

- Android: `npx eas-cli@latest build -p android --profile preview` erzeugt eine APK-Datei zum Verschicken. Dafür braucht es ein kostenloses Expo-Konto.
- iPhone: `npx eas-cli@latest build -p ios` und Verteilung über TestFlight. Dafür braucht es ein kostenpflichtiges Apple-Entwicklerkonto.

Details: https://docs.expo.dev/build/introduction/

## Aufbau

- `App.tsx`: Rahmen mit Tageswechsel und Tab-Leiste
- `src/screens/`: Heute, Essen, Training, Listen, Profil
- `src/Scanner.tsx`: Barcode-Scanner
- `src/off.ts`: Abfragen bei Open Food Facts
- `src/calc.ts`: Kalorienformeln
- `src/store.ts`: Speicherung auf dem Gerät

## Hinweise

- Schritte: Auf dem iPhone kann die App sie selbst auslesen, auf Android werden sie eingetragen.
- Produktdaten: Open Food Facts, Lizenz ODbL.
- Grundnahrungsmittel: Schweizer Nährwertdatenbank des Bundesamtes für Lebensmittelsicherheit und Veterinärwesen (BLV), https://naehrwertdaten.ch, rund 1.100 Einträge in `src/foodsdb.ts`.
- Kalorienwerte sind Schätzungen (Mifflin-St-Jeor) und kein medizinischer Rat.
