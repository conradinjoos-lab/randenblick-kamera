# Randenblick Kamera

Web-App für Android-Chrome: Sie macht Fotos und schreibt Standort, Höhe, Blickrichtung, Neigung und Kippung in die JPEG-Datei.

- EXIF-GPS: Breite, Länge, Höhe ü. M. (LN02, genähert), `GPSHPositioningError`, `GPSImgDirection` (geografisch Nord, Missweisung +3.4°).
- `UserComment`: Neigung, Kippung, Messstreuung, ellipsoidische Höhe, LV95-Koordinaten.
- CSV mit allen Werten, auch die Blick- und Oben-Vektoren (x Ost, y Nord, z oben).
- Die Fotos bleiben auf dem Handy (Downloads bzw. Teilen). Ohne privaten Sende-Link sendet die Seite nichts. Mit dem Link (einmal öffnen) schickt sie jedes Foto automatisch, auf dem Handy verschlüsselt, an einen Zwischenspeicher; lesen kann es nur der Empfänger-PC. Schlüssel und Adresse stehen nicht in diesem Code. Abschaltbar mit «Fotos automatisch verschlüsselt senden».

Neigung: 0° = waagrecht, −90° = senkrecht nach unten. Kippung: + = rechte Bildseite tiefer.

Bildformat: immer 16:9, mittig aus dem Sensorbild geschnitten. Die App geht beim Start auf Vollbild und stellt quer fest (`screen.orientation.lock('landscape')`, als installierte App über das Manifest). Die Vorschau zeigt genau den Ausschnitt, der ins Foto kommt. Nur wenn das Feststellen nicht klappt und das Handy hoch steht, wird das Foto hoch (9:16).

## Teilen

Chrome gibt höchstens 10 Dateien und 50 MB aufs Mal weiter. Die Fotoliste teilt darum in Paketen: bis 8 Fotos (höchstens 40 MB) und eine CSV dazu. Weitergegebene Fotos bekommen ein ✓ (nur Namen in localStorage). Ob der Empfänger fertig hochgeladen hat, erfährt die App nicht.

## Raumliste («Was fehlt»)

- Die Liste der Räume und Motive steht **nicht** in diesem Repo. Sie kommt gepackt im Link-Anhang `#liste=…` (JSON, deflate-raw, base64url).
- Den Teil nach `#` schickt der Browser nie an einen Server. Die App liest ihn einmal, speichert die Liste nur auf dem Handy (localStorage) und entfernt ihn aus der Adresszeile.
- In der App: Leiste über dem Auslöser antippen → Raum und Motiv wählen. Jedes Foto zählt mit; ist ein Motiv voll, springt die App zum nächsten offenen Motiv. «−» nimmt einen Zähler zurück.
- Raum und Motiv kommen ins Foto: Dateiname `RB_<raum>-<motiv>_…`, `ImageDescription` (ASCII), `XPTitle`/`XPComment` (Unicode) und `UserComment` (`raum=…; motiv=…; foto=i/n`).
- Neue CSV-Spalten vorne: `raum_id`, `raum`, `stockwerk`, `motiv_nr`, `motiv`, `motiv_foto`.
