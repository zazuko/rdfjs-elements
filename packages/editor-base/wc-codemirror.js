import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from '@codemirror/commands'
import { defaultHighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { Compartment, EditorState } from '@codemirror/state'
import { EditorView, keymap, lineNumbers } from '@codemirror/view'

const language = new Compartment()
const readOnly = new Compartment()

function readOnlyExtensions(value) {
  return [
    EditorState.readOnly.of(value),
    EditorView.editable.of(!value),
    EditorView.contentAttributes.of(value ? { tabindex: '0' } : {}),
  ]
}

class CodeMirrorElement extends HTMLElement {
  static observedAttributes = ['readonly']

  #editor = null
  #value = ''
  #language = []

  extensions = []

  get editor() {
    return this.#editor
  }

  get readonly() {
    return this.hasAttribute('readonly')
  }

  set readonly(value) {
    this.toggleAttribute('readonly', value)
  }

  get value() {
    return this.#editor?.state.doc.toString() ?? this.#value
  }

  set value(value) {
    if (typeof value !== 'string' || value === this.value) return

    if (this.#editor) {
      this.#editor.dispatch({
        changes: { from: 0, to: this.#editor.state.doc.length, insert: value },
      })
    } else {
      this.#value = value
    }
  }

  set language(extension) {
    this.#language = extension ?? []
    this.#editor?.dispatch({ effects: language.reconfigure(this.#language) })
  }

  connectedCallback() {
    const editor = new EditorView({
      doc: this.#value,
      parent: this,
      extensions: [
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        lineNumbers(),
        syntaxHighlighting(defaultHighlightStyle),
        language.of(this.#language),
        readOnly.of(readOnlyExtensions(this.readonly)),
        this.extensions,
      ],
    })
    this.#editor = editor
    editor.dom.setAttribute('part', 'CodeMirror')
    editor.scrollDOM.setAttribute('part', 'CodeMirror-scroll')
    editor.contentDOM.setAttribute('part', 'CodeMirror-code')
    editor.dom
      .querySelector('.cm-gutters')
      ?.setAttribute('part', 'CodeMirror-gutters')
    editor.dom
      .querySelector('.cm-lineNumbers')
      ?.setAttribute('part', 'CodeMirror-linenumbers')
  }

  disconnectedCallback() {
    this.#value = this.value
    const editor = this.#editor
    this.#editor = null
    editor?.destroy()
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if ((oldValue === null) !== (newValue === null)) {
      this.#editor?.dispatch({
        effects: readOnly.reconfigure(readOnlyExtensions(newValue !== null)),
      })
    }
  }
}

customElements.define('rdfjs-codemirror', CodeMirrorElement)
