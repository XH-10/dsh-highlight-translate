import test from 'node:test'
import assert from 'node:assert/strict'

let definition
globalThis.window = { __ModuleLoader__: { load(value) { definition = value } } }
await import('../client.js')
const reactStub = { createElement() {}, useSyncExternalStore() {}, useRef() {}, useEffect() {}, useId() {} }
const plugin = definition.factory(name => {
  if (name === 'react') return reactStub
  throw new Error(`unexpected require: ${name}`)
})
const { splitSections, contextWindow, panelPlacement, triggerPlacement } = plugin.__test

test('the model answer is split at the first blank line', () => {
  assert.deepEqual(splitSections('译文\n\n语境义'), { translation: '译文', explanation: '语境义' })
  assert.deepEqual(splitSections('译文\n  \n语境义'), { translation: '译文', explanation: '语境义' })
  assert.deepEqual(splitSections('第一段\n第二段'), { translation: '第一段\n第二段', explanation: '' })
  assert.deepEqual(splitSections('  仅译文  '), { translation: '仅译文', explanation: '' })
  assert.deepEqual(splitSections(''), { translation: '', explanation: '' })
})

test('the context window is capped and keeps the selection', () => {
  const short = 'The river bank was quiet.'
  assert.equal(contextWindow(short, 'bank', 600), short)
  const long = `${'甲'.repeat(400)}bank${'乙'.repeat(400)}`
  const windowed = contextWindow(long, 'bank', 600)
  assert.ok(windowed.length <= 600)
  assert.match(windowed, /bank/)
})

test('panel placement prefers below and clamps to the viewport', () => {
  const below = panelPlacement({ left: 100, top: 100, right: 128, bottom: 128 }, 1200, 800)
  assert.equal(below.above, false)
  assert.equal(below.left, 92)
  assert.equal(below.top, 136)
  assert.ok(below.maxHeight <= 440)
  const nearRight = panelPlacement({ left: 1150, top: 100, right: 1178, bottom: 128 }, 1200, 800)
  assert.equal(nearRight.left, 1200 - nearRight.width - 12)
  const above = panelPlacement({ left: 100, top: 760, right: 128, bottom: 788 }, 1200, 800)
  assert.equal(above.above, true)
  assert.equal(above.bottom, 800 - 760 + 8)
  assert.ok(above.maxHeight <= 440)
})

test('trigger placement follows the last selection rect and flips above near the bottom', () => {
  const placed = triggerPlacement([{ left: 100, right: 150, top: 100, bottom: 120 }], 1200, 800)
  assert.deepEqual(placed, { left: 154, top: 126 })
  const flipped = triggerPlacement([{ left: 100, right: 150, top: 750, bottom: 770 }], 1200, 800)
  assert.deepEqual(flipped, { left: 154, top: 716 })
  const clamped = triggerPlacement([{ left: 100, right: 1195, top: 100, bottom: 120 }], 1200, 800)
  assert.equal(clamped.left, 1166)
  assert.equal(triggerPlacement([], 1200, 800), null)
})
