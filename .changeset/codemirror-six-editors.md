---
"@rdfjs-elements/editor-base": minor
"@rdfjs-elements/rdf-editor": minor
"@rdfjs-elements/sparql-editor": minor
"@rdfjs-elements/rdf-snippet": patch
---

Upgrade the RDF and SPARQL editors and their shared wrapper to CodeMirror 6.
`element.codeMirror.editor` now exposes an `EditorView`. Use `element.value`
to read or replace the full text and use the CodeMirror 6 view API for direct
editor operations. The new wrapper uses `<rdfjs-codemirror>` and can coexist
with the CodeMirror 5 `<wc-codemirror>` element. Update selectors that target
the old wrapper tag or CodeMirror 5-specific CSS parts.

The RDF and SPARQL editors use Kurrawong's Lezer grammars to highlight Turtle,
TriG, N-Triples, N-Quads, and SPARQL. JSON-LD uses CodeMirror's JSON grammar
with distinct keyword highlighting. JavaScript and TypeScript MIME aliases
now display as plain text. Validation still uses the registered RDF/JS
parsers and `sparqljs`. RDF snippets use the upgraded RDF editor for highlighting.
