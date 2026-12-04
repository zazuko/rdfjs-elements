import { json } from '@codemirror/lang-json'
import { xml } from '@codemirror/lang-xml'
import { StreamLanguage } from '@codemirror/language'
import { turtle } from '@codemirror/legacy-modes/mode/turtle'
import {
  nquadsLanguage,
  ntriplesLanguage,
  trigLanguage,
  turtleLanguage,
} from '@kurrawongai/codemirror-lang-turtle12'
import formats, { mediaTypes } from '@rdfjs-elements/formats-pretty'
import * as builders from '@tpluscode/rdf-ns-builders'
import Editor from '@rdfjs-elements/editor-base'
import { jsonldHighlighting } from './jsonld.js'
import { Environment as EnvironmentController } from 'lit-rdf/controllers.js'
import FormatsFactory from '@rdfjs/formats/Factory.js'
import DataFactory from '@rdfjs/data-model/Factory.js'
import Environment from '@zazuko/env-core'

const Quads = Symbol('parsed quads')
const jsonLanguage = json()
const xmlLanguage = xml()
const notation3Language = StreamLanguage.define(turtle)

const $rdf = Symbol('env')

function parsedPrefixesEvent(parsedPrefixes) {
  const prefixes = {}
  const customPrefixes = { ...parsedPrefixes }

  for (const [prefix, ns] of Object.entries(parsedPrefixes)) {
    if (prefix in builders) {
      prefixes[prefix] = ns
      delete customPrefixes[prefix]
    }
  }

  return new CustomEvent('prefixes-parsed', {
    detail: {
      prefixes: {
        ...prefixes,
        ...customPrefixes,
      },
    },
  })
}

/**
 * A text editor custom element which parses and serializes RDF/JS Quads using a selected RDF format.
 *
 * ## Usage
 *
 * The element requires a single property/attribute `format` which should be an RDF serialization media type supported by
 * `@rdfjs/formats-common` package.
 *
 * The element is easiest to bootstrap by setting the `value` property **before** first render. This property is
 * only used to provide the initial contents of the editor as it is parsed on first render, when the element has been added
 * to the page.
 *
 * ```js
 * import '@rdfjs-elements/rdf-editor'
 * import { html } from 'lit'
 *
 * const jsonld = {
 *   '@context': {
 *     '@base': 'http://example.com/',
 *     '@vocab': 'http://schema.org/'
 *   },
 *   '@id': 'john-doe',
 *   '@type': 'Person',
 *   '@name': 'John Doe'
 * }
 *
 * const initialValue = JSON.stringify(jsonld, null, 2)
 *
 * const template = html`<rdf-editor format="application/ld+json" .value="${initialValue}"></rdf-editor>`
 * ```
 *
 * By default most common formats are supported
 *
 * - JSON-LD
 * - N-Triples
 * - N-Quads
 * - RDF/XML
 * - Turtle/N3
 * - TriG
 *
 * CodeMirror 6 provides syntax highlighting. The Kurrawong modes use RDF 1.2 draft
 * grammars for Turtle, TriG, N-Triples, and N-Quads. JSON-LD uses the JSON grammar
 * with distinct highlighting for JSON-LD keywords. N3 uses the Turtle tokenizer
 * and RDF/XML uses the XML grammar. The registered RDF/JS parser determines
 * which documents the component accepts.
 *
 * @prop {string} value - The string representation of the RDF graph.
 *
 * @prop {string} format - Media type of the RDF serialization to use.
 *
 * Custom parsers and serializers must be added to `@rdfjs/formats-common`
 *
 * @prop {boolean} noReserialize - Prevents the editor from serializing the quads when format changes
 *
 * @prop {Quad[]} quads - get or sets the RDF/JS quads
 *
 * @fires {CustomEvent<{ quads: Quad[]; }>} quads-changed - when the editor contents have changed and have been successfully parsed
 * @fires {CustomEvent<{ notFound?: boolean; error?: Error; }>} parsing-failed - when the editor contents fail to parse. `detail.notFound` is `true` when no parser is available for the format. Otherwise, `detail.error` contains the parser error.
 * @fires {CustomEvent<{ prefixes: Record<string, string>; }>} prefixes-parsed - prefixes returned by parser
 *
 */
export class RdfEditor extends Editor {
  /**
   * @ignore
   */
  static languages = new Map([
    [mediaTypes.jsonLd, [jsonLanguage, jsonldHighlighting]],
    [mediaTypes.rdfXml, xmlLanguage],
    [mediaTypes.ntriples, ntriplesLanguage],
    [mediaTypes.nquads, nquadsLanguage],
    [mediaTypes.turtle, turtleLanguage],
    [mediaTypes.notation3, notation3Language],
    [mediaTypes.trig, trigLanguage],
    ['text/n-triples', ntriplesLanguage],
    ['application/json', jsonLanguage],
    ['application/x-json', jsonLanguage],
    ['application/xml', xmlLanguage],
    ['text/xml', xmlLanguage],
    ['text/html', xmlLanguage],
  ])

