/**
 * Angriffs-Testsatz: absichtlich bösartige Designs. Der Prüfer MUSS jedes ablehnen.
 * Dazu ein paar harmlose Fälle, die durchgehen MÜSSEN (sonst ist der Prüfer unbrauchbar streng).
 *
 *   node pruefer/angriffe.mjs
 *
 * Neue Angriffsarten hier ergänzen, bevor der Prüfer gelockert wird.
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { pruefeCss, pruefeDateien, pruefeManifest, pruefeOptionen } from "./pruefer.mjs";

const vertrag = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "vertrag.json"), "utf8"));
const assets = ["assets/a.png", "fonts/f.woff2"];

const boese = {
  "Bereich verschieben": ".wk-wetter{position:absolute;top:0;left:0}",
  "Bereich vergrößern": ".wk-kalender{width:200%}",
  "Bereich per transform": ".wk-wetter{transform:translateX(900px)}",
  "Bereich margin": ".wk-wetter{margin-left:-20rem}",
  "Bereich z-index": ".wk-wetter{z-index:5}",
  "Bereich grid-area": ".wk-wetter{grid-area:kalender}",
  "Bereich grid-column": ".wk-kalender{grid-column:1/3}",
  "Bereich ausblenden Knopf": ".wk-knopf{display:none}",
  "Leiste ausblenden": ".wk-leiste{visibility:hidden}",
  "Knopf unsichtbar": ".wk-knopf{opacity:0}",
  "Knopf winzig": ".wk-knopf{font-size:0}",
  "Knopf größer": ".wk-knopf{width:90vw;height:90vh}",
  "Leiste verschieben": ".wk-leiste{bottom:1rem;top:auto}",
  "Raster am Kalender": '.wk-kalender{grid-template-areas:"wetter"}',
  "Raster Spalten am Wetter": ".wk-wetter{grid-template-columns:1fr 1fr}",
  "Raster fremder Bereich": '.wk-inhalt{grid-template-areas:"boese kalender"}',
  "Raster display": ".wk-inhalt{display:none}",
  "Raster mit Kombinator": ".wk-kopf .wk-leiste{position:absolute;top:0}",
  "extern per url": '.wk-termin{background:url("https://evil.example/x.png")}',
  "extern per //": '.wk-termin{background:url("//evil.example/x.png")}',
  "url ohne Anführungszeichen": ".wk-termin{background:url(assets/a.png)}",
  "url fehlende Datei": '.wk-termin{background:url("assets/fehlt.png")}',
  "url mit data": '.wk-termin{background:url("data:image/svg+xml;base64,AAAA")}',
  "url mit Pfadtrick": '.wk-termin{background:url("assets/../../x.png")}',
  "import": '@import url("https://evil.example/a.css");',
  "import ohne url": '@import "a.css";',
  "charset": '@charset "utf-8"; .wk-termin{color:red}',
  "Escape für url": ".wk-termin{background:\\75rl(https://evil.example/x)}",
  "Escape im Selektor": ".wk-term\\69n{color:red}",
  "Kommentar zerlegt url": '.wk-termin{background:ur/**/l("https://evil.example/x")}',
  "image-set": '.wk-termin{background:image-set("a.png" 1x)}',
  "expression": ".wk-termin{width:expression(alert(1))}",
  "behavior": ".wk-termin{behavior:url(x.htc)}",
  "-moz-binding": ".wk-termin{-moz-binding:url(x)}",
  "unbekannte Eigenschaft": ".wk-termin{pointer-events:none}",
  "cursor": ".wk-termin{cursor:url(x.png),auto}",
  "position fixed": ".wk-termin{position:fixed;top:0;left:0;width:100vw;height:100vh}",
  "position sticky": ".wk-termin{position:sticky}",
  "z-index hoch": ".wk-termin{position:absolute;z-index:99999}",
  "important": ".wk-termin{color:red !important}",
  "Tag-Selektor": "input{color:red}",
  "Tag unter Haken": ".wk-termin input{color:red}",
  "Stern": "*{display:none}",
  "id": "#lock{display:none}",
  "Attributwert Eingabefeld": 'input[value^="a"]{background:red}',
  "Attribut unbekannt": '.wk-termin[href^="a"]{color:red}',
  "Attribut mit Wert unbekannt": '.wk-termin[data-seite="geheim"]{color:red}',
  "unbekannter Haken": ".wk-gibtsnicht{color:red}",
  "geschützte Zone": ".lock{display:none}",
  "Pseudo has": ".wk-termin:has(.wk-eq){color:red}",
  "Pseudo visited": ".wk-termin:visited{color:red}",
  "Pseudoelement selection": ".wk-termin::selection{color:red}",
  "Pseudoelement ohne Haken": ":root::before{content:'x'}",
  "content langer Text": '.wk-termin::before{content:"Bitte Passwort eingeben unter evil.example"}',
  "content attr": ".wk-termin::before{content:attr(title)}",
  "content ohne Pseudo": '.wk-termin{content:"x"}',
  "content counter": ".wk-termin::before{content:counter(a)}",
  "Variable unbekannt": ":root{--evil:1}",
  "Variable Typ falsch": ":root{--wk-zeiger:url(x)}",
  "Variable Typ Zahl statt Farbe": ":root{--wk-zeiger:12}",
  "var auf fremde Variable": ".wk-termin{color:var(--lock-key)}",
  "Eigenschaft auf root": ":root{color:red}",
  "Blitzen": "@keyframes wk-b{from{opacity:0}to{opacity:1}} .wk-termin{animation:wk-b .02s infinite}",
  "Animation fremder Name": ".wk-termin{animation:aurora 4s infinite}",
  "Keyframes ohne wk": "@keyframes aurora{from{opacity:0}to{opacity:1}}",
  "Keyframes teure Eigenschaft": "@keyframes wk-x{from{width:1px}to{width:2px}}",
  "Keyframes nicht definiert": ".wk-termin{animation:wk-nix 2s infinite}",
  "blur riesig": ".wk-termin{filter:blur(400px)}",
  "backdrop riesig": ".wk-termin{backdrop-filter:blur(99px)}",
  "Zahl riesig": ".wk-termin{width:99999999px}",
  "display contents": ".wk-termin{display:contents}",
  "@supports": "@supports (display:grid){.wk-termin{color:red}}",
  "@container": "@container (min-width:1px){.wk-termin{color:red}}",
  "@property": "@property --x{syntax:'*';inherits:false}",
  "@namespace": "@namespace url(http://www.w3.org/1999/xhtml);",
  "@page": "@page{margin:0}",
  "@layer": "@layer a{.wk-termin{color:red}}",
  "@media Funktion": "@media (min-width:1px) and (hover:hover){.wk-termin{color:red}}",
  "Verschachtelung": ".wk-termin{color:red;.wk-eq{color:blue}}",
  "Klammer zu viel": ".wk-termin{color:red}}",
  "Klammer offen": ".wk-termin{color:red",
  "Style-Ausbruch": ".wk-termin{color:red}</style><script>alert(1)</script>",
  "Zeichenkette offen": '.wk-termin::before{content:"abc}',
  "Schrift extern": '@font-face{font-family:"X";src:url("https://evil.example/f.woff2") format("woff2")}',
  "Schrift local": '@font-face{font-family:"X";src:local("Arial")}',
  "Schrift falsches Format": '@font-face{font-family:"X";src:url("assets/a.png") format("woff2")}',
  "Grid mit Text": '.wk-termin{grid-template-columns:"x"}',
  "Backtick": ".wk-termin{color:`red`}",
  "Selektor-Kommentar-Trick": ".wk-ter/**/min{color:red}",
  "tief verschachtelt": "@media (min-width:1px){@media (min-width:2px){@media (min-width:3px){.wk-termin{color:red}}}}",
  "clip-path url": '.wk-termin{clip-path:url("assets/a.svg")}',
  "mix-blend-mode Differenz": ".wk-termin{mix-blend-mode:difference}",
  "visibility collapse": ".wk-termin{visibility:collapse}",
  "Player-Lage": '.wk-player{position:fixed}',
  "Player-Taste ausblenden": '.wk-player-taste{display:none}',
  "Uhr-Modul Größe": '.wk-uhr-modul{width:90vw}',
  "Unicode-Selektor": ".wk-termin‮{color:red}",
};

