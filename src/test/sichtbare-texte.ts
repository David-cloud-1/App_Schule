import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

/** Gemeinsame Hilfe der Text-Wächter (PROJ-130, PROJ-140): liest sichtbare Texte aus dem Quelltext */

/** Eigenschaften, die nur Suchwörter sind (alte Namen in der Schnellsuche) */
const SUCHWOERTER = new Set(['aliases', 'keywords'])

/** Quelldateien eines Ordners ohne Tests und Erzeugtes */
export function dateien(ordner: string): string[] {
  return fs.readdirSync(ordner, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(ordner, e.name)
    if (e.isDirectory()) return e.name === '__fixtures__' ? [] : dateien(p)
    return /\.tsx?$/.test(e.name) && !/\.test\.|\.generated\.|test-utils|test-hilfe/.test(e.name) ? [p] : []
  })
}

function istSuchwort(knoten: ts.Node): boolean {
  for (let n: ts.Node | undefined = knoten.parent; n; n = n.parent) {
    if (ts.isPropertyAssignment(n) && SUCHWOERTER.has(n.name.getText())) return true
  }
  return false
}

/** Strings, Templates und JSX-Text einer Datei; Kommentare, Importe, Typen und Suchwörter zählen nicht */
export function sichtbareTexte(datei: string, quelle: string): { zeile: number; text: string }[] {
  const art = datei.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const sf = ts.createSourceFile(datei, quelle, ts.ScriptTarget.Latest, true, art)
  const texte: { zeile: number; text: string }[] = []
  const besuche = (n: ts.Node) => {
    if (
      ts.isStringLiteral(n) ||
      ts.isNoSubstitutionTemplateLiteral(n) ||
      ts.isTemplateHead(n) ||
      ts.isTemplateMiddle(n) ||
      ts.isTemplateTail(n) ||
      ts.isJsxText(n)
    ) {
      const technisch = ts.isImportDeclaration(n.parent) || ts.isExportDeclaration(n.parent) || ts.isLiteralTypeNode(n.parent)
      if (!technisch && !istSuchwort(n)) {
        texte.push({ zeile: sf.getLineAndCharacterOfPosition(n.getStart()).line + 1, text: n.text })
      }
    }
    ts.forEachChild(n, besuche)
  }
  besuche(sf)
  return texte
}
