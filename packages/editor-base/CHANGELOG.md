# @rdfjs-elements/editor-base

## 0.7.0

### Minor Changes

- 2559866: Remove the `@rdfjs-elements/editor-base/EnvironmentMixin` import.

### Patch Changes

- 38902c6: Check the document, format, and connection before publishing parse results or errors.

## 0.6.0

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

## 0.5.2

### Patch Changes

- 75abbc7: `prefixes` property was not correctly applied to serialised output

## 0.5.1

### Patch Changes

- ff2a29e: Updated lit to v3

## 0.5.0

### Minor Changes

- 90ebc06: The package is now explicitly marked as ESM-only

### Patch Changes

- 90ebc06: Update to ESM-only dependencies

## 0.4.2

### Patch Changes

- fbd5755: Update `@tpluscode/rdf-ns-builders` to v2

## 0.4.1

### Patch Changes

- 0164e64: Remove the default prefixes `rdf, rdfs, xsd` (closes #95)

## 0.4.0

### Minor Changes

- 970c196: Update to lit@2

### Patch Changes

- 473d6dd: In certain serializations the editor would scroll up to the top on parse errors. This would have happened if the precise line could not have been determined from the error raised by the respective parser

## 0.3.3

### Patch Changes

- 6d9de99: Update rdf-ns-builders

## 0.3.2

### Patch Changes

- 2c65633: Fixes some issues with synchronization (fixes #62)
- 91c0f7b: Move `customPrefixes` to base editor class

## 0.3.1

### Patch Changes

- af70a4b: In some cases the editor appears to be half-initialized if it was hidden by styles

## 0.3.0

### Minor Changes

- 1d5ee27: Improve loading code-mirror styles:

  - prevent broken layout if styles do not load on time
  - no FOUC - editor is hidden until ready to display

### Patch Changes

- bbd4a99: fix: error thrown when element gets detached

## 0.2.1

### Patch Changes

- efa37df: Setting same value should not move caret position

## 0.2.0

### Minor Changes

- f634b3a: Bump version only

## 0.1.2

### Patch Changes

- 2d71f49: Add .value property
- 14e1621: Add option to parse automaticlly when typing

## 0.1.1

### Patch Changes

- fac4158: Added LICENSE file

## 0.1.0

### Minor Changes

- b6ae5fc: Extracted a shared base class for implemented the editors

### Patch Changes

- d0f7ead: Error highlighting
