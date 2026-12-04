# rdf-editor

A text editor custom element which parses and serializes RDF/JS Quads using a selected RDF format.

## Usage

The element requires a single property/attribute `format` which should be an RDF serialization media type supported by
`@rdfjs/formats-common` package.

The element is easiest to bootstrap by setting the `value` property **before** first render. This property is
only used to provide the initial contents of the editor as it is parsed on first render, when the element has been added
to the page.

```js
import '@rdfjs-elements/rdf-editor'
import { html } from 'lit'

const jsonld = {
  '@context': {
    '@base': 'http://example.com/',
    '@vocab': 'http://schema.org/'
  },
  '@id': 'john-doe',
  '@type': 'Person',
  '@name': 'John Doe'
}

const initialValue = JSON.stringify(jsonld, null, 2)

const template = html`<rdf-editor format="application/ld+json" .value="${initialValue}"></rdf-editor>`
```

By default most common formats are supported

- JSON-LD
- N-Triples
- N-Quads
- RDF/XML
- Turtle/N3
- TriG

CodeMirror 6 provides syntax highlighting. The Kurrawong modes use RDF 1.2 draft
grammars for Turtle, TriG, N-Triples, and N-Quads. JSON-LD uses the JSON grammar
with distinct highlighting for JSON-LD keywords. N3 uses the Turtle tokenizer
and RDF/XML uses the XML grammar. The registered RDF/JS parser determines
which documents the component accepts.

## Properties

