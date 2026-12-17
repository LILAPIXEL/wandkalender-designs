/**
 * Der Prüfer für Wandkalender-Designs.
 *
 * Reine Funktionen ohne Node- und Browser-Abhängigkeit. Dieselbe Datei läuft
 * in der CI, in der Zentrale und im Browser der Vorschau.
 *
 * Grundsatz: Erlaubnisliste, nie Sperrliste. Alles, was der Prüfer nicht
 * ausdrücklich kennt, ist ein Fehler. Im Zweifel lieber ablehnen.
 *
 * Eingabe ist immer Text oder Bytes, nie ein Dateipfad. Ausgabe ist eine Liste
 * von Fehlermeldungen (leer = bestanden).
 */

const DATEIEN_ERLAUBT = /^(design\.json|design\.css|README\.md|LICENSE|vorschau\.png|(assets|fonts)\/[a-z0-9][a-z0-9._-]{0,60}\.(png|webp|woff2|svg))$/;
const ASSET_PFAD = /^(assets|fonts)\/[a-z0-9][a-z0-9._-]{0,60}\.(png|webp|woff2|svg)$/;

const EIGENSCHAFTEN = new Set([
  "color", "background", "background-color", "background-image", "background-size", "background-position",
  "background-repeat", "border", "border-top", "border-right", "border-bottom", "border-left",
  "border-color", "border-width", "border-style", "border-radius", "outline", "outline-offset",
  "box-shadow", "text-shadow", "opacity", "font-family", "font-size", "font-weight", "font-style",
  "font-variant-numeric", "letter-spacing", "line-height", "text-transform", "text-align", "text-decoration",
  "text-overflow", "white-space", "padding", "padding-top", "padding-right", "padding-bottom", "padding-left",
  "margin", "margin-top", "margin-right", "margin-bottom", "margin-left", "gap", "row-gap", "column-gap",
  "width", "height", "min-width", "min-height", "max-width", "max-height", "display", "flex", "flex-direction",
  "flex-wrap", "flex-grow", "flex-shrink", "flex-basis", "align-items", "align-self", "justify-content",
  "justify-items", "order", "grid-template-columns", "grid-template-rows", "grid-column", "grid-row",
  "overflow", "overflow-x", "overflow-y", "position", "top", "right", "bottom", "left", "z-index",
  "transform", "transform-origin", "transition", "transition-property", "transition-duration",
  "transition-timing-function", "transition-delay", "animation", "animation-name", "animation-duration",
  "animation-timing-function", "animation-delay", "animation-iteration-count", "animation-direction",
  "animation-fill-mode", "filter", "backdrop-filter", "content", "object-fit", "aspect-ratio",
  "visibility", "box-sizing", "vertical-align", "list-style", "mix-blend-mode",
  "perspective", "perspective-origin", "backface-visibility", "transform-style", "clip-path", "grid-area",
  "grid-template-areas", "grid-auto-flow", "grid-auto-rows", "grid-auto-columns", "font-stretch", "text-indent",
  "word-spacing", "translate", "scale", "rotate", "justify-self", "align-content", "justify-content", "place-items", "place-self", "place-content"
]);

// Eigenschaften, die nie ausgeblendet oder verschoben werden dürfen, wenn sie Bedienung tragen,
// sind über die Haken geschützt (die geschützten Zonen haben gar keinen Haken).
// Bereiche und Bedienelemente der App: Größe, Lage und Sichtbarkeit bestimmt die App, damit sich nichts überlagern
// und nichts Bedienbares verdecken lässt. Ein Design legt nur das Raster (.wk-inhalt) und den Stil fest.
const BEREICHE = new Set(["wk-inhalt", "wk-kalender", "wk-wetter", "wk-musik", "wk-geraete", "wk-leiste", "wk-kopf",
  "wk-knopf", "wk-timer", "wk-seitenwahl", "wk-seitenwahl-knopf", "wk-uhr-modul", "wk-player", "wk-player-cover", "wk-player-taste", "wk-player-play"]);
const STEUERUNG = new Set(["wk-leiste", "wk-kopf", "wk-knopf", "wk-timer", "wk-seitenwahl", "wk-seitenwahl-knopf", "wk-player-taste", "wk-player-play"]);
const BEREICH_VERBOTEN = new Set(["position", "top", "right", "bottom", "left", "transform", "transform-origin", "translate",
  "scale", "rotate", "z-index", "width", "height", "min-width", "min-height", "max-width", "max-height", "margin", "margin-top",
  "margin-right", "margin-bottom", "margin-left", "grid-area", "grid-column", "grid-row", "order", "perspective", "perspective-origin",
  "align-self", "justify-self", "place-self", "flex", "flex-grow", "flex-shrink", "flex-basis", "aspect-ratio", "overflow", "overflow-x", "overflow-y"]);
