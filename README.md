# Akvariehistorik

Dagbok och statistik för akvarier, som installerbar webbapp (PWA). Obegränsat antal akvarier, åtgärder, mätvärden (pH, GH, KH, temperatur, nitrit, nitrat och 14 till) och kommentarer. Fungerar offline.

Öppna: https://nissekarlsson.github.io/akvariehistorik/

All data sparas lokalt i webbläsaren på din enhet. Ingenting skickas till någon server. Använd menyn → *Spara kopia till fil* för säkerhetskopiering.

## Utveckling

Ren HTML/CSS/JS utan byggsteg. Kör `python3 -m http.server` och öppna `http://localhost:8000`.
Höj `VERSION` i `sw.js` vid varje ändring, annars får installerade appar inte uppdateringen.
