# Falter – Installation über GitHub Pages

## 1. Hochladen (einmalig, am besten am Computer)
1. Bei github.com anmelden (kostenloses Konto genügt).
2. Oben rechts **+ → New repository**. Name z. B. `falter`, **Public** wählen, „Create repository“.
3. Auf der neuen Seite **„uploading an existing file“** anklicken.
4. **Alle Dateien und den Ordner `icons`** aus diesem Paket hineinziehen (nicht den übergeordneten Ordner) → „Commit changes“.
5. **Settings → Pages**: Bei „Branch“ `main` und `/ (root)` wählen → **Save**.
6. Nach 1–2 Minuten steht oben die Adresse, z. B. `https://DEINNAME.github.io/falter/`.

Hinweis: Auf GitHub liegt nur der Programmcode, **keine** deiner Gesundheitsdaten.

## 2. Auf dem iPhone installieren
1. Die Adresse in **Safari** öffnen.
2. Unten auf **Teilen** (Quadrat mit Pfeil) → **„Zum Home-Bildschirm“** → Hinzufügen.
3. Ab jetzt Falter über das Schmetterlings-Symbol öffnen. Die App läuft dann auch ohne Internet.

## Wichtig zu deinen Daten
- Alle Einträge werden nur auf dem iPhone gespeichert, innerhalb der installierten App.
- Lösche die App nicht vom Home-Bildschirm, ohne vorher unter **Mehr → Backup sichern** eine Sicherung (z. B. in der Dateien-App) anzulegen.
- Die in Safari geöffnete Version und die Home-Bildschirm-App haben **getrennte** Speicher – trage immer in der Home-Bildschirm-App ein.

## Updates
Neue Dateien einfach im Repository ersetzen und in `sw.js` die Zeile `const CACHE = 'falter-v1';` auf `v2` usw. erhöhen. Die App lädt das Update beim nächsten Öffnen mit Internet; deine Daten bleiben erhalten.
