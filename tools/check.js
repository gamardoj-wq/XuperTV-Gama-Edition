#!/usr/bin/env node
"use strict";
/*
 * Comprobador del proyecto XuPer TV Gama Edition 2.0.
 * Uso: node tools/check.js
 * - Sintaxis de todos los JS de la app (node --check).
 * - Textos corruptos (U+FFFD / mojibake) en JS, CSS, HTML y JSON.
 * - Referencias locales de ui/index.html y de los CSS.
 * - Que el lanzador de la raiz abra la copia mantenida (v2.0.0).
 * Sale con codigo 1 si encuentra algo.
 */
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const APP = path.join(ROOT, "v2.0.0", "data", "resources", "app");
const UI = path.join(APP, "ui");
const SKIP_DIRS = /^(node_modules|assets|images|\.git)$/;
const TEXT_EXT = /\.(js|css|html|json)$/i;

const problems = [];

function walk(dir, out) {
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    if (SKIP_DIRS.test(name)) continue;
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function checkSyntax(files) {
  let checked = 0;
  for (const file of files) {
    if (!/\.js$/i.test(file)) continue;
    const r = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
    checked++;
    if (r.status !== 0) {
      problems.push("Sintaxis: " + path.relative(ROOT, file) + "\n" + String(r.stderr || "").split("\n").slice(0, 4).join("\n"));
    }
  }
  return checked;
}

const MOJIBAKE = [
  { name: "U+FFFD", re: /\uFFFD/g },
  { name: "UTF-8 como 1252", re: /Ã[\u0080-\u00BF]|â€|Â[\u00A0-\u00BF]|ðŸ|ï¿½/g }
];

function checkEncoding(files) {
  let checked = 0;
  for (const file of files) {
    if (!TEXT_EXT.test(file)) continue;
    if (/LICENSES?\./i.test(path.basename(file))) continue;
    const text = fs.readFileSync(file, "utf8");
    checked++;
    for (const m of MOJIBAKE) {
      m.re.lastIndex = 0;
      const hit = m.re.exec(text);
      if (hit) {
        const line = text.slice(0, hit.index).split("\n").length;
        problems.push("Texto corrupto (" + m.name + "): " + path.relative(ROOT, file) + ":" + line);
      }
    }
  }
  return checked;
}

function checkHtmlRefs() {
  const indexFile = path.join(UI, "index.html");
  if (!fs.existsSync(indexFile)) return;
  const html = fs.readFileSync(indexFile, "utf8");
  const re = /(?:src|href)="([^"#?]+)(?:\?[^"]*)?"/g;
  const seen = new Set();
  let m;
  while ((m = re.exec(html))) {
    const ref = m[1];
    if (/^(https?:|data:|about:|blob:|mailto:|file:)/i.test(ref) || seen.has(ref)) continue;
    seen.add(ref);
    if (!fs.existsSync(path.resolve(UI, ref))) problems.push("Referencia rota en index.html: " + ref);
  }
}

function checkCssRefs() {
  const cssDir = path.join(UI, "css");
  if (!fs.existsSync(cssDir)) return;
  for (const name of fs.readdirSync(cssDir).filter((x) => x.endsWith(".css"))) {
    const text = fs.readFileSync(path.join(cssDir, name), "utf8");
    const re = /url\((['"]?)([^'")]+)\1\)/g;
    let m;
    while ((m = re.exec(text))) {
      const ref = m[2].trim().split("#")[0].split("?")[0];
      if (!ref || /^(data:|https?:|blob:)/i.test(ref)) continue;
      if (!fs.existsSync(path.resolve(cssDir, ref))) problems.push("Referencia rota en " + name + ": " + ref);
    }
  }
}

function checkLauncher() {
  const bat = path.join(ROOT, "INICIAR XUPERTV 3.1.96.bat");
  if (!fs.existsSync(bat)) return;
  const text = fs.readFileSync(bat, "latin1");
  if (!/v2\.0\.0/i.test(text)) problems.push("El lanzador de la raiz no apunta a v2.0.0");
}

const files = walk(APP, []);
const syntax = checkSyntax(files);
const encoded = checkEncoding(files);
checkHtmlRefs();
checkCssRefs();
checkLauncher();

if (problems.length) {
  console.log("PROBLEMAS (" + problems.length + ")");
  problems.forEach((p) => console.log("- " + p));
  process.exit(1);
}
console.log("OK: " + syntax + " JS con sintaxis valida, " + encoded + " archivos de texto sin corrupcion, referencias locales completas y lanzador correcto.");
