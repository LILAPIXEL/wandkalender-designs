/**
 * Prüft alle Designs in einem Ordner mit dem Prüfer. Ohne Abhängigkeiten.
 *
 *   node pruefer/pruefen.mjs designs
 *
 * Ordner, die mit _ beginnen (Vorlagen), werden geprüft, aber nie ausgeliefert.
 * Ausgabe: bestandene Ids; Fehler brechen mit Code 1 ab.
 * Verhalten in der CI: nur Dateien lesen, nie etwas aus dem Beitrag ausführen.
 */
import { readFileSync, readdirSync, statSync, lstatSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { pruefeDesign } from "./pruefer.mjs";

const hier = dirname(fileURLToPath(import.meta.url));
const vertrag = JSON.parse(readFileSync(join(hier, "..", "vertrag.json"), "utf8"));
const wurzel = process.argv[2] || join(hier, "..", "designs");
const ci = Boolean(process.env.GITHUB_ACTIONS);

function dateien(ordner, basis = ordner, fehler = []) {
  const aus = [];
  for (const n of readdirSync(ordner)) {
    const p = join(ordner, n);
    const st = lstatSync(p);                       // lstat: Verknüpfungen werden nie verfolgt
    const rel = relative(basis, p).split("\\").join("/");
    if (st.isSymbolicLink()) { fehler.push(`${rel}: Verknüpfungen sind nicht erlaubt`); continue; }
    if (st.isDirectory()) aus.push(...dateien(p, basis, fehler).dateien);
    else aus.push({ name: rel, bytes: new Uint8Array(readFileSync(p)) });
  }
  return { dateien: aus, fehler };
}

let fehlerAnzahl = 0;
const bestanden = [];
for (const name of readdirSync(wurzel).sort()) {
  const p = join(wurzel, name);
  if (!statSync(p).isDirectory()) { console.error(`FEHLER ${name}: im Ordner designs/ gehören nur Designordner`); fehlerAnzahl++; continue; }
  const { dateien: d, fehler: vor } = dateien(p);
  const f = [...vor, ...pruefeDesign(name.replace(/^_/, "").replace(/_/g, "-"), d, vertrag)];
  if (name.startsWith("_")) {
    // Vorlagen tragen den Ordnernamen ohne _ als id
  }
  if (f.length) {
    fehlerAnzahl += f.length;
    for (const m of f) { console.error(`FEHLER  ${name}: ${m}`); if (ci) console.log(`::error file=designs/${name}::${m}`); }
  } else { console.log(`ok      ${name}`); if (!name.startsWith("_")) bestanden.push(name); }
}
console.log(`\n${bestanden.length} Design(s) bestanden: ${bestanden.join(", ") || "-"}`);
process.exit(fehlerAnzahl ? 1 : 0);