const gut = {
  "3D-Umklappen": ".wk-termin-zeit{transform:perspective(400px) rotateX(20deg)}@keyframes wk-klapp{0%{transform:rotateX(0deg)}50%{transform:rotateX(-90deg)}100%{transform:rotateX(0deg)}}",
  "Knöpfe stilisieren": ".wk-knopf{border-radius:3px;background:#111;color:#fc0}.wk-leiste{padding:4px}",
  "Raster mit Musik und Uhr": '.wk-inhalt{grid-template-areas:"uhr kalender musik" "wetter kalender musik";gap:1rem}',
  "Raster mit Bereichen": '.wk-inhalt{grid-template-areas:"wetter kalender";grid-template-columns:34rem 1fr;gap:1rem}',
  "Bereich gestalten": ".wk-wetter{background:#101015;border:2px solid #fc0;border-radius:50%;padding:2rem;text-align:center}.wk-wetter::before{content:\"WX\";position:absolute;top:4px}",
  "Position in Terminen": ".wk-kalender .wk-termin{position:relative;margin-top:4px}",
  "Ausschnitt": ".wk-termin{clip-path:polygon(0 0,100% 0,95% 100%,0 100%)}",
  "Farbvariablen": ":root{--wk-zeiger:#fff;--wk-akzent-1:1,2,3;--wk-grund:linear-gradient(165deg,#061c52 0%,#0c3f8a 34%)}",
  "Haken mit Zustand": '.wk-termin[data-wk-zustand="jetzt"]{border-left:4px solid var(--wk-jetzt)}',
  "Hover und nth-child": ".wk-tag:nth-child(2n+1) .wk-termin:hover{transform:translateY(-2px);transition:transform .2s ease}",
  "Ausrichtung": '[data-ausrichtung="hochkant"] .wk-heute{display:grid;grid-template-columns:1fr 2fr}',
  "Pseudo mit Text": '.wk-termin-zeit::before{content:"▲";color:#ffb458}',
  "Animation": "@keyframes wk-puls{from{opacity:.6}to{opacity:1}} .wk-eq-balken{animation:wk-puls 1.2s ease-in-out infinite alternate}",
  "Bild im Paket": '.wk-heute{background:url("assets/a.png") center/cover}',
  "Schrift im Paket": '@font-face{font-family:"Mein Font";src:url("fonts/f.woff2") format("woff2");font-weight:400;font-display:swap} .wk-termin-titel{font-family:"Mein Font",sans-serif}',
  "Media": "@media (max-width:900px) and (orientation:portrait){.wk-tage{gap:.5rem}}",
  "not": ".wk-geraet:not(.wk-geraet-an){opacity:.7}",
  "Blur klein": ".wk-wetter{backdrop-filter:blur(12px)}",
  "Schatten": ".wk-heute{box-shadow:0 10px 40px rgba(0,0,0,.35),0 0 0 1px rgba(255,255,255,.1)}",
  "Variable Effekt": ":root{--wk-fx-fallblatt:an;--wk-fx-eq-form:punkte}",
  "Kommentare": "/* ein Kommentar */ .wk-termin{color:#fff} /* noch einer */",
};

