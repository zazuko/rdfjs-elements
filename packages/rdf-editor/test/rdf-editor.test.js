import { language, syntaxTree } from '@codemirror/language'
import {
  html,
  fixture,
  fixtureSync,
  expect,
  nextFrame,
  oneEvent,
} from '@open-wc/testing'
import { rdf, schema } from '@tpluscode/rdf-ns-builders'
import { mediaTypes } from '@rdfjs-elements/formats-pretty'
import TestEnvironment from '@rdfjs-elements/testing/TestEnvironment.js'
import DataFactory from '@rdfjs/data-model/Factory.js'
import Environment from '@zazuko/env-core'
import 'lit-rdf/components/rdf-environment.js'
import { RdfEditor } from '../src/RdfEditor.js'
import '../rdf-editor.js'

const RDF = TestEnvironment()
customElements.define(
  'test-rdf-editor',
  class extends RdfEditor {
    _createEnv(parent) {
      return RDF
    }
  }
)

const { parsers, serializers } = RDF.formats

const quads = [RDF.quad(RDF.blankNode(), RDF.namedNode('p'), RDF.blankNode())]

describe('RdfEditor environment', () => {
  it('creates a built-in format registry for each standalone editor', async () => {
    const first = await fixture(html`<rdf-editor></rdf-editor>`)
    const second = await fixture(html`<rdf-editor></rdf-editor>`)

    expect(first.$rdf.formats).to.not.equal(second.$rdf.formats)
    expect([...first.$rdf.formats.parsers].map(([type]) => type)).to.include(
      mediaTypes.turtle
    )
    expect(
      [...first.$rdf.formats.serializers].map(([type]) => type)
    ).to.include(mediaTypes.turtle)
  })

  it('inherits the contextual environment and replaces its format registry', async () => {
    const parent = TestEnvironment()
    const format = 'application/x-rdf-test-context-only'
    parent.dataset = () => quads
    parent.formats.parsers.set(format, quads)
    parent.formats.serializers.set(format, 'contextual RDF')

    const parentNode = await fixture(
      html`<rdf-environment .rdf="${parent}"></rdf-environment>`
    )
    const editor = await fixture(html`<rdf-editor></rdf-editor>`, {
      parentNode,
    })

    expect(editor.$rdf.dataset).to.equal(parent.dataset)
    for (const kind of ['parsers', 'serializers']) {
      const editorTypes = [...editor.$rdf.formats[kind]].map(([type]) => type)
      const parentTypes = [...parent.formats[kind]].map(([type]) => type)
      expect(editorTypes).to.include(mediaTypes.turtle)
      expect(editorTypes).to.not.include(format)
      expect(parentTypes).to.deep.equal([format])
    }
  })

  it('preserves parent DataFactory', async () => {
    const parent = TestEnvironment()
    const literal = RDF.literal('hello', 'en')
    parent.literal = () => literal
    const parentNode = await fixture(
      html`<rdf-environment .rdf="${parent}"></rdf-environment>`
    )
    const editor = await fixture(html`<rdf-editor></rdf-editor>`, {
      parentNode,
    })

    expect(editor.$rdf.literal('hello')).to.equal(literal)
  })

  it('uses parent serializers when the attribute is set', async () => {
    const parent = TestEnvironment()
    const format = 'application/x-rdf-test-context-only'
    const output = 'serialized by the parent environment'
    parent.formats.serializers.set(format, output)
    const parentNode = await fixture(
      html`<rdf-environment .rdf="${parent}"></rdf-environment>`
    )
    const editor = await fixture(
      html`<rdf-editor format="${format}" reuse-formats></rdf-editor>`,
      { parentNode }
    )

    expect(editor.reuseFormats).to.be.true
    const serialized = oneEvent(editor, 'serialized')
    editor.quads = quads
    await serialized

    expect(editor.value).to.equal(output)
  })

  it('uses built-in formats when the parent has no format registry', async () => {
    const parent = new Environment([DataFactory])
    const parentNode = await fixture(
      html`<rdf-environment .rdf="${parent}"></rdf-environment>`
    )
    const editor = await fixture(
      html`<rdf-editor reuse-formats></rdf-editor>`,
      { parentNode }
    )

    const { parsers, serializers } = editor.$rdf.formats
    expect([...parsers].map(([type]) => type)).to.include(mediaTypes.turtle)
    expect([...serializers].map(([type]) => type)).to.include(mediaTypes.turtle)
  })
})

