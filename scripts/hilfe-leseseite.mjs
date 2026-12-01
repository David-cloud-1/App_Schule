// PROJ-140: baut aus src/lib/hilfe-texte.ts eine Leseseite zum Gegenlesen am Stück.
// Aufruf: npm run hilfe:leseseite → docs/vorschau/proj140-hilfetexte.html
import fs from 'node:fs'
import ts from 'typescript'

const js = ts.transpileModule(fs.readFileSync('src/lib/hilfe-texte.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText
const { HILFE_TEXTE } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`)

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const fett = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
const seiten = Object.entries(HILFE_TEXTE)

const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hilfetexte zum Gegenlesen (PROJ-140)</title>
<style>
body{font:17px/1.6 -apple-system,"Segoe UI",sans-serif;background:#f7f6f2;color:#1d2420;margin:0}
main{max-width:46rem;margin:auto;padding:2rem 1rem}
section{background:#fff;border:1px solid #ddd9cf;border-radius:12px;padding:1rem 1.5rem 1.25rem;margin:1.5rem 0}
h2{margin:.25rem 0 .5rem}h3{font-size:.9rem;color:#5c655f;margin:1.25rem 0 .25rem}h4{margin:.9rem 0 .25rem}
ol,ul{margin:0;padding-left:1.4rem}dt{font-weight:600;margin-top:.4rem}dd{margin:0;color:#5c655f}
nav ul{columns:2}a{color:#095f90}@media(max-width:600px){nav ul{columns:1}}@media print{section{break-inside:avoid}}
</style></head><body><main>
<h1>Hilfetexte zum Gegenlesen</h1>
<p>${seiten.length} Seiten. Fett steht, was in der App wörtlich so heißt. Erzeugt aus <code>src/lib/hilfe-texte.ts</code>, hier bitte nichts ändern.</p>
<nav><ul>${seiten.map(([id, t]) => `<li><a href="#${id}">${esc(t.titel)}</a></li>`).join('')}</ul></nav>
${seiten
  .map(
    ([id, t]) => `<section id="${id}"><h2>${esc(t.titel)}</h2>
<h3>Wozu?</h3><p style="margin:0">${fett(t.wozu)}</p>
<h3>So geht’s</h3>${t.aufgaben.map((a) => `<h4>${esc(a.titel)}</h4><ol>${a.schritte.map((s) => `<li>${fett(s)}</li>`).join('')}</ol>`).join('')}
${t.begriffe?.length ? `<h3>Begriffe</h3><dl style="margin:0">${t.begriffe.map((b) => `<dt>${esc(b.wort)}</dt><dd>${fett(b.bedeutung)}</dd>`).join('')}</dl>` : ''}
</section>`,
  )
  .join('\n')}
</main></body></html>
`
fs.writeFileSync('docs/vorschau/proj140-hilfetexte.html', html)
console.log(`docs/vorschau/proj140-hilfetexte.html: ${seiten.length} Seiten`)
