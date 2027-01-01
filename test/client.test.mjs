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
const {
  splitSections, copyPlainText, contextWindow, panelPlacement, triggerPlacement,
  normalizeModel, modelKey, parseModelValue, findCatalogModel, createModelSource,
} = plugin.__test

function fakeObservable(initial) {
  let value = initial
  const listeners = new Set()
  return {
    getSnapshot: () => value,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    set(next) {
      value = next
      for (const listener of [...listeners]) listener()
    },
  }
}

test('the model answer is split at the first blank line', () => {
  assert.deepEqual(splitSections('译文\n\n语境义'), { translation: '译文', explanation: '语境义' })
  assert.deepEqual(splitSections('译文\n  \n语境义'), { translation: '译文', explanation: '语境义' })
  assert.deepEqual(splitSections('第一段\n第二段'), { translation: '第一段\n第二段', explanation: '' })
  assert.deepEqual(splitSections('  仅译文  '), { translation: '仅译文', explanation: '' })
  assert.deepEqual(splitSections(''), { translation: '', explanation: '' })
})

test('copyPlainText uses the Clipboard API and reports failures', async () => {
  let copied = ''
  const clipboard = { writeText: async text => { copied = text } }
  assert.equal(await copyPlainText('译文', clipboard, null), true)
  assert.equal(copied, '译文')
  assert.equal(await copyPlainText('译文', { writeText: async () => { throw new Error('blocked') } }, null), false)
  let appended = 0
  let removed = 0
  const field = { style: {}, setAttribute() {}, focus() {}, select() {}, remove() { removed += 1 } }
  const documentRef = {
    body: { appendChild() { appended += 1 } },
    activeElement: null,
    createElement(tag) { assert.equal(tag, 'textarea'); return field },
    execCommand(command) { assert.equal(command, 'copy'); return true },
  }
  assert.equal(await copyPlainText('译文', null, documentRef), true)
  assert.equal(appended, 1)
  assert.equal(removed, 1)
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

test('model selections normalize and round-trip through select values', () => {
  assert.deepEqual(normalizeModel({ provider: ' p ', model: ' m ' }), { provider: 'p', model: 'm' })
  assert.equal(normalizeModel(null), null)
  assert.equal(normalizeModel({ provider: '', model: 'm' }), null)
  assert.equal(normalizeModel({ provider: 'p', model: 42 }), null)
  const key = modelKey({ provider: 'p', model: 'm' })
  assert.deepEqual(parseModelValue(key), { provider: 'p', model: 'm' })
  assert.equal(parseModelValue('session'), null)
  assert.equal(parseModelValue('not-json'), null)
  const groups = [
    { id: 'p', name: 'Provider P', models: [{ id: 'm', name: 'Model M' }] },
    { id: 'other', name: 'Other', models: [{ id: 'm', name: 'Same id elsewhere' }] },
  ]
  assert.equal(findCatalogModel(groups, { provider: 'p', model: 'm' }).model.name, 'Model M')
  assert.equal(findCatalogModel(groups, { provider: 'missing', model: 'm' }), null)
})

test('model source follows the current session selection and catalog default', () => {
  const catalogState = fakeObservable({ value: null, status: 'idle', error: null })
  const current = fakeObservable({})
  const projection = fakeObservable({ next: null, lastUsed: null })
  const services = new Map([
    ['modelDirectories', {
      catalogState,
      readCatalog: async () => catalogState.getSnapshot(),
      refreshCatalog: async () => {},
    }],
    ['uiSession', { adapter: { current } }],
  ])
  const source = createModelSource()
  const dispose = source.start({ get: name => services.get(name) })
  const catalog = {
    default: { provider: 'p0', model: 'm0' },
    groups: [
      { id: 'p0', name: 'P0', models: [{ id: 'm0', name: 'M0' }] },
      { id: 'p1', name: 'P1', models: [{ id: 'm1', name: 'M1' }] },
    ],
  }
  catalogState.set({ value: catalog, status: 'ready', error: null })
  assert.equal(source.get().groups.length, 2)
  assert.deepEqual(source.get().sessionModel, { provider: 'p0', model: 'm0' })

  current.set({ key: 'session-1', keyedHooks: { projection: key => key === 'modelSelection' ? projection : undefined } })
  assert.equal(source.get().sessionId, 'session-1')
  assert.deepEqual(source.get().sessionModel, { provider: 'p0', model: 'm0' })
  projection.set({ next: { provider: 'p1', model: 'm1' } })
  assert.deepEqual(source.get().sessionModel, { provider: 'p1', model: 'm1' })
  assert.deepEqual(source.resolveModel(null), { provider: 'p1', model: 'm1' })
  assert.deepEqual(source.resolveModel({ provider: 'p2', model: 'm2' }), { provider: 'p2', model: 'm2' })

  current.set({})
  assert.equal(source.get().sessionId, null)
  assert.deepEqual(source.get().sessionModel, { provider: 'p0', model: 'm0' })
  dispose()
  assert.deepEqual(source.get().groups, [])
  assert.equal(source.get().sessionModel, null)
})
