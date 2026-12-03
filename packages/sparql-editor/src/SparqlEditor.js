import { sparqlLanguage } from '@kurrawongai/codemirror-lang-sparql12'
import Editor from '@rdfjs-elements/editor-base'
import Sparql from 'sparqljs'

const Parsed = Symbol('sparql-object')
const format = 'application/sparql-query'
const generator = new Sparql.Generator()

/**
 * A text editor custom element which highlights and parses SPARQL queries.
 *
 * CodeMirror 6 uses Kurrawong's SPARQL 1.2 draft grammar for highlighting.
 * [sparqljs](https://npm.im/sparqljs) parses the query text and determines
 * which queries the component accepts.
 *
 * ## Usage
 *
 * Simply add the element to a page. It is possible to provide common prefixes and a base IRI
 * so that they don't have to be explicitly added in the SPARQL string
 *
 * ```js
 * import '@rdfjs-elements/sparql-editor'
 * import { html } from 'lit'
 *
 * const value = `CONSTRUCT { ?s ?p ?o }
 * FROM <john-doe>
 * WHERE {
 *   <john-doe> a schema:Person ;
 *     schema:name "John Doe" .
 * }`
 *
 * const template = html`<sparql-editor prefixes="schema" base-iri="http://example.com/" .value="${value}"></sparql-editor>`
 * ```
 *
 * @prop {string} value - The raw contents of the code editor
 *
 * @prop {string} baseIRI - Value of the `BASE` directive which will be injected to the query
 *
 * @readonly @prop {object} query - The JS object representing the query
 *
 * @fires {CustomEvent<{ value: string; query: object }>} parsed - when the editor contents have changed and have been successfully parsed
 * @fires {CustomEvent} parsing-failed - when there as in an error in parsing the query
 */
export class SparqlEditor extends Editor {
  static languages = new Map([[format, sparqlLanguage]])

  static get properties() {
    return {
      baseIRI: { type: String, attribute: 'base-iri' },
    }
  }

  // eslint-disable-next-line class-methods-use-this
  get format() {
    return format
  }

  get query() {
    return this[Parsed]
  }

  async updated(_changedProperties) {
    await super.updated(_changedProperties)

    if (
      _changedProperties.has('prefixes') ||
      _changedProperties.has('customPrefixes')
    ) {
      this.parse()
    }
  }

  async _parse() {
    const { value } = this
    try {
      const parser = new Sparql.Parser({
        baseIRI: this.baseIRI,
        prefixes: await this._combinePrefixes(),
      })

      const query = parser.parse(value)
      this[Parsed] = query

      this.dispatchEvent(
        new CustomEvent('parsed', {
          detail: {
            value: generator.stringify(query),
            query,
          },
        })
      )
    } catch (error) {
      this[Parsed] = undefined
      throw error
    }
  }

  // eslint-disable-next-line class-methods-use-this
  _errorLine(error) {
    const { hash, message } = error

    if (hash) {
      const { loc } = hash
      return {
        from: { line: loc.first_line - 1, ch: loc.first_column },
        to: { line: loc.last_line - 1, ch: loc.last_column },
        message,
      }
    }

    return { message }
  }
}
