import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

// Web Test Runner excludes virtual files with this prefix from coverage.
const bundleUrl = '/__web-dev-server-rdf-literal.js'
const resolveDir = fileURLToPath(new URL('.', import.meta.url))

export default function factory() {
  let bundle

  return {
    name: 'stream-faker',
    resolveImport({ source }) {
      return source === 'rdf-literal' ? bundleUrl : undefined
    },
    async serve({ path }) {
      if (path !== bundleUrl) {
        return undefined
      }

      // Bundle the CommonJS implementation and expose fromRdf as a native ESM export.
      bundle ??= build({
        stdin: {
          contents: `const rdfLiteral = require('rdf-literal')
export const { fromRdf } = rdfLiteral
export default rdfLiteral`,
          resolveDir,
        },
        bundle: true,
        format: 'esm',
        platform: 'browser',
        write: false,
      })

      const {
        outputFiles: [file],
      } = await bundle
      return { body: file.text, type: 'js' }
    },
    transform(context) {
      if (context.url.match(/string-to-stream/)) {
        return {
          body: `export default function() {}`,
        }
      }
      if (context.url.match(/@graphy\/core.data.factory/)) {
        return {
          body: `export default {}`,
        }
      }
      if (context.url.match(/node_modules\/into-stream\/index.js$/)) {
        return {
          body: `export { default } from '@rdfjs-elements/testing/into-stream/index.js';`,
        }
      }
      if (
        context.url.match(/node_modules\/readable-stream\/readable.js$/) ||
        context.url.match(/node_modules\/readable-stream\/lib\/ours\/index.js$/)
      ) {
        return {
          body: `export * from '@rdfjs-elements/testing/stream/index.js';
export { default } from '@rdfjs-elements/testing/stream/index.js';`,
        }
      }
      if (context.url.match(/node_modules\/@rdfjs\/sink-map\/index.js$/)) {
        return {
          body: `
            import { FakeSinkMap } from '@rdfjs-elements/testing/sink-map/index.js';
            export { FakeSinkMap as SinkMap } from '@rdfjs-elements/testing/sink-map/index.js';
            export default FakeSinkMap;
          `,
        }
      }
      return context
    },
  }
}
