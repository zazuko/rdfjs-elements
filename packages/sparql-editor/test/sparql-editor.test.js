import { sparqlLanguage } from '@kurrawongai/codemirror-lang-sparql12'
import { expect, fixture, fixtureSync, html, oneEvent } from '@open-wc/testing'
import '../sparql-editor.js'

describe('SparqlEditor', () => {
  it('parses query with base from element property', async () => {
    // given
    const value = 'CONSTRUCT { ?s ?p ?o } WHERE { ?s ?p ?o }'
    const el = fixtureSync(
      html`<sparql-editor
        base-iri="http://foo.bar/"
        .value="${value}"
      ></sparql-editor>`
    )

    // when
    const { detail } = await oneEvent(el, 'parsed')

    // then
    expect(detail.value).to.match(/BASE <http:\/\/foo\.bar\//)
    expect(detail.query.queryType).to.eq('CONSTRUCT')
  })

  it('parses query with prefixes provided as element attribute', async () => {
    // given
    const value = 'SELECT * WHERE { ?s a schema:Person ; foaf:name ?name }'
    const el = fixtureSync(
      html`<sparql-editor
        prefixes="schema,foaf"
        .value="${value}"
      ></sparql-editor>`
    )

    // when
    const { detail } = await oneEvent(el, 'parsed')

    // then
    expect(detail.query.queryType).to.eq('SELECT')
  })

  it('parses query with custom prefixes', async () => {
    // given
    const value = 'SELECT * WHERE { ?s a schema:Person ; foaf:name ?name }'
    const prefixes = {
      schema: 'http://schema.org/',
    }
    const el = fixtureSync(
      html`<sparql-editor
        prefixes="foaf"
        .customPrefixes="${prefixes}"
        .value="${value}"
      ></sparql-editor>`
    )

    // when
    const { detail } = await oneEvent(el, 'parsed')

    // then
    expect(detail.query.queryType).to.eq('SELECT')
  })

  it('parses when value is set', async () => {
    // given
    const el = await fixture(
      html`<sparql-editor prefixes="schema,foaf"></sparql-editor>`
    )

    // when
    await el.ready
    el.value = 'SELECT * WHERE { ?s ?p ?o }'
    const { detail } = await oneEvent(el, 'parsed')

    // then
    expect(detail.query.queryType).to.eq('SELECT')
  })

  it('updates CodeMirror when value is set', async () => {
    // given
    const el = await fixture(html`<sparql-editor></sparql-editor>`)

    // when
    await el.ready
    el.value = 'SELECT * WHERE { ?s ?p ?o }'

    // then
    const { state, contentDOM } = el.codeMirror.editor
    expect(sparqlLanguage.isActiveAt(state, 0)).to.be.true
    expect(state.doc.toString()).to.eq('SELECT * WHERE { ?s ?p ?o }')
    expect(
      contentDOM.querySelector('.cm-line span[class]').textContent
    ).to.equal('SELECT')
  })

  it('keeps the document and auto-parses edits after reconnecting', async () => {
    const el = await fixture(
      html`<sparql-editor auto-parse .parseDelay="${50}"></sparql-editor>`
    )
    await el.ready
    const parsed = oneEvent(el, 'parsed')
    const value = 'SELECT * WHERE { ?s ?p ?o }'
    el.value = value
    await parsed
    const parent = el.parentElement
    const wrapper = el.codeMirror
    expect(wrapper.localName).to.equal('rdfjs-codemirror')
    const view = wrapper.editor

    el.remove()
    expect(wrapper.editor).to.be.null
    expect(wrapper.querySelector('.cm-editor')).to.be.null
    expect(el.value).to.equal(value)
    parent.append(el)
    await el.ready

    expect(el.codeMirror).to.equal(wrapper)
    expect(wrapper.editor).not.to.equal(view)
    expect(wrapper.editor.state.doc.toString()).to.equal(value)
    expect(wrapper.querySelectorAll('.cm-editor')).to.have.length(1)

    const nextParse = oneEvent(el, 'parsed')
    wrapper.editor.dispatch({
      changes: { from: 0, to: value.length, insert: 'ASK WHERE { ?s ?p ?o }' },
    })
    expect((await nextParse).detail.query.queryType).to.equal('ASK')
  })

  it('auto-parses a value set while disconnected after reconnecting', async () => {
    const el = await fixture(
      html`<sparql-editor auto-parse .parseDelay="${50}"></sparql-editor>`
    )
    await el.ready
    const parent = el.parentElement
    el.remove()
    el.value = 'SELECT * WHERE { ?s ?p ?o }'

    const parsed = oneEvent(el, 'parsed')
    parent.append(el)

    expect((await parsed).detail.query.queryType).to.equal('SELECT')
  })

  it('parses a value set during the previous parsed event', async () => {
    const el = await fixture(html`<sparql-editor></sparql-editor>`)
    await el.ready
    el.addEventListener(
      'parsed',
      () => {
        el.value = 'ASK WHERE { ?s ?p ?o }'
      },
      { once: true }
    )

    const first = oneEvent(el, 'parsed')
    el.value = 'SELECT * WHERE { ?s ?p ?o }'
    expect((await first).detail.query.queryType).to.equal('SELECT')
    const second = await oneEvent(el, 'parsed')
    expect(second.detail.query.queryType).to.equal('ASK')
  })

  it('only stores and emits the current query when prefix resolution is pending', async () => {
    const initialText = 'CONSTRUCT { ?s ?p ?o } WHERE { ?s ?p ?o }'
    const el = fixtureSync(
      html`<sparql-editor .value="${initialText}"></sparql-editor>`
    )
    await oneEvent(el, 'parsed')
    const initialQuery = el.query

    const obsoleteStarted = Promise.withResolvers()
    const obsoletePrefixes = Promise.withResolvers()
    const latestStarted = Promise.withResolvers()
    const latestPrefixes = Promise.withResolvers()
    el._combinePrefixes = () => {
      el._combinePrefixes = () => {
        latestStarted.resolve()
        return latestPrefixes.promise
      }
      obsoleteStarted.resolve()
      return obsoletePrefixes.promise
    }

    const emitted = []
    const latest = new Promise(resolve => {
      el.addEventListener('parsed', ({ detail: { query } }) => {
        emitted.push(query)
        if (query.queryType === 'ASK') resolve(query)
      })
    })

    el.value = 'SELECT * WHERE { ?s ?p ?o }'
    await obsoleteStarted.promise
    el.value = 'ASK WHERE { ?s ?p ?o }'
    obsoletePrefixes.resolve({})

    await latestStarted.promise
    const queryWhileLatestPending = el.query
    latestPrefixes.resolve({})
    const latestQuery = await latest

    expect(queryWhileLatestPending).to.equal(initialQuery)
    expect(emitted).to.deep.equal([latestQuery])
    expect(el.query).to.equal(latestQuery)
  })

  it('automatically parses the latest edit without waiting for blur', async () => {
    // given
    const el = await fixture(
      html`<sparql-editor auto-parse .parseDelay="${50}"></sparql-editor>`
    )
    await el.ready
    const editor = el.codeMirror.editor
    editor.focus()

    // when
    const parsed = oneEvent(el, 'parsed')
    editor.dispatch(editor.state.replaceSelection('SELECT'))
    editor.dispatch(editor.state.replaceSelection(' * WHERE { ?s ?p ?o }'))
    expect(el.isParsing).to.be.false
    const { detail } = await parsed

    // then
    expect(detail.query.queryType).to.equal('SELECT')
    expect(editor.hasFocus).to.be.true
  })

  it('dispatches event when parsing fails', async () => {
    // given
    const value = 'SELECT { ?s ?p ?o } WHERE { ?s ?p ?o }'
    const el = fixtureSync(
      html`<sparql-editor .value="${value}"></sparql-editor>`
    )

    // when
    const { detail } = await oneEvent(el, 'parsing-failed')

    // then
    expect(detail.error).to.be.instanceOf(Error)
  })

  it('highlights text when parsing fails', async () => {
    // given
    const value = 'SELECT { ?s ?p ?o } WHERE { ?s ?p ?o }'
    const el = fixtureSync(
      html`<sparql-editor .value="${value}"></sparql-editor>`
    )

    // when
    await oneEvent(el, 'parsing-failed')

    // then
    expect(el.shadowRoot.querySelector('[part=error]')).to.be.ok
  })

  it('clears the previous error highlight while retrying a parse', async () => {
    const value = 'SELECT { ?s ?p ?o } WHERE { ?s ?p ?o }'
    const el = fixtureSync(
      html`<sparql-editor .value="${value}"></sparql-editor>`
    )
    await oneEvent(el, 'parsing-failed')
    expect(el.shadowRoot.querySelector('[part=error]')).to.be.ok

    const retry = el.parse()
    expect(el.shadowRoot.querySelector('[part=error]')).to.be.null

    await retry
    expect(el.shadowRoot.querySelector('[part=error]')).to.be.ok
  })

  it('removes highlight text when parsing succeeds', async () => {
    // given
    const value = 'SELECT { ?s ?p ?o } WHERE { ?s ?p ?o }'
    const el = fixtureSync(
      html`<sparql-editor .value="${value}"></sparql-editor>`
    )
    await oneEvent(el, 'parsing-failed')

    // when
    el.value = 'CONSTRUCT { ?s ?p ?o } WHERE { ?s ?p ?o }'
    await oneEvent(el, 'parsed')

    // then
    expect(el.shadowRoot.querySelector('[part=error]')).to.be.null
  })
})
