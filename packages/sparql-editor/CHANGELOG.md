# @rdfjs-elements/sparql-editor

## 0.3.1

### Patch Changes

- 38902c6: Keep the last parsed query when the text changes during prefix resolution, and emit `parsed` only for the current query.
- Updated dependencies [38902c6]
- Updated dependencies [2559866]
  - @rdfjs-elements/editor-base@0.7.0

## 0.3.0

### Minor Changes

- 6dc220b: Upgrade the RDF and SPARQL editors and their shared wrapper to CodeMirror 6.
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

### Patch Changes

- Updated dependencies [6dc220b]
  - @rdfjs-elements/editor-base@0.6.0

## 0.2.3

### Patch Changes

- fbe2b71: Updated `sparqljs`

## 0.2.2

### Patch Changes

- ff2a29e: Updated lit to v3
- Updated dependencies [ff2a29e]
  - @rdfjs-elements/editor-base@0.5.1

## 0.2.1

### Patch Changes

- 51cb152: Updated `sparqljs` to v3.6.2
- Updated dependencies [90ebc06]
- Updated dependencies [90ebc06]
  - @rdfjs-elements/editor-base@0.5.0

## 0.2.0

### Minor Changes

- 970c196: Update to lit@2

### Patch Changes

- Updated dependencies [473d6dd]
- Updated dependencies [970c196]
  - @rdfjs-elements/editor-base@0.4.0

## 0.1.6

### Patch Changes

- 91c0f7b: Adds support for setting custom prefixes to parse
- Updated dependencies [2c65633]
- Updated dependencies [91c0f7b]
  - @rdfjs-elements/editor-base@0.3.2

## 0.1.5

### Patch Changes

- Updated dependencies [bbd4a99]
- Updated dependencies [1d5ee27]
  - @rdfjs-elements/editor-base@0.3.0

## 0.1.4

### Patch Changes

- Updated dependencies [f634b3a]
  - @rdfjs-elements/editor-base@0.2.0

## 0.1.3

### Patch Changes

- 3548e77: `.value` property shadowed from base class (#43)

## 0.1.2

### Patch Changes

- 2d71f49: Add .value property
- 14e1621: Add option to parse automaticlly when typing
- Updated dependencies [2d71f49]
- Updated dependencies [14e1621]
  - @rdfjs-elements/editor-base@0.1.2

## 0.1.1

### Patch Changes

- fac4158: Added LICENSE file
- Updated dependencies [fac4158]
  - @rdfjs-elements/editor-base@0.1.1

## 0.1.0

### Minor Changes

- 255cbde: First version

### Patch Changes

- d0f7ead: Error highlighting
- Updated dependencies [b6ae5fc]
- Updated dependencies [d0f7ead]
  - @rdfjs-elements/editor-base@0.1.0
