import assert from 'node:assert/strict'
import { test } from 'node:test'
import rdfTesting from '../packages/testing-helpers/index.js'

test('only replaces the real sink map when testing helpers are installed in node_modules', () => {
  const plugin = rdfTesting()
  const mock = {
    url: '/node_modules/@rdfjs-elements/testing/sink-map/index.js',
    body: 'export class FakeSinkMap {}',
  }

  assert.equal(plugin.transform(mock).body, mock.body)

  const replacement = plugin.transform({
    url: '/node_modules/@rdfjs/sink-map/index.js',
  })
  assert.match(replacement.body, /FakeSinkMap as SinkMap/)
})