  static get properties() {
    return {
      format: { type: String, reflect: true },
      quads: { type: Array },
      noReserialize: { type: Boolean, attribute: 'no-reserialize' },
      reuseFormats: { type: Boolean, attribute: 'reuse-formats' },
    }
  }

  constructor() {
    super()
    this.noReserialize = false
    /**
     * @ignore
     */
    this[$rdf] = new EnvironmentController(
      this,
      parent => {
        this.$rdf = this._createEnv(parent)
      },
      this._createEnv()
    )

    this.$rdf = this[$rdf].value
  }

  /**
   * Gets or set RDF/JS quads. Setting will parse them using the chosen `format` and set to the text editor
   *
   * @returns {Quad[]}
   */
  get quads() {
    return this[Quads]
  }

  set quads(value) {
    if (typeof value === 'undefined' || value === null) {
      return
    }

    const oldValue = this[Quads]
    this[Quads] = value
    this.requestUpdate('quads', oldValue)
  }

  async updated(_changedProperties) {
    super.updated(_changedProperties)

    let shouldSerialize = false
    let shouldParse = false
    const hasQuads = this.quads && this.quads.length > 0
    if (_changedProperties.has('format')) {
      shouldSerialize = hasQuads && !this.noReserialize
      shouldParse = !shouldSerialize
    }
    if (_changedProperties.has('quads')) {
      shouldSerialize = true
    }
    if (
      _changedProperties.has('prefixes') ||
      _changedProperties.has('customPrefixes')
    ) {
      shouldSerialize = hasQuads
    }

    if (shouldParse) {
      this.parse()
    } else if (shouldSerialize) {
      this.__serialize()
    }
  }

  async _parse() {
    const { value, format } = this
    const { toStream } = await import('./stream.js')

    const inputStream = toStream(value)
    const quads = []
    const prefixes = {}

    const quadStream = this.$rdf.formats.parsers.import(format, inputStream)
    if (!quadStream) {
      return undefined
    }

    quadStream.on('prefix', (prefix, ns) => {
      prefixes[prefix] = ns
    })
    for await (const quad of quadStream) {
      quads.push(quad)
    }

    return { quads, prefixes }
  }

  _publishParseResult(result, dispatch) {
    if (!result) {
      dispatch(
        new CustomEvent('parsing-failed', { detail: { notFound: true } })
      )
      return
    }

    const { quads, prefixes } = result
    this[Quads] = quads
    dispatch(
      new CustomEvent('quads-changed', {
        detail: {
          value: quads,
        },
      })
    )
    dispatch(parsedPrefixesEvent(prefixes))
  }

  async __serialize() {
    if (!this.format) return

    await this.ready

    const { Readable } = await import('./stream.js')

    const quads = [...(this.quads || [])]
    const stream = new Readable({
      objectMode: true,
      read() {
        if (quads.length === 0) {
          this.push(null)
          return
        }

        this.push(quads.shift())
      },
    })

    const quadStream = this.$rdf.formats.serializers.import(
      this.format,
      stream,
      {
        prefixes: await this._combinePrefixes(),
      }
    )

    if (!quadStream) {
      this.value = `No serializer found for media type ${this.format}`
      return
    }

    let serialized = ''
    for await (const chunk of quadStream) {
      serialized += chunk
    }

    if (this.format === mediaTypes.jsonLd) {
      serialized = JSON.stringify(JSON.parse(serialized), null, 2)
    }

    this.value = serialized
    this.dispatchEvent(
      new CustomEvent('serialized', {
        detail: {
          value: serialized,
        },
      })
    )
  }

  // eslint-disable-next-line class-methods-use-this
  _errorLine(error) {
    const errorDetails = { message: error.message }

    if (error.context && error.context.line) {
      errorDetails.from = { line: error.context.line - 1, ch: 0 }
      errorDetails.to = {
        line: error.context.line - 1,
        ch: Number.MAX_SAFE_INTEGER,
      }
    }

    return errorDetails
  }

  __notifyParsedPrefixes(parsedPrefixes) {
    const prefixes = {}
    const customPrefixes = { ...parsedPrefixes }

    for (const [prefix, ns] of Object.entries(parsedPrefixes)) {
      if (prefix in builders) {
        prefixes[prefix] = ns
        delete customPrefixes[prefix]
      }
    }

    this.dispatchEvent(
      new CustomEvent('prefixes-parsed', {
        detail: {
          prefixes: {
            ...prefixes,
            ...customPrefixes,
          },
        },
      })
    )
  }

  _createEnv(parent) {
    const factories = []
    if (!parent || !('literal' in parent)) {
      factories.push(DataFactory)
    }

    if (this.reuseFormats && parent?.formats) {
      return new Environment(factories, { parent })
    }

    factories.push(FormatsFactory)
    const env = new Environment(factories, { parent })
    env.formats.import(formats)
    return env
  }
}
