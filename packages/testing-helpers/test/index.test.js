import { expect } from 'chai'
import rdfTesting from '../index.js'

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
})
