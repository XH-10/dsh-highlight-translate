import test from 'node:test'
import assert from 'node:assert/strict'
import { createStartModel } from '../index.js'

function fakeContext({ selection = { provider: 'p', model: 'm' }, llm, includeDefault = true } = {}) {
  const services = new Map([['llm', llm]])
  if (includeDefault) services.set('agentDefaultModel', { currentSelection: () => selection })
  return { get: name => services.get(name) }
}

test('startModel uses the default selection, lowest effort and a bounded output', async () => {
  let preparedConfig
  let configureArgs
  let streamOptions
  const llm = {
    async prepareCall(config, signal, configure) {
      preparedConfig = config
      const controls = configure({}, { reasoning: { efforts: [{ id: 'off' }, { id: 'high' }] } })
      configureArgs = controls
      return {
        config: { ...config, ...controls },
        stream(options) {
          streamOptions = options
          return (async function* () {
            yield { type: 'reasoning-delta', text: 'ignored' }
            yield { type: 'text-delta', text: '译文' }
            yield { type: 'finish', reason: { kind: 'stop' } }
          })()
        },
      }
    },
  }
  const startModel = createStartModel(fakeContext({ llm }))
  const prepared = await startModel({
    system: 'SYSTEM', user: 'USER', text: 'bank', context: '', target: 'zh', explain: true, maxTokens: 320, sessionId: 'session-1', signal: new AbortController().signal,
  })
  assert.deepEqual(preparedConfig, { provider: 'p', model: 'm' })
  assert.equal(configureArgs.reasoningEffort, 'off')
  assert.equal(configureArgs.maxTokens, 320)
  assert.equal(prepared.key, 'p/m')
  const pieces = []
  for await (const piece of prepared.stream()) pieces.push(piece)
  assert.deepEqual(pieces, ['译文'])
  assert.equal(streamOptions.system, 'SYSTEM')
  assert.equal(streamOptions.messages[0].role, 'user')
  assert.equal(streamOptions.messages[0].content[0].type, 'text')
  assert.equal(streamOptions.messages[0].content[0].text, 'USER')
  assert.equal(streamOptions.provider, 'p')
  assert.equal(streamOptions.model, 'm')
  assert.equal(streamOptions.sessionId, 'session-1')
})

test('startModel uses an explicit model selection without the default service', async () => {
  let preparedConfig
  let configureArgs
  let streamOptions
  const llm = {
    async prepareCall(config, signal, configure) {
      preparedConfig = config
      const controls = configure({}, { reasoning: { efforts: [{ id: 'low' }, { id: 'high' }] } })
      configureArgs = controls
      return {
        config: { ...config, ...controls },
        stream(options) {
          streamOptions = options
          return (async function* () {
            yield { type: 'text-delta', text: '评价' }
            yield { type: 'finish', reason: { kind: 'stop' } }
          })()
        },
      }
    },
  }
  const startModel = createStartModel(fakeContext({ llm, includeDefault: false }))
  const prepared = await startModel({
    system: 'SYSTEM', user: 'USER', maxTokens: 320, sessionId: 'session-1',
    model: { provider: 'chosen', model: 'custom' }, signal: new AbortController().signal,
  })
  assert.deepEqual(preparedConfig, { provider: 'chosen', model: 'custom' })
  assert.equal(configureArgs.reasoningEffort, 'low')
  assert.equal(prepared.key, 'chosen/custom')
  const pieces = []
  for await (const piece of prepared.stream()) pieces.push(piece)
  assert.deepEqual(pieces, ['评价'])
  assert.equal(streamOptions.provider, 'chosen')
  assert.equal(streamOptions.model, 'custom')
})

test('startModel rejects a malformed explicit model selection', async () => {
  const startModel = createStartModel(fakeContext({ llm: {}, includeDefault: false }))
  await assert.rejects(
    () => startModel({ system: 'S', user: 'U', maxTokens: 10, model: { provider: '', model: 'x' }, signal: new AbortController().signal }),
    error => error.code === 'model_unavailable',
  )
})

test('startModel surfaces a missing model service as model_unavailable', async () => {
  const startModel = createStartModel(fakeContext({ llm: undefined }))
  await assert.rejects(
    () => startModel({ system: 'S', user: 'U', maxTokens: 10, signal: new AbortController().signal }),
    error => error.code === 'model_unavailable',
  )
})

test('a finish error turns into model_failed', async () => {
  const llm = {
    async prepareCall(config) {
      return {
        config,
        stream() {
          return (async function* () {
            yield { type: 'finish', reason: { kind: 'error' } }
          })()
        },
      }
    },
  }
  const startModel = createStartModel(fakeContext({ llm }))
  const prepared = await startModel({ system: 'S', user: 'U', maxTokens: 10, signal: new AbortController().signal })
  await assert.rejects(async () => { for await (const piece of prepared.stream()) void piece }, error => error.code === 'model_failed')
})
