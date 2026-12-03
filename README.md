# @rdfjs-elements

Custom elements wrapping RDF/JS libraries

## Components

| Component | Package |  | Description |
| -- | -- | -- | -- |
| [`rdf‑editor`](packages/rdf-editor) | [![Published on npm](https://img.shields.io/npm/v/@rdfjs-elements/rdf-editor.svg)](https://www.npmjs.com/package/@rdfjs-elements/rdf-editor) | [API/Demo](https://zazuko.github.io/rdfjs-elements/rdf-editor) | Text editor with code highlighting which uses RDF/JS parsers and serializers |
| [`rdf‑snippet`](packages/rdf-snippet) | [![Published on npm](https://img.shields.io/npm/v/@rdfjs-elements/rdf-snippet.svg)](https://www.npmjs.com/package/@rdfjs-elements/rdf-snippet)| [API/Demo](https://zazuko.github.io/rdfjs-elements/rdf-snippet) | Snippet viewer with ability to switch between RDF representations |
| [`sparql‑editor`](packages/sparql-editor) | [![Published on npm](https://img.shields.io/npm/v/@rdfjs-elements/sparql-editor.svg)](https://www.npmjs.com/package/@rdfjs-elements/sparql-editor)| [API/Demo](https://zazuko.github.io/rdfjs-elements/sparql-editor) | Text editor for SPARQL |

## Upgrading to CodeMirror 6

The RDF and SPARQL editors still expose the underlying editor as
`element.codeMirror.editor`. After `await element.ready`, that property
contains a CodeMirror 6 `EditorView`. Use the component's `value` property to
read or replace the full text. Use the view for editor-specific operations.

| CodeMirror 5 | CodeMirror 6 |
| -- | -- |
| `editor.getValue()` | `editor.state.doc.toString()` |
| `editor.setValue(text)` | `element.value = text` |
| `editor.refresh()` | `editor.requestMeasure()` |

Use the [CodeMirror migration guide](https://codemirror.net/docs/migration/)
for transactions, selections, and extensions. The new `<rdfjs-codemirror>`
wrapper can coexist with the CodeMirror 5 `<wc-codemirror>` element. If you
select the wrapper by tag name, update your selector to `rdfjs-codemirror`.

The [RDF editor](packages/rdf-editor#css-shadow-parts) and
[SPARQL editor](packages/sparql-editor#css-shadow-parts) list the available
CSS parts. Update selectors that referenced CodeMirror 5's scrollbars,
fillers, sizer, lines, cursors, or measurement elements. The RDF editor
displays JavaScript, ECMAScript, and TypeScript MIME types as plain text.

## Other packages

| Package | | Description |
| -- | -- | -- |
| [`@rdfjs-elements/editor-base`](packages/editor-base) | [![Published on npm](https://img.shields.io/npm/v/@rdfjs-elements/editor-base.svg)](https://npm.im/@rdfjs-elements/editor-base) | Base class for editor elements |
| [`@rdfjs-elements/formats-pretty`](packages/formats) | [![Published on npm](https://img.shields.io/npm/v/@rdfjs-elements/formats-pretty.svg)](https://npm.im/@rdfjs-elements/formats-pretty) | [`@rdfjs/formats-common`](https://npm.im/@rdfjs/formats-common) with serializers configured to do pretty-printing  |
| [`@rdfjs-elements/lit-helpers`](packages/lit-helpers) | [![Published on npm](https://img.shields.io/npm/v/@rdfjs-elements/lit-helpers.svg)](https://npm.im/@rdfjs-elements/lit-helpers) | Utilities for using RDF/JS objects with [`lit`](https://npm.im/lit) |
| [`@rdfjs-elements/testing`](packages/testing-helpers) | [![Published on npm](https://img.shields.io/npm/v/@rdfjs-elements/testing.svg)](https://npm.im/@rdfjs-elements/testing) | A [es-dev-server plugin](https://github.com/open-wc/es-dev-server) which serves stubs of node stream modules |