const STEUERUNG_VERBOTEN = new Set(["display", "visibility", "opacity", "font-size", "clip-path", "filter", "backdrop-filter", "mix-blend-mode"]);
const RASTER_NUR_INHALT = new Set(["grid-template-columns", "grid-template-rows", "grid-template-areas", "gap", "row-gap", "column-gap", "align-items", "justify-items", "justify-content", "align-content", "grid-auto-flow", "grid-auto-rows", "grid-auto-columns", "place-items", "place-content", "display"]);
const RASTER_BEREICHE = new Set(["kalender", "wetter", "musik", "uhr"]);
const ANZEIGE = new Set(["block", "inline", "inline-block", "flex", "inline-flex", "grid", "none"]);
const POSITION = new Set(["relative", "absolute", "static"]);
const KEYFRAME_EIGENSCHAFTEN = new Set(["transform", "opacity", "color", "background-color"]);
const FUNKTIONEN = new Set([
  "rgb", "rgba", "hsl", "hsla", "linear-gradient", "radial-gradient", "conic-gradient",
  "repeating-linear-gradient", "repeating-radial-gradient", "calc", "min", "max", "clamp", "var",
  "translate", "translatex", "translatey", "scale", "scalex", "scaley", "rotate", "skewx", "skewy",
  "rotatex", "rotatey", "perspective", "polygon", "inset", "circle", "ellipse",
  "cubic-bezier", "steps", "blur", "drop-shadow", "brightness", "contrast", "saturate", "hue-rotate",
  "url", "format", "minmax", "repeat"
]);
const ANIMATIONS_WOERTER = new Set([
  "ease", "linear", "ease-in", "ease-out", "ease-in-out", "infinite", "alternate", "alternate-reverse",
  "reverse", "normal", "forwards", "backwards", "both", "none", "running", "paused", "step-start", "step-end"
]);
const PSEUDO_KLASSEN = new Set([":hover", ":active", ":focus-visible", ":first-child", ":last-child", ":only-child", ":empty"]);
const PSEUDO_ELEMENTE = new Set(["::before", "::after"]);

