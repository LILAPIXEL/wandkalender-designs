# Wandkalender Designs

Gestalte deinen eigenen Wandkalender. Ein Design ist ein kleiner Ordner mit CSS, ein paar Bildern und einer Beschreibung. Wer die automatische Prüfung besteht, erscheint kurz danach in der Design-Auswahl jedes Wandkalenders, ohne dass jemand freigeben muss.

**Kein JavaScript, kein Risiko.** Ein Design besteht nur aus Daten. Ein strenger Prüfer lässt nur zu, was im [Design-Vertrag](vertrag.json) steht, und die App lädt nichts nach, was nicht aus unserem eigenen Auslieferungsweg kommt. Du kannst nichts kaputtmachen, und niemand kann mit einem Design etwas anstellen.

## In fünf Minuten zum ersten Design

1. Forke dieses Repo und kopiere `designs/_vorlage` nach `designs/<deine-id>` (nur a-z, 0-9 und Bindestrich).
2. Passe `design.json` (Name, Autor, Lizenz) und `design.css` an.
3. Prüfe lokal, ohne etwas zu installieren: `node pruefer/pruefen.mjs designs`. Der Prüfer sagt dir genau, was nicht geht und warum.
4. Probiere es in der Vorschau-App aus: Ordner hineinziehen, fertig (kommt mit der Vorschau-App, siehe unten).
5. Öffne einen Pull Request. Ist die Prüfung grün und berührt der PR nur deinen Ordner, wird er automatisch übernommen (sobald die Prüfung durch ist).

## Zwei Stufen

- **Stufe 1, Farbset:** nur Variablen (`--wk-grund`, `--wk-karte`, `--wk-akzent-1` ...). So sind die Stile Meer, Beere oder Wald entstanden. Ein Beispiel liegt in `designs/meer`.
- **Stufe 2, Layout:** zusätzlich Regeln auf den Haken (`.wk-termin`, `.wk-heute`, `.wk-eq`, `.wk-geraet` ...). Hier entstehen Flughafentafel, Retro-Terminal oder Papierkalender. Der Equalizer, die Geräte-Kacheln und die Termine sind alle gestaltbar.

## Was erlaubt ist (Kurzfassung)

- Dateien: `design.json`, `design.css`, `vorschau.png`, Bilder (png, webp, svg) in `assets/`, Schriften (woff2) in `fonts/`.
- Eigenschaften: Farben, Verläufe, Rahmen, Schatten, Schrift, Abstände, Raster, Übergänge, Animationen (nur `transform`, `opacity`, Farben, mindestens 0,15 s pro Durchlauf).
- Nicht erlaubt: JS, HTML, `@import`, fremde Adressen, `position: fixed`, Tag-Selektoren, Zugriff auf Anmeldung, Geräte-Code und Einstellungen.
- Effekte, die Verhalten brauchen (zum Beispiel Fallblatt-Anzeige), schaltest du per Variable ein, etwa `--wk-fx-fallblatt: an`. Die App liefert den Effekt, dein Design wählt ihn nur.

## Lizenz

Code und CSS in diesem Repo: MIT. Jedes Design nennt seine Lizenz in `design.json` (MIT, CC0, CC-BY, CC-BY-SA, OFL oder Apache-2.0). Schriften brauchen eine freie Lizenz, bitte lege die Lizenzdatei in `README.md` deines Designs ab.

## Wie die Sicherheit funktioniert

1. **Prüfer** (`pruefer/`): Erlaubnisliste, kein Parser-Trick. Der Angriffs-Testsatz (`node pruefer/angriffe.mjs`) enthält bösartige Beispiele, die abgelehnt werden müssen.
2. **Content-Security-Policy** in der App: selbst bei einem Prüferfehler kann ein Design nichts nach außen laden und nichts ausführen.
3. **Auslieferung nur über uns:** Tablets laden nie aus diesem Repo. Eine Action prüft noch einmal und veröffentlicht nur Bestandenes. Ein Design lässt sich sofort für alle sperren.

Etwas gefunden, das durchrutscht? Bitte melde es über [Sicherheitsmeldung](../../security/advisories/new). Gute Funde landen im Testsatz, mit Namensnennung.

---
Vorschau-App und Sperrliste folgen. Der Stand der Planung steht im Projekt Wandkalender.
