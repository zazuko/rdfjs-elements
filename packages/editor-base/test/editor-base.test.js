import { defineCE, expect, fixture, oneEvent } from '@open-wc/testing'
import Editor from '../index.js'

const tag = defineCE(
  class extends Editor {
    parseValue = () => this.value

    async _parse() {
      return this.parseValue()
    }

    _publishParseResult(result, dispatch) {
      this.result = result
      dispatch(new CustomEvent('parsed', { detail: result }))
    }
  }
)

describe('Editor', () => {
  it('retries a pending parse after reconnecting without another edit', async () => {
    const el = await fixture(`<${tag}></${tag}>`)
    await el.ready
    const initial = oneEvent(el, 'parsed')
    el.value = 'initial text'
    await initial
    const parent = el.parentElement

    const firstStarted = Promise.withResolvers()
    const firstResult = Promise.withResolvers()
    const retryStarted = Promise.withResolvers()
    const retryResult = Promise.withResolvers()
    el.parseValue = () => {
      el.parseValue = () => {
        retryStarted.resolve()
        return retryResult.promise
      }
      firstStarted.resolve()
      return firstResult.promise
    }

    const emitted = []
    el.addEventListener('parsed', ({ detail }) => emitted.push(detail))
    el.value = 'updated text'
    await firstStarted.promise
    el.remove()
    parent.append(el)
    await el.ready

    firstResult.resolve('obsolete result')
    await retryStarted.promise
    expect(el.result).to.equal('initial text')
    expect(emitted).to.be.empty

    const parsed = oneEvent(el, 'parsed')
    retryResult.resolve('current result')
    await parsed
    expect(el.result).to.equal('current result')
    expect(emitted).to.deep.equal(['current result'])
  })
})