const FARBE = /^(#[0-9a-fA-F]{3,8}|transparent|currentcolor|(rgb|rgba|hsl|hsla)\([0-9.,%\s\/-]+\))$/i;
const WERT_ZEICHEN = /^[A-Za-z0-9\s#%.,()\/+\-*_:"']*$/;
const INHALT_ZEICHEN = /^[A-Za-z0-9 .:·•▲▼►◄→←↑↓✈★☆♪♫|\/+\-–—]{0,8}$/;

export function pruefeManifest(text, vertrag, ordnerName) {
  const f = [];
  let m;
  try { m = JSON.parse(text); } catch (e) { return ["design.json ist kein gültiges JSON"]; }
  if (!m || typeof m !== "object" || Array.isArray(m)) return ["design.json muss ein Objekt sein"];
  const erlaubt = ["id", "name", "autor", "lizenz", "designApi", "ausrichtung", "modi", "beschreibung", "web", "optionen"];
  for (const k of Object.keys(m)) if (!erlaubt.includes(k)) f.push(`design.json: unbekanntes Feld "${k}"`);
  const text1 = (k, max, pflicht) => {
    const v = m[k];
    if (v === undefined) { if (pflicht) f.push(`design.json: "${k}" fehlt`); return; }
    if (typeof v !== "string" || !v.trim() || v.length > max || /[<>\u0000-\u001f]/.test(v)) f.push(`design.json: "${k}" ist ungültig (Text, höchstens ${max} Zeichen, ohne < > und Steuerzeichen)`);
  };
  if (typeof m.id !== "string" || !/^[a-z0-9][a-z0-9-]{2,31}$/.test(m.id)) f.push('design.json: "id" nur a-z, 0-9 und Bindestrich, 3 bis 32 Zeichen');
  else if (ordnerName && m.id !== ordnerName) f.push(`design.json: "id" (${m.id}) muss dem Ordnernamen (${ordnerName}) entsprechen`);
  text1("name", 40, true); text1("autor", 60, true); text1("beschreibung", 200, false);
  if (m.web !== undefined && !(typeof m.web === "string" && /^https:\/\/[a-z0-9.\-\/_]{4,120}$/i.test(m.web))) f.push('design.json: "web" muss eine https-Adresse sein');
  if (!vertrag.lizenzen.includes(m.lizenz)) f.push(`design.json: "lizenz" muss eine von ${vertrag.lizenzen.join(", ")} sein`);
  if (m.designApi !== vertrag.designApi) f.push(`design.json: "designApi" muss ${vertrag.designApi} sein`);
  const teilmenge = (k, erl) => {
    const v = m[k];
    if (!Array.isArray(v) || !v.length || v.some((x) => !erl.includes(x)) || new Set(v).size !== v.length) f.push(`design.json: "${k}" ist eine Liste aus ${erl.join(", ")}`);
  };
  teilmenge("ausrichtung", ["quer", "hochkant"]);
  teilmenge("modi", ["hell", "dunkel"]);
  if (m.optionen !== undefined) f.push(...pruefeOptionen(m.optionen));
  return f;
}

/** Umschalter eines Designs: bis zu 4 Optionen mit 2 bis 5 Werten. Aus ihnen entstehen die Attribute data-wk-opt-<id>. */
export function pruefeOptionen(o) {
  const f = [];
  if (!Array.isArray(o) || o.length < 1 || o.length > 4) return ['design.json: "optionen" ist eine Liste mit 1 bis 4 Einträgen'];
  const ids = new Set();
  const text = (v, max) => typeof v === "string" && v.trim() && v.length <= max && !/[<>\u0000-\u001f]/.test(v);
  for (const x of o) {
    if (!x || typeof x !== "object" || Array.isArray(x)) { f.push('design.json: jede Option ist ein Objekt'); continue; }
    for (const k of Object.keys(x)) if (!["id", "name", "werte", "standard"].includes(k)) f.push(`design.json: Option: unbekanntes Feld "${k}"`);
    if (typeof x.id !== "string" || !/^[a-z]{2,12}$/.test(x.id)) f.push('design.json: Option "id" nur a-z, 2 bis 12 Zeichen');
    else if (ids.has(x.id)) f.push(`design.json: Option "${x.id}" doppelt`); else ids.add(x.id);
    if (!text(x.name, 30)) f.push('design.json: Option "name" fehlt oder ist ungültig (höchstens 30 Zeichen)');
    if (!Array.isArray(x.werte) || x.werte.length < 2 || x.werte.length > 5) { f.push('design.json: Option "werte" sind 2 bis 5 Einträge'); continue; }
    const wid = new Set();
    for (const w of x.werte) {
      if (!w || typeof w !== "object" || typeof w.id !== "string" || !/^[a-z]{1,16}(-[a-z]{1,16})?$/.test(w.id) || !text(w.name, 24) || Object.keys(w).some((k) => k !== "id" && k !== "name")) f.push('design.json: Wert braucht "id" (a-z, ggf. mit Bindestrich) und "name" (höchstens 24 Zeichen)');
      else if (wid.has(w.id)) f.push(`design.json: Wert "${w.id}" doppelt`); else wid.add(w.id);
    }
    if (typeof x.standard !== "string" || !wid.has(x.standard)) f.push('design.json: Option "standard" muss einer der Werte sein');
  }
  return f;
}

/** Attribut-Erlaubnisliste aus einem geprüften Manifest: { "data-wk-opt-layout": ["tafel","wetter"] }. */
export function optionenAttribute(manifest) {
  const a = {};
  if (manifest && Array.isArray(manifest.optionen)) for (const x of manifest.optionen) if (x && typeof x.id === "string" && Array.isArray(x.werte)) a["data-wk-opt-" + x.id] = x.werte.map((w) => w && w.id);
  return a;
}

/** Dateiliste mit {name, bytes}. Prüft Namen, Größen und die Kennung der Bytes. */
export function pruefeDateien(dateien, vertrag) {
  const f = [];
  const g = vertrag.grenzen;
  let summe = 0;
  const namen = new Set(dateien.map((d) => d.name));
  for (const d of dateien) {
    const n = d.name;
    summe += d.bytes.length;
    if (!DATEIEN_ERLAUBT.test(n)) { f.push(`${n}: Dateiart oder Name nicht erlaubt (keine Skripte, kein HTML, nur design.json, design.css, vorschau.png und Bilder/Schriften in assets/ oder fonts/)`); continue; }
    if (d.bytes.length > g.dateiBytes) f.push(`${n}: größer als ${g.dateiBytes / 1024} KB`);
    const b = d.bytes;
    if (n.endsWith(".png") && !(b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47)) f.push(`${n}: ist keine PNG-Datei`);
    if (n.endsWith(".webp") && !(String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP")) f.push(`${n}: ist keine WebP-Datei`);
    if (n.endsWith(".woff2") && String.fromCharCode(...b.slice(0, 4)) !== "wOF2") f.push(`${n}: ist keine WOFF2-Datei`);
    if (n.endsWith(".svg")) f.push(...pruefeSvg(n, new TextDecoder("utf-8", { fatal: false }).decode(b)));
  }
  if (summe > g.gesamtBytes) f.push(`Alle Dateien zusammen sind größer als ${g.gesamtBytes / 1024 / 1024} MB`);
  for (const pflicht of ["design.json", "design.css", "vorschau.png"]) if (!namen.has(pflicht)) f.push(`${pflicht} fehlt`);
  return f;
}

function pruefeSvg(n, s) {
  const f = [];
  if (!/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(s)) f.push(`${n}: muss mit <svg beginnen`);
  const verboten = [/<script/i, /<foreignObject/i, /<iframe/i, /<object/i, /<embed/i, /<!ENTITY/i, /<!DOCTYPE/i, /\son[a-z]+\s*=/i,
    /javascript:/i, /data:/i, /@import/i, /<style/i, /<image/i, /<use[^>]*href\s*=\s*["'](?!#)/i, /<a[\s>]/i, /xlink:href\s*=\s*["'](?!#)/i, /\shref\s*=\s*["'](?!#)/i, /url\(\s*["']?(?!#)/i];
  for (const r of verboten) if (r.test(s)) f.push(`${n}: unerlaubter Inhalt (${r.source})`);
  return f;
}

/** Entfernt Kommentare, prüft Zeichen. Gibt {text} oder {fehler}. */
function vorbereiten(css, g) {
  if (typeof css !== "string") return { fehler: "design.css ist kein Text" };
  if (css.length > g.cssBytes) return { fehler: `design.css ist größer als ${g.cssBytes / 1024} KB` };
  if (/\\/.test(css)) return { fehler: "Rückwärts-Schrägstrich (\\) ist nicht erlaubt, auch nicht als CSS-Escape" };
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f<]/.test(css)) return { fehler: "Steuerzeichen und < sind nicht erlaubt" };
  let aus = "", i = 0;
  while (i < css.length) {
    const c = css[i];
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== c && css[j] !== "\n") j++;
      if (css[j] !== c) return { fehler: "Eine Zeichenkette ist nicht geschlossen" };
      aus += css.slice(i, j + 1); i = j + 1;
    } else if (c === "/" && css[i + 1] === "*") {
      const j = css.indexOf("*/", i + 2);
      if (j < 0) return { fehler: "Ein Kommentar ist nicht geschlossen" };
      aus += " "; i = j + 2;
    } else { aus += c; i++; }
  }
  return { text: aus };
}

/** Findet das Zeichen `ziel` auf oberster Ebene (außerhalb von Klammern und Zeichenketten). -1 wenn keins. */
function finde(text, von, ziele) {
  let tiefe = 0;
  for (let i = von; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'") { const j = text.indexOf(c, i + 1); if (j < 0) return -1; i = j; continue; }
    if (c === "(") tiefe++;
    else if (c === ")") tiefe--;
    else if (tiefe === 0 && ziele.includes(c)) return i;
  }
  return -1;
}

function blockEnde(text, offen) {
  let tiefe = 0;
  for (let i = offen; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'") { const j = text.indexOf(c, i + 1); if (j < 0) return -1; i = j; continue; }
    if (c === "{") tiefe++;
    else if (c === "}") { tiefe--; if (tiefe === 0) return i; }
  }
  return -1;
}

export function pruefeCss(css, vertrag, assetNamen = [], optionen = {}) {
  const f = [];
  const g = vertrag.grenzen;
  const v = vorbereiten(css, g);
  if (v.fehler) return [v.fehler];
  const haken = new Set(vertrag.haken);
  const ctx = { f, vertrag, g, haken, attrErlaubt: Object.assign({}, optionen, vertrag.attribute), regeln: 0, assets: new Set(assetNamen), keyframesDef: new Set(), keyframesNutz: new Set(), schriften: new Set() };
  regelListe(v.text, 0, ctx);
  for (const k of ctx.keyframesNutz) if (!ctx.keyframesDef.has(k)) f.push(`Animation "${k}" ist nicht in dieser Datei definiert`);
  return f;
}

function regelListe(text, tiefe, ctx) {
  const { f, g } = ctx;
  if (tiefe > g.tiefe) { f.push("Zu tief verschachtelt"); return; }
  let i = 0;
  while (i < text.length) {
    while (i < text.length && /\s/.test(text[i])) i++;
    if (i >= text.length) break;
    if (++ctx.regeln > g.regeln) { f.push(`Mehr als ${g.regeln} Regeln`); return; }
    const kopfEnde = finde(text, i, ["{", ";", "}"]);
    if (kopfEnde < 0 || text[kopfEnde] !== "{") { f.push(`Unerwartetes Ende bei "${text.slice(i, i + 40).trim()}"`); return; }
    const kopf = text.slice(i, kopfEnde).trim();
    const ende = blockEnde(text, kopfEnde);
    if (ende < 0) { f.push(`Block nicht geschlossen bei "${kopf.slice(0, 40)}"`); return; }
    const inhalt = text.slice(kopfEnde + 1, ende);
    if (kopf.startsWith("@")) atRegel(kopf, inhalt, tiefe, ctx);
    else styleRegel(kopf, inhalt, ctx);
    i = ende + 1;
  }
}

function atRegel(kopf, inhalt, tiefe, ctx) {
  const { f } = ctx;
  const m = /^@([a-z-]+)\s*(.*)$/s.exec(kopf);
  const name = m ? m[1] : "";
  const rest = m ? m[2].trim() : "";
  if (name === "media") {
    pruefeMedia(rest, f);
    regelListe(inhalt, tiefe + 1, ctx);
  } else if (name === "keyframes") {
    if (!/^wk-[a-z0-9-]{1,40}$/.test(rest)) { f.push(`@keyframes: Name muss mit "wk-" beginnen (${rest.slice(0, 30)})`); return; }
    ctx.keyframesDef.add(rest);
    let i = 0;
    while (i < inhalt.length) {
      while (i < inhalt.length && /\s/.test(inhalt[i])) i++;
      if (i >= inhalt.length) break;
      const k = finde(inhalt, i, ["{"]);
      const e = k < 0 ? -1 : blockEnde(inhalt, k);
      if (k < 0 || e < 0) { f.push("@keyframes: Block kaputt"); return; }
      const sel = inhalt.slice(i, k).trim();
      if (!/^(from|to|[0-9]{1,3}(\.[0-9]+)?%)(\s*,\s*(from|to|[0-9]{1,3}(\.[0-9]+)?%))*$/.test(sel)) f.push(`@keyframes: ungültige Stelle "${sel.slice(0, 30)}"`);
      deklarationen(inhalt.slice(k + 1, e), { art: "keyframes" }, ctx);
      i = e + 1;
    }
  } else if (name === "font-face") {
    if (rest) f.push("@font-face: unerwarteter Text vor {");
    deklarationen(inhalt, { art: "schrift" }, ctx);
  } else {
    f.push(`@${name || "?"} ist nicht erlaubt (erlaubt: @media, @keyframes, @font-face)`);
  }
}

function pruefeMedia(p, f) {
  if (!p || p.length > 200) { f.push("@media: leer oder zu lang"); return; }
  const erlaubt = new Set(["min-width", "max-width", "min-height", "max-height", "orientation", "prefers-color-scheme", "prefers-reduced-motion", "min-aspect-ratio", "max-aspect-ratio"]);
  const rest = p.replace(/\(\s*([a-z-]+)\s*(?::\s*([^)]*))?\)/g, (_, feat, wert) => {
    const w = (wert || "").trim();
    if (!erlaubt.has(feat)) f.push(`@media: "${feat}" ist nicht erlaubt`);
    else if (!/^([0-9.]+(px|em|rem|vw|vh)?|[0-9]+\/[0-9]+|portrait|landscape|dark|light|reduce)?$/.test(w)) f.push(`@media: Wert "${w.slice(0, 20)}" ist nicht erlaubt`);
    return " ";
  });
  if (!/^(\s|and|screen|only|,)*$/.test(rest)) f.push(`@media: unerlaubter Text "${rest.trim().slice(0, 30)}"`);
}

function styleRegel(kopf, inhalt, ctx) {
  const { f, g } = ctx;
  if (!kopf) { f.push("Regel ohne Selektor"); return; }
  if (kopf.length > g.selektorLaenge * 8) { f.push("Selektor zu lang"); return; }
  const teile = [];
  let rest = kopf;
  for (;;) {
    const k = finde(rest, 0, [","]);
    if (k < 0) { teile.push(rest); break; }
    teile.push(rest.slice(0, k)); rest = rest.slice(k + 1);
  }
  let nurWurzel = true, pseudo = false;
  const bereich = new Set();
  for (const t of teile) {
    const r = pruefeSelektor(t.trim(), ctx);
    if (!r.fehler && !r.pseudo) {
      const letzter = t.trim().split(/\s*[>+~]\s*|\s+/).pop();
      for (const m of letzter.matchAll(/\.(wk-[a-z0-9-]+)/g)) if (BEREICHE.has(m[1])) bereich.add(m[1]);
    }
    if (r.fehler) f.push(`Selektor "${t.trim().slice(0, 50)}": ${r.fehler}`);
    if (!r.nurWurzel) nurWurzel = false;
    if (r.pseudo) pseudo = true;
  }
  deklarationen(inhalt, { art: nurWurzel ? "wurzel" : "regel", pseudo, bereich }, ctx);
}

function pruefeSelektor(s, ctx) {
  const { haken, vertrag } = ctx;
  if (!s) return { fehler: "leer" };
  if (s.length > ctx.g.selektorLaenge) return { fehler: "zu lang" };
  let i = 0, nurWurzel = true, hatHaken = false, pseudoEl = false, kompOffen = false, gesehen = 0;
  const attrErlaubt = ctx.attrErlaubt || vertrag.attribute;
  const re = {
    haken: /\.([a-z][a-z0-9-]*)/y,
    wurzel: /:root/y,
    attr: /\[\s*([a-z-]+)\s*=\s*(?:"([a-z-]+)"|([a-z-]+))\s*\]/y,
    pseudoEl: /::([a-z-]+)/y,
    pseudo: /:([a-z-]+)(\(([^()]*)\))?/y,
    komb: /\s*([>+~])\s*|\s+/y
  };
  let erstes = true;
  while (i < s.length) {
    const ch = s[i];
    if (ch === " " || ch === ">" || ch === "+" || ch === "~" || ch === "\n" || ch === "\t") {
      if (!kompOffen) return { fehler: "Kombinator ohne Selektor" };
      re.komb.lastIndex = i; const m = re.komb.exec(s);
      i += m[0].length; kompOffen = false; pseudoEl = false; erstes = true; continue;
    }
    if (pseudoEl) return { fehler: "nach ::before/::after darf nichts mehr folgen" };
    if (ch === ".") {
      re.haken.lastIndex = i; const m = re.haken.exec(s);
      if (!m || !haken.has(m[1])) return { fehler: `unbekannter Haken ".${m ? m[1] : "?"}" (erlaubt sind nur die Haken aus vertrag.json)` };
      hatHaken = true; nurWurzel = false; i += m[0].length;
    } else if (ch === ":" && s[i + 1] !== ":") {
      re.wurzel.lastIndex = i;
      if (re.wurzel.test(s) && erstes) { i += 5; }
      else {
        re.pseudo.lastIndex = i; const m = re.pseudo.exec(s);
        if (!m) return { fehler: "ungültige Pseudoklasse" };
        const nm = ":" + m[1];
        if (m[2] === undefined && PSEUDO_KLASSEN.has(nm)) { /* ok */ }
        else if (/^:nth-(child|of-type)$/.test(nm) && /^(odd|even|[+-]?[0-9]*n?([+-][0-9]+)?)$/.test((m[3] || "").replace(/\s/g, "")) && m[3]) { /* ok */ }
        else if (nm === ":not" && m[3]) {
          const t = m[3].trim();
          const hk = /^\.([a-z][a-z0-9-]*)$/.exec(t);
          if (hk) { if (!haken.has(hk[1])) return { fehler: `in :not(): unbekannter Haken ".${hk[1]}"` }; }
          else if (/^\[/.test(t)) { re.attr.lastIndex = 0; const am = re.attr.exec(t); const wv = am && (am[2] || am[3]); if (!am || am[0].length !== t.length || !attrErlaubt[am[1]] || !attrErlaubt[am[1]].includes(wv)) return { fehler: "in :not(): Attribut nicht erlaubt" }; }
          else if (!PSEUDO_KLASSEN.has(t)) return { fehler: "in :not(): nicht erlaubt" };
        }
        else return { fehler: `Pseudoklasse "${nm}" ist nicht erlaubt` };
        nurWurzel = false; i += m[0].length;
      }
    } else if (ch === ":" && s[i + 1] === ":") {
      re.pseudoEl.lastIndex = i; const m = re.pseudoEl.exec(s);
      if (!m || !PSEUDO_ELEMENTE.has("::" + m[1])) return { fehler: "Pseudoelement nicht erlaubt (nur ::before und ::after)" };
      if (!hatHaken) return { fehler: "::before/::after nur an einem Haken" };
      pseudoEl = true; nurWurzel = false; i += m[0].length;
    } else if (ch === "[") {
      re.attr.lastIndex = i; const m = re.attr.exec(s);
      if (!m) return { fehler: "Attributselektor ungültig (nur [name=\"wert\"])" };
      const wert = m[2] || m[3];
      if (!attrErlaubt[m[1]] || !attrErlaubt[m[1]].includes(wert)) return { fehler: `Attribut [${m[1]}="${wert}"] ist nicht erlaubt` };
      i += m[0].length;
    } else return { fehler: `Zeichen "${ch}" ist nicht erlaubt (keine Tags, kein *, keine IDs, nur Haken, Attribute und einfache Pseudoklassen)` };
    erstes = false; kompOffen = true; gesehen++;
  }
  if (!kompOffen) return { fehler: "endet mit Kombinator" };
  if (!hatHaken && !nurWurzel) return { fehler: "braucht mindestens einen Haken (.wk-...)" };
  if (!hatHaken && nurWurzel && !/^:root/.test(s)) return { fehler: "braucht mindestens einen Haken (.wk-...)" };
  return { nurWurzel: nurWurzel && !hatHaken, pseudo: pseudoEl };
}

function deklarationen(text, k, ctx) {
  const { f } = ctx;
  if (text.includes("{") || text.includes("}")) { f.push("Verschachtelte Regeln sind nicht erlaubt"); return; }
  let rest = text;
  const teile = [];
  for (;;) {
    const e = finde(rest, 0, [";"]);
    if (e < 0) { teile.push(rest); break; }
    teile.push(rest.slice(0, e)); rest = rest.slice(e + 1);
  }
  for (const d of teile) {
    const s = d.trim();
    if (!s) continue;
    const dp = s.indexOf(":");
    if (dp < 1) { f.push(`Deklaration ohne Doppelpunkt: "${s.slice(0, 40)}"`); continue; }
    const prop = s.slice(0, dp).trim().toLowerCase();
    const wert = s.slice(dp + 1).trim();
    deklaration(prop, wert, k, ctx);
  }
}

function deklaration(prop, wert, k, ctx) {
  const { f, vertrag } = ctx;
  const fehler = (m) => f.push(`${prop}: ${m}`);
  if (!wert) return fehler("leer");
  if (k.art === "schrift") return schriftDeklaration(prop, wert, ctx);
  if (prop.startsWith("--")) {
    if (k.art === "keyframes") return fehler("Variablen sind in @keyframes nicht erlaubt");
    const typ = vertrag.variablen[prop];
    if (!typ) return fehler(`unbekannte Variable (erlaubt: ${Object.keys(vertrag.variablen).slice(0, 4).join(", ")} ... laut vertrag.json)`);
    return variablenWert(prop, typ, wert, ctx);
  }
  if (k.art === "wurzel") return fehler("auf :root sind nur --wk-Variablen erlaubt");
  if (k.art === "keyframes") { if (!KEYFRAME_EIGENSCHAFTEN.has(prop)) return fehler("in @keyframes nur transform, opacity, color, background-color"); }
  else if (!EIGENSCHAFTEN.has(prop)) return fehler("Eigenschaft ist nicht erlaubt");
  if (/!/.test(wert)) return fehler("!important ist nicht erlaubt");
  if (k.bereich && k.bereich.size && k.art === "regel") {
    const nurInhalt = k.bereich.size === 1 && k.bereich.has("wk-inhalt");
    if (RASTER_NUR_INHALT.has(prop) && !nurInhalt) return fehler("das Raster legt nur .wk-inhalt fest");
    if (BEREICH_VERBOTEN.has(prop) || (prop === "display" && nurInhalt)) return fehler("auf Bereichen und Bedienelementen nicht erlaubt: Lage, Größe und Reihenfolge bestimmt die App, das Design legt nur das Raster auf .wk-inhalt fest");
    if ([...k.bereich].some((h) => STEUERUNG.has(h)) && STEUERUNG_VERBOTEN.has(prop)) return fehler("auf Bedienelementen nicht erlaubt (Knöpfe bleiben sichtbar und gleich groß)");
  }
  const w = wertSicher(prop, wert, ctx);
  if (w === null) return;
  switch (prop) {
    case "display": if (!ANZEIGE.has(w)) fehler(`"${w}" nicht erlaubt`); break;
    case "position": if (!POSITION.has(w)) fehler("nur relative, absolute, static (nie fixed oder sticky)"); break;
    case "z-index": if (!/^[0-9]$/.test(w) || +w > vertrag.grenzen.zIndexMax) fehler(`ganze Zahl von 0 bis ${vertrag.grenzen.zIndexMax}`); break;
    case "content": if (!k.pseudo) fehler("nur an ::before und ::after"); break;
    case "visibility": if (!/^(visible|hidden)$/.test(w)) fehler("nur visible oder hidden"); break;
    case "mix-blend-mode": if (!/^(normal|multiply|screen|overlay|lighten|darken)$/.test(w)) fehler("nicht erlaubt"); break;
    case "animation": case "animation-name": case "animation-duration": case "animation-delay": animation(prop, w, ctx); break;
    default: break;
  }
}

/** Gemeinsame Prüfung eines Werts. Gibt den bereinigten Text zurück oder null bei Fehler. */
function wertSicher(prop, wert, ctx) {
  const { f, vertrag, assets } = ctx;
  const fehler = (m) => { f.push(`${prop}: ${m}`); return null; };
  // Zeichenketten herausnehmen und einzeln prüfen
  let w = wert;
  const url = [];
  w = w.replace(/url\(\s*(["'])([^"']*)\1\s*\)/gi, (_, q, p) => { url.push(p); return "url()"; });
  if (/url\(/i.test(w.replace(/url\(\)/g, ""))) return fehler("url() nur mit Anführungszeichen und Datei aus assets/ oder fonts/");
  for (const p of url) {
    if (!ASSET_PFAD.test(p)) return fehler(`Datei "${p}": nur assets/… oder fonts/… (kleingeschrieben, png, webp, woff2, svg)`);
    if (!assets.has(p)) return fehler(`Datei "${p}" liegt nicht im Paket`);
    if (!(prop === "background" || prop === "background-image" || prop === "list-style" || prop === "src")) return fehler("url() hier nicht erlaubt (nur background, background-image)");
  }
  let strings = 0;
  w = w.replace(/"([^"]*)"|'([^']*)'/g, (_, a, b) => {
    strings++;
    const s = a !== undefined ? a : b;
    if (prop === "content") { if (!INHALT_ZEICHEN.test(s)) fehler(`Text "${s.slice(0, 12)}": höchstens 8 Zeichen aus Buchstaben, Ziffern und wenigen Symbolen`); }
    else if (prop === "font-family") { if (!/^[A-Za-z0-9 \-]{1,40}$/.test(s)) fehler("Schriftname ungültig"); }
    else if (prop === "grid-template-areas") { if (!/^[a-z. ]{1,60}$/.test(s) || s.split(/\s+/).some((n) => n !== "." && !RASTER_BEREICHE.has(n))) fehler("grid-template-areas: nur die Bereiche " + [...RASTER_BEREICHE].join(", ") + " und \".\""); }
    else fehler("Zeichenketten hier nicht erlaubt");
    return '""';
  });
  if (!WERT_ZEICHEN.test(w)) return fehler("enthält unerlaubte Zeichen");
  // Funktionen
  for (const m of w.matchAll(/([a-zA-Z-]+)\(/g)) {
    const n = m[1].toLowerCase();
    if (!FUNKTIONEN.has(n)) return fehler(`Funktion ${n}() ist nicht erlaubt`);
  }
  // var() nur auf --wk-
  for (const m of w.matchAll(/var\(\s*([^,)\s]*)/gi)) if (!vertrag.variablen[m[1]]) return fehler(`var(${m[1]}): nur Variablen aus vertrag.json`);
  // Zahlen und Unschärfe
  for (const m of w.replace(/#[0-9a-fA-F]+/g, " ").matchAll(/-?[0-9]*\.?[0-9]+/g)) if (Math.abs(parseFloat(m[0])) > 10000) return fehler("Zahl zu groß");
  const un = vertrag.grenzen.unschaerfePx;
  if (prop === "filter" || prop === "backdrop-filter") {
    if (!/^(none|(blur\([0-9.]+px\)|brightness\([0-9.]+%?\)|contrast\([0-9.]+%?\)|saturate\([0-9.]+%?\)|hue-rotate\([0-9.]+deg\)|drop-shadow\([^)]*\))\s*)+$/i.test(w.trim())) return fehler("nur blur, brightness, contrast, saturate, hue-rotate, drop-shadow");
    for (const m of w.matchAll(/blur\(([0-9.]+)px\)/gi)) if (+m[1] > un) return fehler(`blur höchstens ${un}px`);
  }
  if (/^(box-shadow|text-shadow)$/.test(prop)) for (const m of w.matchAll(/(-?[0-9.]+)px\s+(-?[0-9.]+)px\s+([0-9.]+)px/g)) if (+m[3] > 200) return fehler("Unschärfe höchstens 200px");
  return w.trim().toLowerCase() === w.trim() ? w.trim() : w.trim().toLowerCase();
}

function animation(prop, w, ctx) {
  const { f, vertrag } = ctx;
  const fehler = (m) => f.push(`${prop}: ${m}`);
  const min = vertrag.grenzen.minAnimationSekunden;
  if (prop === "animation-name") {
    for (const n of w.split(",").map((x) => x.trim())) { if (n === "none") continue; if (!/^wk-[a-z0-9-]+$/.test(n)) fehler(`Name "${n}" muss mit wk- beginnen`); else ctx.keyframesNutz.add(n); }
    return;
  }
  const entferne = w.replace(/(cubic-bezier|steps)\([^)]*\)/g, " ");
  for (const einzel of entferne.split(",")) {
    const zeiten = [];
    for (const t of einzel.trim().split(/\s+/).filter(Boolean)) {
      if (/^-?[0-9.]+m?s$/.test(t)) zeiten.push(t.endsWith("ms") ? parseFloat(t) / 1000 : parseFloat(t));
      else if (/^[0-9]+$/.test(t)) { if (+t > 1000) fehler("Wiederholungen zu hoch"); }
      else if (ANIMATIONS_WOERTER.has(t)) continue;
      else if (prop === "animation" && /^wk-[a-z0-9-]+$/.test(t)) ctx.keyframesNutz.add(t);
      else if (prop === "animation-delay" || prop === "animation-duration") { fehler(`"${t}" nicht erlaubt`); }
      else fehler(`"${t}" nicht erlaubt`);
    }
    if (prop !== "animation-delay" && zeiten.length && zeiten[0] < min) fehler(`Dauer mindestens ${min} s (kein Blitzen)`);
    if (prop === "animation-duration" && !zeiten.length) fehler("Dauer fehlt");
  }
}

function schriftDeklaration(prop, wert, ctx) {
  const { f, assets } = ctx;
  const fehler = (m) => f.push(`@font-face ${prop}: ${m}`);
  if (prop === "font-family") { if (!/^(["'])[A-Za-z0-9 \-]{1,40}\1$/.test(wert)) fehler('Name in Anführungszeichen'); }
  else if (prop === "src") {
    const m = /^url\(\s*(["'])([^"']+)\1\s*\)\s*format\(\s*(["'])woff2\3\s*\)$/.exec(wert);
    if (!m) fehler('nur url("fonts/name.woff2") format("woff2")');
    else if (!/^fonts\/[a-z0-9][a-z0-9._-]{0,60}\.woff2$/.test(m[2]) || !assets.has(m[2])) fehler(`Datei "${m[2]}" nicht im Paket unter fonts/`);
  }
  else if (prop === "font-weight") { if (!/^(normal|bold|[1-9]00)( [1-9]00)?$/.test(wert)) fehler("ungültig"); }
  else if (prop === "font-style") { if (!/^(normal|italic)$/.test(wert)) fehler("ungültig"); }
  else if (prop === "font-display") { if (!/^(swap|optional|fallback|block)$/.test(wert)) fehler("ungültig"); }
  else if (prop === "unicode-range") { if (!/^U\+[0-9A-Fa-f?-]+(\s*,\s*U\+[0-9A-Fa-f?-]+)*$/.test(wert)) fehler("ungültig"); }
  else fehler("Eigenschaft nicht erlaubt");
}

function variablenWert(prop, typ, wert, ctx) {
  const { f } = ctx;
  const fehler = (m) => f.push(`${prop}: ${m}`);
  if (Array.isArray(typ)) { if (!typ.includes(wert)) fehler(`nur ${typ.join(" | ")}`); return; }
  if (/!/.test(wert)) return fehler("!important ist nicht erlaubt");
  const w = wertSicher(prop, wert, ctx);
  if (w === null) return;
  const hatVar = /var\(/i.test(w);
  if (typ === "rgb-tripel") { if (!/^[0-9]{1,3}\s*,\s*[0-9]{1,3}\s*,\s*[0-9]{1,3}$/.test(w) && !hatVar) fehler("drei Zahlen, zum Beispiel 26, 18, 38"); }
  else if (typ === "farbe") { if (!FARBE.test(w) && !hatVar) fehler("keine gültige Farbe"); }
  else if (typ === "farbe-oder-verlauf") {
    const ok = FARBE.test(w) || /^(repeating-)?(linear|radial|conic)-gradient\(/i.test(w);
    if (!ok && !hatVar) fehler("Farbe oder Verlauf erwartet");
    if (/^[a-z-]*gradient\(/i.test(w)) { const r = w.replace(/[a-z-]+\(/gi, "(").replace(/#[0-9a-f]{3,8}|[0-9.]+(%|deg|px)?|[\s,()\/]|to|top|bottom|left|right|center|closest-side|farthest-corner|circle|ellipse|at|from/gi, ""); if (r) fehler(`Verlauf enthält "${r.slice(0, 15)}"`); }
  }
  else if (typ === "laenge") { if (!/^[0-9.]+(px|rem|em|vw|vh|%)?$|^calc\(/i.test(w) && !hatVar) fehler("Länge erwartet, zum Beispiel 2rem"); }
  else if (typ === "schrift") { if (!/^(["']?[A-Za-z0-9 \-]+["']?\s*,?\s*)+$/.test(wert) && !hatVar) fehler("Schriftliste erwartet"); }
}

/** Alles zusammen für einen Ordner: dateien = [{name, bytes}] mit Namen relativ zum Designordner. */
export function pruefeDesign(ordnerName, dateien, vertrag) {
  const f = [];
  f.push(...pruefeDateien(dateien, vertrag));
  const dec = (n) => { const d = dateien.find((x) => x.name === n); return d ? new TextDecoder("utf-8", { fatal: false }).decode(d.bytes) : null; };
  const man = dec("design.json");
  if (man !== null) f.push(...pruefeManifest(man, vertrag, ordnerName));
  const css = dec("design.css");
  let optionen = {};
  try { const mj = man !== null ? JSON.parse(man) : null; if (mj && mj.optionen !== undefined && pruefeOptionen(mj.optionen).length === 0) optionen = optionenAttribute(mj); } catch (e) { /* Manifest-Fehler stehen schon in der Liste */ }
  if (css !== null) f.push(...pruefeCss(css, vertrag, dateien.map((d) => d.name).filter((n) => ASSET_PFAD.test(n)), optionen).map((m) => `design.css: ${m}`));
  return f;
}