| Property         | Attribute        | Modifiers | Type                     | Default | Description                                      |
|------------------|------------------|-----------|--------------------------|---------|--------------------------------------------------|
| `$rdf`           |                  |           |                          | "value" |                                                  |
| `autoParse`      | `auto-parse`     |           | `boolean`                |         | if set to true, parses the contents automatically when typing. Otherwise, parses on `blur` event |
| `codeMirror`     |                  | readonly  | `Element \| null`        |         | The underlying `<rdfjs-codemirror>` wrapper. Its `editor` property exposes a<br />CodeMirror 6 `EditorView` after `ready` resolves. |
| `customPrefixes` | `customPrefixes` |           | `Record<string, string>` | {}      | a map of custom prefixes or overrides            |
| `format`         | `format`         |           | `string`                 |         | Media type of the RDF serialization to use.<br /><br />Custom parsers and serializers must be added to `@rdfjs/formats-common` |
| `isParsing`      | `is-parsing`     |           | `boolean`                | false   | set to true while the elements parses data when the code has changed |
| `noReserialize`  | `no-reserialize` |           | `boolean`                | false   | Prevents the editor from serializing the quads when format changes |
| `parseDelay`     | `parseDelay`     |           | `Number`                 | 250     | time in milliseconds after which parsing will begin while typing. Only applies when `autoParse` is set |
| `prefixes`       | `prefixes`       |           | `string`                 |         | a comma-separated list of prefixes to use for serializing. Any prefix included in the [`@zazuko/vocabularies` package](https://github.com/zazuko/rdf-vocabularies/tree/master/ontologies) can be used |
| `quads`          | `quads`          |           | `Quad[]`                 |         | get or sets the RDF/JS quads                     |
| `readonly`       | `readonly`       |           | `boolean`                |         |                                                  |
| `ready`          | `ready`          |           | `Promise<void>`          |         | resolves when CodeMirror is ready for the current connection |
| `reuseFormats`   | `reuse-formats`  |           | `boolean`                |         |                                                  |
| `value`          | `value`          |           | `string`                 |         | The string representation of the RDF graph.      |

## Methods

| Method                | Type                 |
|-----------------------|----------------------|
| `#configureAutoParse` | `(): void`           |
| `#highlightError`     | `(range: any): void` |
| `#parseIfDirty`       | `(): void`           |
| `#scheduleParse`      | `(): void`           |
| `parse`               | `(): Promise<void>`  |

## Events

| Event             | Type                                             | Description                                      |
|-------------------|--------------------------------------------------|--------------------------------------------------|
| `parsing-failed`  | `CustomEvent<{ notFound?: boolean; error?: Error; }>` | when the editor contents fail to parse. `detail.notFound` is `true` when no parser is available for the format. Otherwise, `detail.error` contains the parser error. |
| `prefixes-parsed` | `CustomEvent<{ prefixes: Record<string, string>; }>` | prefixes returned by parser                      |
| `quads-changed`   | `CustomEvent<{ quads: Quad[]; }>`                | when the editor contents have changed and have been successfully parsed |
| `serialized`      | `CustomEvent<{ value: string; }>`                |                                                  |

## CSS Shadow Parts

| Part                     | Description                                      |
|--------------------------|--------------------------------------------------|
| `CodeMirror`             | The main CodeMirror wrapper                      |
| `CodeMirror-code`        | The document content                             |
| `CodeMirror-gutters`     | The gutter container                             |
| `CodeMirror-linenumbers` | The line number gutter                           |
| `CodeMirror-scroll`      | The scroll container                             |
| `error`                  | Line or part of line highlighted as result of parsing error. By default style is red wavy underline |


# test-rdf-editor

## Properties

| Property         | Attribute        | Modifiers | Type                     | Default | Description                                      |
|------------------|------------------|-----------|--------------------------|---------|--------------------------------------------------|
| `$rdf`           |                  |           |                          | "value" |                                                  |
| `autoParse`      | `auto-parse`     |           | `boolean`                |         | if set to true, parses the contents automatically when typing. Otherwise, parses on `blur` event |
| `codeMirror`     |                  | readonly  | `Element \| null`        |         | The underlying `<rdfjs-codemirror>` wrapper. Its `editor` property exposes a<br />CodeMirror 6 `EditorView` after `ready` resolves. |
| `customPrefixes` | `customPrefixes` |           | `Record<string, string>` | {}      | a map of custom prefixes or overrides            |
| `format`         | `format`         |           | `string`                 |         | Media type of the RDF serialization to use.<br /><br />Custom parsers and serializers must be added to `@rdfjs/formats-common` |
| `isParsing`      | `is-parsing`     |           | `boolean`                | false   | set to true while the elements parses data when the code has changed |
| `noReserialize`  | `no-reserialize` |           | `boolean`                | false   | Prevents the editor from serializing the quads when format changes |
| `parseDelay`     | `parseDelay`     |           | `Number`                 | 250     | time in milliseconds after which parsing will begin while typing. Only applies when `autoParse` is set |
| `prefixes`       | `prefixes`       |           | `string`                 |         | a comma-separated list of prefixes to use for serializing. Any prefix included in the [`@zazuko/vocabularies` package](https://github.com/zazuko/rdf-vocabularies/tree/master/ontologies) can be used |
| `quads`          | `quads`          |           | `Quad[]`                 |         | get or sets the RDF/JS quads                     |
| `readonly`       | `readonly`       |           | `boolean`                |         |                                                  |
| `ready`          | `ready`          |           | `Promise<void>`          |         | resolves when CodeMirror is ready for the current connection |
| `reuseFormats`   | `reuse-formats`  |           | `boolean`                |         |                                                  |
| `value`          | `value`          |           | `string`                 |         | The string representation of the RDF graph.      |

## Methods

| Method                | Type                 |
|-----------------------|----------------------|
| `#configureAutoParse` | `(): void`           |
| `#highlightError`     | `(range: any): void` |
| `#parseIfDirty`       | `(): void`           |
| `#scheduleParse`      | `(): void`           |
| `parse`               | `(): Promise<void>`  |

## Events

| Event             | Type                                             | Description                                      |
|-------------------|--------------------------------------------------|--------------------------------------------------|
| `parsing-failed`  | `CustomEvent<{ notFound?: boolean; error?: Error; }>` | when the editor contents fail to parse. `detail.notFound` is `true` when no parser is available for the format. Otherwise, `detail.error` contains the parser error. |
| `prefixes-parsed` | `CustomEvent<{ prefixes: Record<string, string>; }>` | prefixes returned by parser                      |
| `quads-changed`   | `CustomEvent<{ quads: Quad[]; }>`                | when the editor contents have changed and have been successfully parsed |
| `serialized`      | `CustomEvent<{ value: string; }>`                |                                                  |

## CSS Shadow Parts

| Part                     | Description                                      |
|--------------------------|--------------------------------------------------|
| `CodeMirror`             | The main CodeMirror wrapper                      |
| `CodeMirror-code`        | The document content                             |
| `CodeMirror-gutters`     | The gutter container                             |
| `CodeMirror-linenumbers` | The line number gutter                           |
| `CodeMirror-scroll`      | The scroll container                             |
| `error`                  | Line or part of line highlighted as result of parsing error. By default style is red wavy underline |
