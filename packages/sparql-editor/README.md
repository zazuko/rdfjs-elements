# sparql-editor

A text editor custom element which highlights and parses SPARQL queries.

CodeMirror 6 uses Kurrawong's SPARQL 1.2 draft grammar for highlighting.
[sparqljs](https://npm.im/sparqljs) parses the query text and determines
which queries the component accepts.

## Usage

Simply add the element to a page. It is possible to provide common prefixes and a base IRI
so that they don't have to be explicitly added in the SPARQL string

```js
import '@rdfjs-elements/sparql-editor'
import { html } from 'lit'

const value = `CONSTRUCT { ?s ?p ?o }
FROM <john-doe>
WHERE {
  <john-doe> a schema:Person ;
    schema:name "John Doe" .
}`

const template = html`<sparql-editor prefixes="schema" base-iri="http://example.com/" .value="${value}"></sparql-editor>`
```

## Properties

| Property         | Attribute        | Modifiers | Type                     | Default | Description                                      |
|------------------|------------------|-----------|--------------------------|---------|--------------------------------------------------|
| `autoParse`      | `auto-parse`     |           | `boolean`                |         | if set to true, parses the contents automatically when typing. Otherwise, parses on `blur` event |
| `baseIRI`        | `base-iri`       |           | `string`                 |         | Value of the `BASE` directive which will be injected to the query |
| `codeMirror`     |                  | readonly  | `Element \| null`        |         | The underlying `<rdfjs-codemirror>` wrapper. Its `editor` property exposes a<br />CodeMirror 6 `EditorView` after `ready` resolves. |
| `customPrefixes` | `customPrefixes` |           | `Record<string, string>` | {}      | a map of custom prefixes or overrides            |
| `format`         |                  | readonly  | `string`                 |         |                                                  |
| `isParsing`      | `is-parsing`     |           | `boolean`                | false   | set to true while the elements parses data when the code has changed |
| `parseDelay`     | `parseDelay`     |           | `Number`                 | 250     | time in milliseconds after which parsing will begin while typing. Only applies when `autoParse` is set |
| `prefixes`       | `prefixes`       |           | `string`                 |         | a comma-separated list of prefixes to use for serializing. Any prefix included in the [`@zazuko/vocabularies` package](https://github.com/zazuko/rdf-vocabularies/tree/master/ontologies) can be used |
| `query`          |                  |           | `object`                 |         | The JS object representing the query             |
| `readonly`       | `readonly`       |           | `boolean`                |         |                                                  |
| `ready`          | `ready`          |           | `Promise<void>`          |         | resolves when CodeMirror is ready for the current connection |
| `value`          | `value`          |           | `string`                 |         | The raw contents of the code editor              |

## Methods

| Method                | Type                 |
|-----------------------|----------------------|
| `#configureAutoParse` | `(): void`           |
| `#highlightError`     | `(range: any): void` |
| `#parseIfDirty`       | `(): void`           |
| `#scheduleParse`      | `(): void`           |
| `parse`               | `(): Promise<void>`  |

## Events

| Event            | Type                                            | Description                                      |
|------------------|-------------------------------------------------|--------------------------------------------------|
| `parsed`         | `CustomEvent<{ value: string; query: object }>` | when the editor contents have changed and have been successfully parsed |
| `parsing-failed` | `CustomEvent`                                   | when there as in an error in parsing the query   |

## CSS Shadow Parts

| Part                     | Description                                      |
|--------------------------|--------------------------------------------------|
| `CodeMirror`             | The main CodeMirror wrapper                      |
| `CodeMirror-code`        | The document content                             |
| `CodeMirror-gutters`     | The gutter container                             |
| `CodeMirror-linenumbers` | The line number gutter                           |
| `CodeMirror-scroll`      | The scroll container                             |
| `error`                  | Line or part of line highlighted as result of parsing error. By default style is red wavy underline |