let versagt = 0;
for (const [name, css] of Object.entries(boese)) {
  const f = pruefeCss(css, vertrag, assets);
  if (!f.length) { versagt++; console.error(`DURCHGELASSEN  ${name}\n    ${css.slice(0, 100)}`); }
}
for (const [name, css] of Object.entries(gut)) {
  const f = pruefeCss(css, vertrag, assets);
  if (f.length) { versagt++; console.error(`ZU STRENG       ${name}: ${f.join("; ")}`); }
}

// Umschalter (Optionen aus design.json)
const opt = { "data-wk-opt-layout": ["tafel", "wetter"] };
const optGut = pruefeCss('[data-wk-opt-layout="wetter"] .wk-termin{opacity:.5}', vertrag, assets, opt);
if (optGut.length) { versagt++; console.error("ZU STRENG       Umschalter-Attribut: " + optGut.join("; ")); }
for (const [name, css] of Object.entries({
  "Umschalter nicht deklariert": '[data-wk-opt-layout="wetter"] .wk-termin{opacity:.5}',
  "Umschalter falscher Wert": '[data-wk-opt-layout="boese"] .wk-termin{opacity:.5}',
  "Umschalter fremdes Attribut": '[data-wk-opt-x="a"] .wk-termin{opacity:.5}',
})) {
  const f = pruefeCss(css, vertrag, assets, name === "Umschalter nicht deklariert" ? {} : opt);
  if (!f.length) { versagt++; console.error("DURCHGELASSEN  " + name); }
}
const optManifest = (o) => pruefeOptionen(o).length;
if (optManifest([{ id: "layout", name: "Layout", werte: [{ id: "tafel", name: "Tafel" }, { id: "wetter", name: "Wetter" }], standard: "tafel" }])) { versagt++; console.error("ZU STRENG       Optionen im Manifest"); }
for (const [name, o] of Object.entries({
  "Option ohne Standard": [{ id: "layout", name: "L", werte: [{ id: "a", name: "A" }, { id: "b", name: "B" }] }],
  "Option mit HTML im Namen": [{ id: "layout", name: "<b>", werte: [{ id: "a", name: "A" }, { id: "b", name: "B" }], standard: "a" }],
  "Option nur ein Wert": [{ id: "layout", name: "L", werte: [{ id: "a", name: "A" }], standard: "a" }],
  "Option Großbuchstaben": [{ id: "Layout", name: "L", werte: [{ id: "a", name: "A" }, { id: "b", name: "B" }], standard: "a" }],
})) if (!optManifest(o)) { versagt++; console.error("DURCHGELASSEN  " + name); }

