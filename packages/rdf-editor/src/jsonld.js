import { syntaxTree } from '@codemirror/language'
import { Decoration, EditorView, ViewPlugin } from '@codemirror/view'

// https://www.w3.org/TR/json-ld11/#keywords
const keywords = new Set([
  '@base',
  '@container',
  '@context',
  '@direction',
  '@graph',
  '@id',
  '@import',
  '@included',
  '@index',
  '@json',
  '@language',
  '@list',
  '@nest',
  '@none',
  '@prefix',
  '@propagate',
  '@protected',
  '@reverse',
  '@set',
  '@type',
  '@value',
  '@version',
  '@vocab',
])

const keywordMark = Decoration.mark({ class: 'cm-jsonld-keyword' })

function isKeyword(text) {
  if (text[1] !== '@' && text[1] !== '\\') return false

  try {
    return keywords.has(JSON.parse(text))
  } catch {
    return false
  }
}

function keywordDecorations(view) {
  const { state, visibleRanges } = view
  const tree = syntaxTree(state)
  const marks = []

  for (const { from, to } of visibleRanges) {
    tree.iterate({
      from,
      to,
      enter(node) {
        if (node.name !== 'PropertyName' && node.name !== 'String') return

        if (isKeyword(state.sliceDoc(node.from, node.to))) {
          marks.push(keywordMark.range(node.from, node.to))
        }
      },
    })
  }

  return Decoration.set(marks, true)
}

export const jsonldHighlighting = [
  EditorView.baseTheme({
    '.cm-jsonld-keyword': { fontWeight: 'bold' },
  }),
  ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.decorations = keywordDecorations(view)
      }

      update(update) {
        if (
          update.docChanged ||
          update.viewportChanged ||
          syntaxTree(update.startState) !== syntaxTree(update.state)
        ) {
          this.decorations = keywordDecorations(update.view)
        }
      }
    },
    { decorations: plugin => plugin.decorations }
  ),
]
