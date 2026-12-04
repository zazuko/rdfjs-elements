import { StateEffect, StateField } from '@codemirror/state'
import { Decoration, EditorView } from '@codemirror/view'
import * as ns from '@tpluscode/rdf-ns-builders'
import { html, css, LitElement } from 'lit'
import { debounce } from 'throttle-debounce'
import './wc-codemirror.js'

const setError = StateEffect.define()
const errorHighlight = StateField.define({
  create: () => Decoration.none,
  update(marks, transaction) {
    const update = transaction.effects.find(effect => effect.is(setError))
    return update ? update.value : marks.map(transaction.changes)
  },
  provide: field => EditorView.decorations.from(field),
})

function documentOffset(doc, position) {
  const line = doc.line(Math.max(1, Math.min(position.line + 1, doc.lines)))
  return line.from + Math.max(0, Math.min(position.ch, line.length))
}

/**
 * A base ("abstract") class, used to implement other text editor `@rdfjs-elements/*`.
 *
 * @prop {Promise<void>} ready - resolves when CodeMirror is ready for the current connection
 *
 * @prop {string} prefixes - a comma-separated list of prefixes to use for serializing. Any prefix included in the [`@zazuko/vocabularies` package](https://github.com/zazuko/rdf-vocabularies/tree/master/ontologies) can be used
 *
 * @prop {boolean} isParsing - set to true while the elements parses data when the code has changed
 *
 * @prop {boolean} autoParse - if set to true, parses the contents automatically when typing. Otherwise, parses on `blur` event
 *
 * @prop {Number} parseDelay - time in milliseconds after which parsing will begin while typing. Only applies when `autoParse` is set
 *
 * @attr {Boolean} ready - set when editor is initialized
 *
 * @prop {Record<string, string>} customPrefixes - a map of custom prefixes or overrides
 *
 * @csspart error - Line or part of line highlighted as result of parsing error. By default style is red wavy underline
 * @csspart CodeMirror - The main CodeMirror wrapper
 * @csspart CodeMirror-scroll - The scroll container
 * @csspart CodeMirror-code - The document content
 * @csspart CodeMirror-gutters - The gutter container
 * @csspart CodeMirror-linenumbers - The line number gutter
 */
export default class Editor extends LitElement {
  #value = ''
  #dirty = false
  #parseRequested = false
  #debouncedParse
  #editorExtensions = [
    errorHighlight,
    EditorView.updateListener.of(update => {
      if (update.docChanged) {
        this.#dirty = true
        if (this.autoParse) this.#debouncedParse()
      }
    }),
    EditorView.domEventHandlers({
      blur: () => {
        if (this.#view && !this.autoParse) this.#parseIfDirty()
      },
    }),
  ]

  static get styles() {
    return css`
      :host {
        display: block;
        text-align: left;
      }

      [part='error'] {
        text-decoration: underline;
        text-decoration-color: red;
        text-decoration-style: wavy;
      }

      .cm-editor,
      rdfjs-codemirror,
      #wrapper {
        width: 100%;
        height: 100%;
      }

      rdfjs-codemirror {
        display: block;
      }

      :host(:not([ready])) #wrapper {
        display: none;
      }
    `
  }

  static get properties() {
    return {
      value: { type: String, noAccessor: true },
      readonly: { type: Boolean, reflect: true },
      prefixes: { type: String, attribute: 'prefixes' },
      isParsing: { type: Boolean, attribute: 'is-parsing', reflect: true },
      autoParse: { type: Boolean, attribute: 'auto-parse' },
      parseDelay: { type: Number },
      customPrefixes: { type: Object },
    }
  }

  constructor() {
    super()
    this.isParsing = false
    this.parseDelay = 250
    this.customPrefixes = {}
  }

  connectedCallback() {
    super.connectedCallback()
    this.#configureAutoParse()
    this.requestUpdate()
    const ready = this.updateComplete.then(() => {
      if (this.ready === ready && this.#view) {
        this.setAttribute('ready', '')
        this.#scheduleParse()
      }
    })
    this.ready = ready
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.removeAttribute('ready')
    this.#debouncedParse?.cancel()
    if (this.isParsing) this.#dirty = true
  }

  get _prefixes() {
    return async () => {
      const prefixes = (this.prefixes || '')
        .split(',')
        .map(prefix => prefix.trim())

      return prefixes.reduce((map, prefix) => {
        if (prefix in ns) {
          return { ...map, [prefix]: ns[prefix]().value }
        }

        return map
      }, {})
    }
  }