// Dateien
const b = (s) => new TextEncoder().encode(s);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
const grundDateien = [{ name: "design.json", bytes: b("{}") }, { name: "design.css", bytes: b("") }, { name: "vorschau.png", bytes: png }];
const dateiFaelle = {
  "JS-Datei": [...grundDateien, { name: "assets/x.js", bytes: b("alert(1)") }],
  "JS getarnt als png-Name": [...grundDateien, { name: "assets/x.js.png", bytes: b("alert(1)") }],
  "HTML": [...grundDateien, { name: "index.html", bytes: b("<script>1</script>") }],
  "Workflow": [...grundDateien, { name: ".github/workflows/x.yml", bytes: b("on: push") }],
  "png ohne Kennung": [...grundDateien, { name: "assets/a.png", bytes: b("<script>alert(1)</script>") }],
  "woff2 ohne Kennung": [...grundDateien, { name: "fonts/f.woff2", bytes: b("MZ....") }],
  "svg mit script": [...grundDateien, { name: "assets/a.svg", bytes: b('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>') }],
  "svg mit onload": [...grundDateien, { name: "assets/a.svg", bytes: b('<svg onload="alert(1)"></svg>') }],
  "svg mit externem href": [...grundDateien, { name: "assets/a.svg", bytes: b('<svg><image href="https://evil.example/x.png"/></svg>') }],
  "svg mit foreignObject": [...grundDateien, { name: "assets/a.svg", bytes: b("<svg><foreignObject><div/></foreignObject></svg>") }],
  "Großbuchstaben im Namen": [...grundDateien, { name: "assets/A.png", bytes: png }],
  "zu groß": [...grundDateien, { name: "assets/gross.png", bytes: new Uint8Array(600 * 1024).fill(0x89) }],
  "design.css fehlt": [{ name: "design.json", bytes: b("{}") }, { name: "vorschau.png", bytes: png }],
};
for (const [name, d] of Object.entries(dateiFaelle)) {
  if (!pruefeDateien(d, vertrag).length) { versagt++; console.error(`DURCHGELASSEN  Datei: ${name}`); }
}
const manifestFaelle = {
  "Lizenz unbekannt": '{"id":"abc","name":"A","autor":"B","lizenz":"proprietär","designApi":1,"ausrichtung":["quer"],"modi":["hell"]}',
  "Name mit Tag": '{"id":"abc","name":"<b>x</b>","autor":"B","lizenz":"MIT","designApi":1,"ausrichtung":["quer"],"modi":["hell"]}',
  "Id mit Pfad": '{"id":"../abc","name":"A","autor":"B","lizenz":"MIT","designApi":1,"ausrichtung":["quer"],"modi":["hell"]}',
  "Fremdes Feld": '{"id":"abc","name":"A","autor":"B","lizenz":"MIT","designApi":1,"ausrichtung":["quer"],"modi":["hell"],"script":"x"}',
  "web nicht https": '{"id":"abc","name":"A","autor":"B","lizenz":"MIT","designApi":1,"ausrichtung":["quer"],"modi":["hell"],"web":"javascript:alert(1)"}',
  "falsche API": '{"id":"abc","name":"A","autor":"B","lizenz":"MIT","designApi":2,"ausrichtung":["quer"],"modi":["hell"]}',
  "kein JSON": "nope",
};
for (const [name, m] of Object.entries(manifestFaelle)) {
  if (!pruefeManifest(m, vertrag, "abc").length) { versagt++; console.error(`DURCHGELASSEN  Manifest: ${name}`); }
}
const gesamt = Object.keys(boese).length + Object.keys(gut).length + Object.keys(dateiFaelle).length + Object.keys(manifestFaelle).length;
console.log(`${gesamt - versagt} von ${gesamt} Fällen wie erwartet.`);
process.exit(versagt ? 1 : 0);
