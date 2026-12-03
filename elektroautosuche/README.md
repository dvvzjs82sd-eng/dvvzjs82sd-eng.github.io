# Elektroautosuche

Statische Web-App zum Suchen und Filtern von Elektroautos.

## Funktionen

- Nur vollelektrische Fahrzeuge (BEV), entsprechend gekennzeichnet
- Freitextsuche nach Marke und Modell
- Filter nach Marke, Karosserie, Maximalpreis, Mindestreichweite (WLTP) und Förderfähigkeit
- Sortierung nach Name, Preis und Reichweite
- Klick auf den Modellnamen öffnet Fotos auf Wikimedia Commons; zusätzliche Links für Außen- und Innenansichten
- Badges: „100 % elektrisch (BEV)“, „Förderfähig“, laufende Aktionen (z. B. Black Friday)
- Installierbar als PWA auf dem Home-Bildschirm (iPad), inkl. automatischem Update via Service Worker

## Nutzung

Einfach `index.html` im Browser öffnen. Die App läuft komplett ohne Build-Schritt und Server und eignet sich direkt für GitHub Pages.

## Daten

Die Fahrzeugdaten liegen in `data.js` und lassen sich leicht erweitern. Alle Angaben — insbesondere Förderfähigkeit und Aktionsprämien — sind unverbindliche Beispiele und vor einem Kauf beim Hersteller zu prüfen. Bei jeder Datenänderung den Cache-Namen in `sw.js` erhöhen (z. B. `eas-v2` → `eas-v3`), damit installierte PWAs die neue Version laden.