describe('RdfjsEditor', () => {
  before(() => {
    serializers.set('application/ld+json', '{}')
    serializers.set('text/turtle', '')
  })

  it('leaves the CodeMirror 5 tag available', () => {
    expect(customElements.get('wc-codemirror')).to.be.undefined
  })

  it('parses content on blur', async () => {
    // given
    const format = 'application/x-rdf-test-blur'
    parsers.set(format, [])
    const el = fixtureSync(
      html`<test-rdf-editor format="${format}"></test-rdf-editor>`
    )
    await oneEvent(el, 'quads-changed')
    await el.ready
    parsers.set(format, quads)
    const wrapper = el.codeMirror
    expect(wrapper.localName).to.equal('rdfjs-codemirror')
    const editor = wrapper.editor
    expect(editor.dom.parentElement).to.equal(wrapper)
    expect(wrapper.querySelector('[part="CodeMirror-gutters"]')).to.be.ok
    editor.focus()
    editor.dispatch(editor.state.replaceSelection('foo'))
    expect(el.value).to.equal('foo')
    expect(el.isParsing).to.be.false

    // when
    const parsed = oneEvent(el, 'quads-changed')
    editor.contentDOM.blur()
    await parsed

    // then
    expect(el.quads).to.deep.eq(quads)
  })

  it('parses content on blur only when contents have changed', async () => {
    // given
    const format = 'application/x-rdf-test-unchanged'
    parsers.set(format, quads)
    const el = fixtureSync(
      html`<test-rdf-editor format="${format}"></test-rdf-editor>`
    )
    await oneEvent(el, 'quads-changed')
    await el.ready
    const parsedQuads = el.quads

    // when
    el.codeMirror.editor.focus()
    el.codeMirror.editor.contentDOM.blur()

    // then
    expect(el.isParsing).to.be.false
    expect(el.quads).to.eq(parsedQuads)
  })

  it('emits even when prefixes are returned as parser events', async () => {
    // given
    const format = 'application/x-rdf-test-prefixes'
    parsers.set(format, quads, {
      schema: 'http://schema.org/',
    })
    const el = fixtureSync(
      html`<test-rdf-editor format="${format}"></test-rdf-editor>`
    )

    // when
    const {
      detail: { prefixes },
    } = await oneEvent(el, 'prefixes-parsed')

    // then
    expect(prefixes).to.include({
      schema: 'http://schema.org/',
    })
  })

  describe('.format', () => {
    const triple = '<http://example.org/s> <http://example.org/p> "value"'
    const samples = [
      ['application/ld+json', '{"@id":"http://example.org/s"}', 'JsonText'],
      ['application/rdf+xml', '<rdf:RDF xmlns:rdf="http://example.org/"/>'],
      ['application/n-triples', `${triple} .`, 'NTriplesDoc'],
      [
        'application/n-quads',
        `${triple} <http://example.org/g> .`,
        'NQuadsDoc',
      ],
      ['text/turtle', `${triple} .`, 'TurtleDoc'],
      ['text/n3', `${triple} .`],
      ['application/trig', `<http://example.org/g> { ${triple} . }`, 'TrigDoc'],
    ]

    for (const [format, value, root] of samples) {
      it(`highlights ${format}`, async () => {
        const el = await fixture(
          html`<test-rdf-editor
            format="${format}"
            .value="${value}"
          ></test-rdf-editor>`
        )
        await el.ready

        const { state, contentDOM } = el.codeMirror.editor
        expect(contentDOM.querySelector('.cm-line span[class]')).to.be.ok
        if (root) expect(syntaxTree(state).topNode.name).to.equal(root)
      })
    }

    it('highlights JSON-LD keywords distinctly and updates them on edits', async () => {
      const value = String.raw`{"@context":{"name":"@id"},"\u0040type":"Person","@custom":"contains @context"}`
      const el = await fixture(
        html`<test-rdf-editor
          format="application/ld+json"
          .value="${value}"
        ></test-rdf-editor>`
      )
      await el.ready
      const { contentDOM } = el.codeMirror.editor
      const keywords = () =>
        [...contentDOM.querySelectorAll('.cm-jsonld-keyword')].map(
          mark => mark.textContent
        )

      expect(keywords()).to.deep.equal([
        '"@context"',
        '"@id"',
        String.raw`"\u0040type"`,
      ])
      expect(
        getComputedStyle(contentDOM.querySelector('.cm-jsonld-keyword'))
          .fontWeight
      ).to.equal('700')

      el.value = '{"@graph":[{"name":"example"}]}'
      expect(keywords()).to.deep.equal(['"@graph"'])

      el.format = 'application/json'
      await el.updateComplete
      expect(keywords()).to.be.empty
      expect(contentDOM.querySelector('.cm-line span[class]')).to.be.ok
    })

    it('continues highlighting when a JSON-LD keyword cannot be decoded', async () => {
      const el = await fixture(
        html`<test-rdf-editor format="application/ld+json"></test-rdf-editor>`
      )
      await el.ready
      const { contentDOM } = el.codeMirror.editor
      const parse = JSON.parse

      // The JSON grammar rejects malformed strings before highlighting sees them.
      JSON.parse = (text, reviver) => {
        if (text === '"@id"') throw new SyntaxError('Invalid JSON string')
        return parse(text, reviver)
      }
      try {
        el.value = '{"@id":"http://example.org/s","@type":"Thing"}'
      } finally {
        JSON.parse = parse
      }

      const keywords = [...contentDOM.querySelectorAll('.cm-jsonld-keyword')]
      expect(keywords.map(mark => mark.textContent)).to.deep.equal(['"@type"'])
    })

    it('setting via property set code mirror mode', async () => {
      // given
      const el = await fixture(
        html`<test-rdf-editor format="application/ld+json"></test-rdf-editor> `
      )
      await el.ready

      // when
      el.format = 'text/turtle'
      await nextFrame()

      // then
      expect(el.codeMirror.editor.state.facet(language).name).to.equal('turtle')
    })

    it('setting via property set code mirror mode', async () => {
      // given
      const el = await fixture(
        html`<test-rdf-editor
          format="application/ld+json"
          .quads="${quads}"
        ></test-rdf-editor> `
      )
      await el.ready

      // when
      el.format = 'text/turtle'
      await nextFrame()

      // then
      expect(el.codeMirror.editor.state.facet(language).name).to.equal('turtle')
    })

    it('setting via property reflects attribute', async () => {
      // given
      const el = await fixture(
        html`<test-rdf-editor
          format="application/ld+json"
          .quads="${quads}"
        ></test-rdf-editor> `
      )
      await el.ready

      // when
      el.format = 'text/turtle'
      await nextFrame()
      await el.updateComplete

      // then
      expect(el.getAttribute('format')).to.equal('text/turtle')
    })

    it('setting via attribute set code mirror mode', async () => {
      // given
      const el = await fixture(
        html`<test-rdf-editor format="application/ld+json"></test-rdf-editor> `
      )
      await el.ready

      // when
      el.setAttribute('format', 'text/turtle')
      await nextFrame()

      // then
      expect(el.codeMirror.editor.state.facet(language).name).to.equal('turtle')
    })

    it('setting serializes quads in new format', async () => {
      // given
      const before = 'foo'
      const after = 'bar'
      const el = await fixture(
        html`<test-rdf-editor
          format="application/ld+json"
          .value="${before}"
          .quads="${quads}"
        ></test-rdf-editor>`
      )
      await el.ready
      serializers.set('text/turtle', after)

      // when
      const serialized = oneEvent(el, 'serialized')
      el.format = 'text/turtle'
      await serialized

      // then
      expect(el.value).to.equal('bar')
    })

    it('does not serializes quads in new format when no-reserialize is set', async () => {
      // given
      const before = 'foo'
      const after = 'bar'
      const el = await fixture(
        html`<test-rdf-editor
          format="application/ld+json"
          .value="${before}"
          .quads="${quads}"
          no-reserialize
        ></test-rdf-editor>`
      )
      await el.ready
      serializers.set('text/turtle', after)

      // when
      el.format = 'application/ld+json'

      // then
      await el.updateComplete
      expect(el.value).to.equal('foo')
    })
  })

  describe('.quads', () => {
    it('dispatches event when parser is not found', async () => {
      // given
      const el = fixtureSync(
        html`<test-rdf-editor
          format="application/x-rdf-test-missing"
        ></test-rdf-editor>`
      )

      // when
      const { detail } = await oneEvent(el, 'parsing-failed')

      // then
      expect(detail).to.deep.equal({ notFound: true })
    })

    it('dispatches event when parser throws', async () => {
      // given
      const format = 'application/x-rdf-test-throws'
      const error = new Error('Parsing fails')
      parsers.set(format, error)
      const el = fixtureSync(
        html`<test-rdf-editor format="${format}"></test-rdf-editor>`
      )

      // when
      const { detail } = await oneEvent(el, 'parsing-failed')

      // then
      expect(detail.error).to.equal(error)
    })

    it('highlights the line reported by the RDF parser', async () => {
      // given
      const format = 'application/x-rdf-test-error'
      parsers.set(format, [])
      const el = fixtureSync(
        html`<test-rdf-editor format="${format}"></test-rdf-editor>`
      )
      await oneEvent(el, 'quads-changed')
      await el.ready
      const error = Object.assign(new Error('Invalid RDF'), {
        context: { line: 2 },
      })
      parsers.set(format, error)

      // when
      const failed = oneEvent(el, 'parsing-failed')
      el.value = 'first line\ninvalid line\nthird line'
      await failed

      // then
      const mark = el.shadowRoot.querySelector('[part=error]')
      expect(mark.textContent).to.equal('invalid line')
      expect(mark.title).to.equal(error.message)
    })

    it('gets quads coming from parser', async () => {
      // given
      const format = 'application/x-rdf-test-quads'
      const expected = [RDF.quad(RDF.blankNode(), rdf.type, schema.Person)]
      parsers.set(format, expected)
      const el = fixtureSync(
        html`<test-rdf-editor format="${format}"></test-rdf-editor>`
      )

      // when
      const { detail } = await oneEvent(el, 'quads-changed')

      // then
      expect(el.quads).to.deep.eq(expected)
      expect(detail.value).to.deep.eq(expected)
    })

    it('only emits quads from the current document when a parse is pending', async () => {
      const format = 'application/x-rdf-test-stale-parse'
      const started = Promise.withResolvers()
      const paused = Promise.withResolvers()
      const obsoleteQuad = RDF.quad(RDF.blankNode(), rdf.type, schema.Person)
      const latestQuad = RDF.quad(RDF.blankNode(), rdf.type, schema.Thing)

      parsers.set(format, {
        *[Symbol.iterator]() {
          started.resolve()
          yield paused.promise.then(() => obsoleteQuad)
        },
      })

      const el = fixtureSync(
        html`<test-rdf-editor
          format="${format}"
          .value="${'original text'}"
        ></test-rdf-editor>`
      )
      const emitted = []
      el.addEventListener('quads-changed', event =>
        emitted.push(event.detail.value)
      )
      await started.promise

      const latest = new Promise(resolve => {
        el.addEventListener('quads-changed', event => {
          if (event.detail.value.includes(latestQuad)) resolve()
        })
      })
      parsers.set(format, [latestQuad])
      const editor = el.codeMirror.editor
      editor.dispatch({
        changes: { from: 0, to: editor.state.doc.length, insert: 'new text' },
      })
      await el.parse()
      paused.resolve()

      await latest
      expect(emitted).to.deep.equal([[latestQuad]])
      expect(el.quads).to.deep.equal([latestQuad])
    })

    it('sets serialized string to the editor', async () => {
      // given
      const el = await fixture(
        html`<test-rdf-editor format="foo/bar"></test-rdf-editor>`
      )
      await el.ready
      serializers.set('foo/bar', 'foo bar')

      // when
      el.quads = []
      await oneEvent(el, 'serialized')

      // then
      expect(el.codeMirror.editor.state.doc.toString()).to.equal('foo bar')
      expect(el.value).to.equal('foo bar')
    })

    it('sets serialized string to the editor, no matter the no-reserialize property', async () => {
      // given
      const el = await fixture(
        html`<test-rdf-editor
          format="foo/bar"
          no-reserialize
        ></test-rdf-editor>`
      )
      await el.ready
      serializers.set('foo/bar', 'foo bar')

      // when
      el.quads = []
      await oneEvent(el, 'serialized')

      // then
      expect(el.codeMirror.editor.state.doc.toString()).to.equal('foo bar')
      expect(el.value).to.equal('foo bar')
    })

    it('nicely stringifies JSON-LD', async () => {
      // given
      const el = await fixture(
        html`<test-rdf-editor format="application/ld+json"></test-rdf-editor>`
      )
      await el.ready
      serializers.set('application/ld+json', '{ "foo": "bar" }')

      // when
      el.quads = []
      await oneEvent(el, 'serialized')

      // then
      expect(el.value).to.equal(JSON.stringify({ foo: 'bar' }, null, 2))
    })

    it('dispatches event when serializing is done', async () => {
      // given
      const el = await fixture(
        html`<test-rdf-editor format="foo/bar"></test-rdf-editor>`
      )
      await el.ready
      serializers.set('foo/bar', 'foo bar')

      // when
      const serializedEvent = oneEvent(el, 'serialized')
      el.quads = []
      const {
        detail: { value },
      } = await serializedEvent

      // then
      expect(value).to.equal('foo bar')
    })

    it('serializes using default+additional prefixes', async () => {
      // given
      const el = await fixture(
        html`<test-rdf-editor
          format="foo/bar"
          prefixes="schema,dcterms"
        ></test-rdf-editor>`
      )
      await el.ready
      serializers.set('foo/bar', 'foo bar')

      // when
      el.quads = []
      await oneEvent(el, 'serialized')

      // then
      expect(serializers.lastImport.options.prefixes).to.have.property(
        'schema',
        'http://schema.org/'
      )
      expect(serializers.lastImport.options.prefixes).to.have.property(
        'dcterms',
        'http://purl.org/dc/terms/'
      )
    })

    it('serializes using default+additional prefixes+custom', async () => {
      // given
      const customPrefixes = {
        cc: 'http://example.com/cctv#',
      }
      const el = await fixture(
        html`<test-rdf-editor
          format="foo/bar"
          prefixes="schema,cc"
          .customPrefixes="${customPrefixes}"
        ></test-rdf-editor>`
      )
      await el.ready
      serializers.set('foo/bar', 'foo bar')

      // when
      el.quads = []
      await oneEvent(el, 'serialized')

      // then
      expect(serializers.lastImport.options.prefixes).to.have.property(
        'schema',
        'http://schema.org/'
      )
      expect(serializers.lastImport.options.prefixes).to.have.property(
        'cc',
        'http://example.com/cctv#'
      )
    })

    it('ignores invalid custom prefixes', async () => {
      // given
      const customPrefixes = {
        foo: null,
        bar: undefined,
        baz: '',
        number: 0,
        bool: true,
        obj: {},
        10: 'http://not/string/prefix',
        '': 'http://empty/prefix',
      }
      const el = await fixture(
        html`<test-rdf-editor
          format="foo/bar"
          prefixes="schema"
          .customPrefixes="${customPrefixes}"
        ></test-rdf-editor>`
      )
      await el.ready
      serializers.set('foo/bar', 'foo bar')

      // when
      el.quads = []
      await oneEvent(el, 'serialized')

      // then
      const { prefixes } = serializers.lastImport.options
      expect(prefixes).to.have.property('schema')
      expect(prefixes).not.to.have.property('foo')
      expect(prefixes).not.to.have.property('bar')
      expect(prefixes).not.to.have.property('baz')
      expect(prefixes).not.to.have.property('number')
      expect(prefixes).not.to.have.property('bool')
      expect(prefixes).not.to.have.property('obj')
    })

    it('setter ignore falsy value', async () => {
      // given
      const el = await fixture(
        html`<test-rdf-editor
          format="foo/bar"
          .quads="${quads}"
        ></test-rdf-editor>`
      )
      await el.ready

      // when
      el.quads = undefined

      // then
      expect(el.quads).to.eq(quads)
    })
  })

  describe('.readonly', () => {
    it('applies read-only mode when set on the CodeMirror wrapper', async () => {
      const wrapper = await fixture(html`<rdfjs-codemirror></rdfjs-codemirror>`)
      const { editor } = wrapper

      wrapper.readonly = true
      expect(wrapper.hasAttribute('readonly')).to.be.true
      expect(editor.state.readOnly).to.be.true
      expect(editor.contentDOM.isContentEditable).to.be.false

      wrapper.readonly = false
      expect(wrapper.hasAttribute('readonly')).to.be.false
      expect(editor.state.readOnly).to.be.false
      expect(editor.contentDOM.isContentEditable).to.be.true
    })

    it('should reflect attribute', async () => {
      // given
      const editor = await fixture(
        html`<test-rdf-editor format="foo/bar"></test-rdf-editor>`
      )
      await editor.ready

      // when
      editor.readonly = true
      await editor.updateComplete

      // then
      expect(editor.getAttribute('readonly')).not.to.be.null
    })

    it('applies read-only mode on initialization and when toggled', async () => {
      // given
      const el = await fixture(
        html`<test-rdf-editor
          format="application/ld+json"
          readonly
        ></test-rdf-editor>`
      )
      await el.ready
      expect(el.codeMirror.readonly).to.be.true
      expect(el.codeMirror.editor.state.readOnly).to.be.true
      expect(el.codeMirror.editor.contentDOM.isContentEditable).to.be.false

      // when
      el.readonly = false
      await el.updateComplete

      // then
      expect(el.codeMirror.readonly).to.be.false
      expect(el.codeMirror.editor.state.readOnly).to.be.false
      expect(el.codeMirror.editor.contentDOM.isContentEditable).to.be.true
    })
  })

  describe('.prefixes', () => {
    it('setting triggers serialization', async () => {
      // given
      const el = await fixture(
        html`<test-rdf-editor
          format="foo/bar"
          .quads="${quads}"
        ></test-rdf-editor>`
      )
      await el.ready
      serializers.set('foo/bar', 'after')

      // when
      el.prefixes = 'schema'
      await oneEvent(el, 'serialized')

      // then
      expect(el.codeMirror.editor.state.doc.toString()).to.equal('after')
      expect(el.value).to.equal('after')
    })

    it('setting triggers serialization, also when no-reserialize is set', async () => {
      // given
      const el = await fixture(
        html`<test-rdf-editor
          format="foo/bar"
          .quads="${quads}"
          no-reserialize
        ></test-rdf-editor>`
      )
      await el.ready
      serializers.set('foo/bar', 'after')

      // when
      el.prefixes = 'schema'
      await oneEvent(el, 'serialized')

      // then
      expect(el.codeMirror.editor.state.doc.toString()).to.equal('after')
      expect(el.value).to.equal('after')
    })

    it('setting does not serialize when dataset is empty', async () => {
      // given
      const el = await fixture(
        html`<test-rdf-editor format="foo/bar"></test-rdf-editor>`
      )
      await el.ready
      serializers.set('foo/bar', 'after')

      // when
      el.prefixes = 'schema'
      await nextFrame()

      // then
      expect(el.codeMirror.editor.state.doc.toString()).to.equal('')
      expect(el.value).to.be.eq('')
    })
  })
})