  /**
   * The underlying `<rdfjs-codemirror>` wrapper. Its `editor` property exposes a
   * CodeMirror 6 `EditorView` after `ready` resolves.
   */
  get codeMirror() {
    return this.renderRoot?.querySelector('rdfjs-codemirror') ?? null
  }

  get #view() {
    return this.codeMirror?.editor
  }

  /**
   * Gets the text contents of the underlying editor
   * @returns {string}
   */
  get value() {
    return this.codeMirror?.value ?? this.#value
  }

  set value(value) {
    if (typeof value !== 'string' || value === this.value) return

    const codeMirror = this.codeMirror
    this.#dirty = true
    if (codeMirror) {
      codeMirror.value = value
      if (codeMirror.editor && !this.autoParse) this.#parseIfDirty()
    } else {
      this.#value = value
    }
  }

  updated(_changedProperties) {
    super.updated(_changedProperties)
    if (!this.isConnected) return

    if (
      _changedProperties.has('autoParse') ||
      _changedProperties.has('parseDelay')
    ) {
      this.#configureAutoParse()
      if (this.autoParse && this.#dirty) this.#debouncedParse()
    }
  }

  render() {
    return html`<div id="wrapper">
      <rdfjs-codemirror
        .language="${this.constructor.languages?.get(this.format)}"
        .extensions="${this.#editorExtensions}"
        .value="${this.#value}"
        ?readonly="${this.readonly}"
      ></rdfjs-codemirror>
    </div>`
  }

  async parse() {
    if (this.isParsing) {
      this.#parseRequested = true
      return
    }

    const view = this.#view
    const doc = view?.state.doc
    const { format, isConnected, ready, value } = this
    const isCurrent = () =>
      this.ready === ready &&
      this.isConnected === isConnected &&
      this.format === format &&
      this.#view === view &&
      (view ? view.state.doc === doc : this.value === value)

    if (view?.state.field(errorHighlight).size) {
      view.dispatch({ effects: setError.of(Decoration.none) })
    }

    this.#dirty = false
    this.isParsing = true
    try {
      const result = await this._parse()
      if (isCurrent()) {
        this._publishParseResult?.(result, event => {
          if (isCurrent()) this.dispatchEvent(event)
        })
      }
    } catch (error) {
      if (!isCurrent()) return
      this._clearParseResult?.()
      if (view && this._errorLine) {
        this.#highlightError(this._errorLine(error))
      }

      this.dispatchEvent(
        new CustomEvent('parsing-failed', {
          detail: { error },
        })
      )
    } finally {
      this.isParsing = false
      if (this.#parseRequested) {
        this.#parseRequested = false
        if (this.#view) this.parse()
      }
    }
  }

  #configureAutoParse() {
    this.#debouncedParse?.cancel()
    this.#debouncedParse = debounce(this.parseDelay, () => this.#parseIfDirty())
  }

  #scheduleParse() {
    if (this.#dirty) {
      if (this.autoParse) {
        this.#debouncedParse()
      } else {
        this.#parseIfDirty()
      }
    }
  }

  #parseIfDirty() {
    if (this.#dirty) this.parse()
  }

  #highlightError(range) {
    const view = this.#view
    const { doc } = view.state
    const from = documentOffset(doc, range?.from ?? { line: 0, ch: 0 })
    const to = documentOffset(
      doc,
      range?.to ?? { line: 0, ch: Number.MAX_SAFE_INTEGER }
    )

    const effects = []
    if (to > from) {
      const mark = Decoration.mark({
        attributes: { part: 'error', title: range?.message ?? '' },
      })
      effects.push(setError.of(Decoration.set([mark.range(from, to)])))
    }
    if (range?.from) effects.push(EditorView.scrollIntoView(from))
    if (effects.length) view.dispatch({ effects })
  }

  async _combinePrefixes() {
    return Object.entries(this.customPrefixes).reduce(
      (clean, [prefix, namespace]) => {
        if (
          !namespace ||
          !prefix ||
          typeof namespace !== 'string' ||
          typeof prefix !== 'string'
        ) {
          return clean
        }

        return {
          ...clean,
          [prefix]: namespace,
        }
      },
      await this._prefixes()
    )
  }
}
