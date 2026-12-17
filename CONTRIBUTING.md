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

### Module ein- und ausblenden

Die Raster-Namen sind zugleich die Module: `kalender`, `wetter`, `musik` (der Mini-Player, solange ein Lautsprecher spielt) und `uhr` (große Uhr mit Tag und Datum, gibt es nur, wenn das Raster sie nennt). **Was im Raster nicht vorkommt, blendet die App aus.** So zeigt `"musik uhr"` nur Musik und Uhr, `"kalender wetter"` Kalender und Wetter. Der Bereich `musik` bleibt leer, solange nichts spielt; eine `auto`-Zeile (`grid-template-rows: auto …`) lässt ihn dann zusammenfallen. Nennt ein Raster `musik` nicht, schwebt der Player wie gewohnt unten rechts.

Haken für den Stil: `wk-uhr-modul`, `wk-uhr-zeit`, `wk-uhr-tag`, `wk-uhr-datum`, `wk-player`, `wk-player-cover`, `wk-player-titel`, `wk-player-taste`, `wk-player-play` (Tasten behalten Größe und Sichtbarkeit). Bewegung geht über `@keyframes wk-…` mit `transform`, `opacity` und Farben (Dauer mindestens 0,4 s) auf Elementen und `::before`/`::after`. Beispiele: `designs/studio` und die Anordnungen „Musik vorn“ und „Tower“ im Flughafen.
