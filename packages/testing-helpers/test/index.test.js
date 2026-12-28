import { expect } from 'chai'
import rdfTesting from '../index.js'

function importModule(body) {
  return import(`data:text/javascript,${encodeURIComponent(body)}`)
}

describe('@rdfjs-elements/testing', () => {
  it('leaves its own sink-map mock intact when installed in node_modules', () => {
    const mock = {
      url: '/node_modules/@rdfjs-elements/testing/sink-map/index.js',
      body: 'export class FakeSinkMap {}',
    }

    expect(rdfTesting().transform(mock).body).to.equal(mock.body)
  })

  it('replaces @rdfjs/sink-map with FakeSinkMap', () => {
    const replacement = rdfTesting().transform({
      url: '/node_modules/@rdfjs/sink-map/index.js',
    })

    expect(replacement.body).to.include('FakeSinkMap as SinkMap')
  })
  it('leaves unrelated imports and requests to the dev server', async () => {
    const plugin = rdfTesting()
    expect(plugin.resolveImport({ source: 'other' })).to.equal(undefined)
    expect(await plugin.serve({ path: '/other.js' })).to.equal(undefined)
  })

  it('serves rdf-literal with a named fromRdf export', async () => {
    const plugin = rdfTesting()
    const path = plugin.resolveImport({ source: 'rdf-literal' })
    const { type, body } = await plugin.serve({ path })

    expect(type).to.equal('js')
    const module = await importModule(body)
    expect(module.fromRdf).to.be.a('function')
    expect(module.fromRdf).to.equal(module.default.fromRdf)
  })

  for (const [source, helper] of [
    ['into-stream/index.js', 'into-stream'],
    ['readable-stream/readable.js', 'stream'],
    ['readable-stream/lib/ours/index.js', 'stream'],
  ]) {
    it(`redirects ${source} to the ${helper} helper`, () => {
      const { body } = rdfTesting().transform({
        url: `/node_modules/${source}`,
      })
      expect(body).to.include(`@rdfjs-elements/testing/${helper}/index.js`)
    })
  }

  for (const [source, type] of [
    ['string-to-stream', 'function'],
    ['@graphy/core.data.factory', 'object'],
  ]) {
    it(`stubs ${source} with a default export of type ${type}`, async () => {
      const url = `/node_modules/${source}/index.js`
      const { body } = rdfTesting().transform({ url })
      const stub = await importModule(body)
      expect(stub.default).to.be.a(type)
    })
  }
})
