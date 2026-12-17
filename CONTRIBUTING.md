# Mitmachen

- Ein Pull Request berührt nur **einen** Ordner `designs/<id>/` (sonst wird er nicht automatisch übernommen).
- Der Ordnername ist die `id` in `design.json`.
- `vorschau.png` zeigt dein Design, 640 x 360 Pixel oder größer, höchstens 500 KB.
- Keine Marken, keine fremden Bilder ohne passende Lizenz, keine anstößigen Inhalte. Wer dagegen verstößt, wird gesperrt.
- Änderungen an `pruefer/`, `vertrag.json` und `.github/` schlägt nur der Betreiber vor (CODEOWNERS). Ideen für neue Haken oder Variablen gern als Issue.
- Wer ein schon vorhandenes Design ändern will, muss dessen erster Autor sein; sonst entscheidet der Betreiber.

## Layout: Raster statt Positionen

Kalender, Wetter, Musik, Geräte, die Knopfreihe und alle Bedienelemente platziert die App selbst. Ein Design legt nur das **Raster** auf `.wk-inhalt` fest und darf die Bereiche benennen:

```css
.wk-inhalt { grid-template-columns: 34rem minmax(0, 1fr); grid-template-areas: "wetter kalender"; }
:root { --wk-wetter-form: rund; }
```

Auf den Bereichen (`wk-kalender`, `wk-wetter`, `wk-leiste`, `wk-knopf`, …) sind Position, Größe, Verschiebung, Reihenfolge und Ausblenden der Knöpfe verboten; Stil (Farbe, Rand, Schrift, Hintergrund) ist frei. Dadurch kann nichts andere Bereiche, die Knopfreihe oben oder die Favoriten unten überdecken. Ein Design mit `grid-template-areas` muss sie in allen Anordnungen setzen. Umschalter (Optionen in `design.json`) schalten per `:root[data-wk-opt-<id>="<wert>"]` zwischen Rastern um.
