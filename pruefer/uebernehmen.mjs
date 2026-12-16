/**
 * Übernimmt Beiträge automatisch, wenn sie sicher sind. Läuft nur im Hauptzweig
 * (Zeitplan oder von Hand), mit dem Prüfer aus dem Hauptzweig.
 *
 * Für jeden offenen Pull Request gilt: genau ein Ordner designs/<id>/, keine gelöschten
 * oder umbenannten Dateien, bei einem schon vorhandenen Design nur vom ersten Autor,
 * und der Prüfer sagt ja. Der Inhalt des Beitrags wird nur als Daten gelesen
 * (git archive, kein Ausführen, keine Verknüpfungen). Gemergt wird genau der geprüfte Stand.
 *
 *   DRY=1 node pruefer/uebernehmen.mjs     nur anzeigen, nichts mergen
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const repo = process.env.GITHUB_REPOSITORY;
const dry = process.env.DRY === "1";
const hier = new URL(".", import.meta.url).pathname;
const run = (cmd, args, opt = {}) => execFileSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 26, ...opt });
const api = (path) => JSON.parse(run("gh", ["api", path]));

const prs = api(`repos/${repo}/pulls?state=open&per_page=50`);
console.log(`${prs.length} offene Pull Requests`);
for (const pr of prs) {
  const n = pr.number;
  const skip = (grund) => console.log(`#${n}: nicht automatisch (${grund})`);
  if (pr.draft) { skip("Entwurf"); continue; }
  const dateien = api(`repos/${repo}/pulls/${n}/files?per_page=100`);
  if (!dateien.length || dateien.length >= 100) { skip("keine oder zu viele Dateien"); continue; }
  const ids = new Set();
  let ok = true;
  for (const f of dateien) {
    const m = /^designs\/([a-z0-9][a-z0-9-]{2,31})\/[^/]/.exec(f.filename);
    if (!m || f.status === "removed" || f.status === "renamed" || f.previous_filename) { ok = false; break; }
    ids.add(m[1]);
  }
  if (!ok || ids.size !== 1) { skip("berührt mehr als einen Designordner oder etwas außerhalb"); continue; }
  const id = [...ids][0];

  // Gehört der Ordner schon jemandem, darf nur dieser ihn ändern.
  const alt = api(`repos/${repo}/commits?path=designs/${id}&per_page=100`);
  if (alt.length >= 100) { skip("Verlauf zu lang für die Prüfung des Autors"); continue; }
  if (alt.length) {
    const erster = alt[alt.length - 1].author && alt[alt.length - 1].author.login;
    if (!erster || erster.toLowerCase() !== pr.user.login.toLowerCase()) { skip(`Design ${id} gehört ${erster || "?"}`); continue; }
  }

  const sha = pr.head.sha;
  const arbeit = mkdtempSync(join(tmpdir(), "uebernehmen-"));
  try {
    run("git", ["fetch", "--depth=1", "origin", `refs/pull/${n}/head`]);
    if (run("git", ["rev-parse", "FETCH_HEAD"]).trim() !== sha) { skip("Stand hat sich währenddessen geändert"); continue; }
    mkdirSync(join(arbeit, "designs"));
    const tar = run("git", ["archive", "--format=tar", "FETCH_HEAD", `designs/${id}`], { encoding: "buffer" });
    run("tar", ["-x", "--no-same-owner", "--no-same-permissions", "-C", arbeit], { input: tar });
    try {
      run("node", [join(hier, "pruefen.mjs"), join(arbeit, "designs")], { stdio: "pipe" });
    } catch (e) {
      skip("Prüfung nicht bestanden:\n" + String(e.stderr || e.stdout).trim().split("\n").slice(0, 8).join("\n")); continue;
    }
    if (dry) { console.log(`#${n}: wäre übernommen (${id}, ${sha.slice(0, 7)})`); continue; }
    run("gh", ["api", "-X", "PUT", `repos/${repo}/pulls/${n}/merge`, "-f", "merge_method=squash", "-f", `sha=${sha}`]);
    console.log(`#${n}: übernommen (${id}, ${sha.slice(0, 7)})`);
  } catch (e) {
    skip("Fehler: " + String(e.message).split("\n")[0]);
  } finally {
    rmSync(arbeit, { recursive: true, force: true });
  }
}
