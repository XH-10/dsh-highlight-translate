import test from 'node:test'
import assert from 'node:assert/strict'
import { createCache, createHandler } from '../lib/route.js'

const ENDPOINT = 'http://127.0.0.1/api/highlight-translate.translate'
function request(body) {
  return new Request(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}
async function eventsOf(response) {
  assert.match(response.headers.get('content-type') ?? '', /ndjson/)
  const raw = await response.text()
  return raw.trim().split('\n').filter(Boolean).map(line => JSON.parse(line))
}
function joined(events) {
  return events.filter(event => event.type === 'delta').map(event => event.text).join('')
}
function stubModel(calls, output = '译文\n\n语境义', key = 'test/model') {
  return async args => {
    calls.push(args)
    const middle = Math.max(1, Math.floor(output.length / 2))
    return {
      key,
      stream: () => (async function* () {
        yield output.slice(0, middle)
        yield output.slice(middle)
      })(),
    }
  }
}

test('context mode streams the model answer and includes the context', async () => {
  const calls = []
  const handler = createHandler({
    machine: async () => { throw new Error('must not call machine') },
    startModel: stubModel(calls),
  })
  const response = await handler(request({
    mode: 'context', text: 'bank', context: 'We sat on the river bank and watched the water.', sessionId: 'session-1',
  }))
  assert.equal(response.status, 200)
  const events = await eventsOf(response)
  assert.equal(joined(events), '译文\n\n语境义')
  assert.equal(events.at(-1).type, 'done')
  assert.equal(calls.length, 1)
  assert.equal(calls[0].explain, true)
  assert.equal(calls[0].target, 'zh')
  assert.match(calls[0].user, /river bank/)
  assert.match(calls[0].system, /two paragraphs/i)
  assert.equal(calls[0].sessionId, 'session-1')
})

test('an explicit model is forwarded and switching models bypasses the cache', async () => {
  const calls = []
  const handler = createHandler({ machine: async () => '', startModel: stubModel(calls) })
  const base = { mode: 'context', text: 'bank', context: 'The river bank.' }
  const first = { ...base, model: { provider: 'provider-a', model: 'model-one' } }
  const second = { ...base, model: { provider: 'provider-b', model: 'model-two' } }
  await (await handler(request(first))).text()
  await (await handler(request(second))).text()
  await (await handler(request(first))).text()
  assert.equal(calls.length, 2)
  assert.deepEqual(calls[0].model, { provider: 'provider-a', model: 'model-one' })
  assert.deepEqual(calls[1].model, { provider: 'provider-b', model: 'model-two' })
})

test('a malformed model selection is rejected before calling an engine', async () => {
  const calls = []
  const handler = createHandler({ machine: async () => '', startModel: stubModel(calls) })
  for (const model of [null, 'provider/model', {}, { provider: '', model: 'm' }, { provider: 'p', model: 42 }]) {
    const response = await handler(request({ mode: 'context', text: 'bank', model }))
    assert.equal(response.status, 400)
    assert.deepEqual(await response.json(), { error: 'bad_request' })
  }
  assert.equal(calls.length, 0)
})

test('machine mode translates the selection and never touches the model or context', async () => {
  const machineCalls = []
  const modelCalls = []
  const handler = createHandler({
    machine: async args => { machineCalls.push(args); return '银行' },
    startModel: stubModel(modelCalls),
  })
  const response = await handler(request({
    mode: 'translate', text: 'bank', context: 'must not be sent',
  }))
  const events = await eventsOf(response)
  assert.equal(joined(events), '银行')
  assert.equal(events.at(-1).type, 'done')
  assert.equal(modelCalls.length, 0)
  assert.deepEqual({ text: machineCalls[0].text, target: machineCalls[0].target }, { text: 'bank', target: 'zh' })
})

test('a requested target language reaches the machine engine', async () => {
  const machineCalls = []
  const handler = createHandler({
    machine: async args => { machineCalls.push(args); return 'こんにちは' },
    startModel: stubModel([]),
  })
  const response = await handler(request({ mode: 'translate', text: 'hello', target: 'ja' }))
  const events = await eventsOf(response)
  assert.equal(joined(events), 'こんにちは')
  assert.equal(machineCalls[0].target, 'ja')
})

test('a requested target language reaches the model prompt', async () => {
  const calls = []
  const handler = createHandler({ machine: async () => '', startModel: stubModel(calls) })
  await (await handler(request({ mode: 'context', text: '你好', target: 'ja' }))).text()
  assert.equal(calls[0].target, 'ja')
  assert.equal(calls[0].explain, false)
  assert.match(calls[0].system, /Japanese/)
  await (await handler(request({ mode: 'context', text: 'hello', target: 'auto' }))).text()
  assert.equal(calls[1].target, 'zh')
  assert.equal(calls[1].explain, true)
})

test('an invalid target language is rejected before calling an engine', async () => {
  const calls = []
  const handler = createHandler({ machine: async () => 'x', startModel: stubModel(calls) })
  for (const target of ['', 'xx', 'zh-CN', null, 42]) {
    const response = await handler(request({ mode: 'translate', text: 'hello', target }))
    assert.equal(response.status, 400)
    assert.deepEqual(await response.json(), { error: 'bad_request' })
  }
  assert.equal(calls.length, 0)
})

test('a sentence in context mode sends no context and asks for translation only', async () => {
  const calls = []
  const handler = createHandler({ machine: async () => '', startModel: stubModel(calls) })
  const text = 'This is a full sentence about the river.'
  const response = await handler(request({ mode: 'context', text, context: 'must not be sent' }))
  await eventsOf(response)
  assert.equal(calls[0].explain, false)
  assert.equal(calls[0].user, text)
  assert.doesNotMatch(calls[0].user, /must not be sent/)
})

test('context is clipped to 600 characters', async () => {
  const calls = []
  const handler = createHandler({ machine: async () => '', startModel: stubModel(calls) })
  const context = 'x'.repeat(2000)
  const response = await handler(request({ mode: 'context', text: 'bank', context }))
  await eventsOf(response)
  assert.ok(calls[0].context.length <= 600)
})

test('repeated model requests reuse the in-memory result', async () => {
  const calls = []
  const handler = createHandler({ machine: async () => '', startModel: stubModel(calls) })
  const body = { mode: 'context', text: 'bank', context: 'The river bank.' }
  const first = await handler(request(body))
  await first.text()
  const second = await handler(request(body))
  const events = await eventsOf(second)
  assert.equal(calls.length, 1)
  assert.equal(joined(events), '译文\n\n语境义')
})

test('different context does not reuse the cached answer', async () => {
  const calls = []
  const handler = createHandler({ machine: async () => '', startModel: stubModel(calls) })
  for (const context of ['The river bank.', 'A savings bank.']) {
    const response = await handler(request({ mode: 'context', text: 'bank', context }))
    await response.text()
  }
  assert.equal(calls.length, 2)
})

test('model preparation failure is reported as model_unavailable', async () => {
  const handler = createHandler({
    machine: async () => '',
    startModel: async () => { throw Object.assign(new Error('no model'), { code: 'model_unavailable' }) },
  })
  const response = await handler(request({ mode: 'context', text: 'bank', context: '' }))
  assert.equal(response.status, 503)
  assert.deepEqual(await response.json(), { error: 'model_unavailable' })
})

test('model failure is reported as model_failed', async () => {
  const handler = createHandler({
    machine: async () => '',
    startModel: async () => { throw new Error('boom') },
  })
  const response = await handler(request({ mode: 'context', text: 'bank', context: '' }))
  assert.equal(response.status, 502)
  assert.deepEqual(await response.json(), { error: 'model_failed' })
})

test('machine failure is reported as machine_failed', async () => {
  const handler = createHandler({
    machine: async () => { throw Object.assign(new Error('boom'), { code: 'machine_failed' }) },
    startModel: stubModel([]),
  })
  const response = await handler(request({ mode: 'translate', text: 'bank' }))
  assert.equal(response.status, 502)
  assert.deepEqual(await response.json(), { error: 'machine_failed' })
})

test('invalid requests are rejected', async () => {
  const handler = createHandler({ machine: async () => 'x', startModel: stubModel([]) })
  const empty = await handler(request({ mode: 'context', text: '   ' }))
  assert.equal(empty.status, 400)
  assert.deepEqual(await empty.json(), { error: 'empty_text' })
  const mode = await handler(request({ mode: 'other', text: 'bank' }))
  assert.equal(mode.status, 400)
  const tooLong = await handler(request({ mode: 'translate', text: 'a'.repeat(2001) }))
  assert.equal(tooLong.status, 413)
  assert.deepEqual(await tooLong.json(), { error: 'too_long' })
  const malformed = await handler(new Request(ENDPOINT, { method: 'POST', body: '{' }))
  assert.equal(malformed.status, 400)
})

test('a failure in the middle of a stream becomes an error event', async () => {
  const handler = createHandler({
    machine: async () => '',
    startModel: async () => ({
      key: 'test/model',
      stream: () => (async function* () {
        yield '部分'
        throw new Error('stream broke')
      })(),
    }),
  })
  const response = await handler(request({ mode: 'context', text: 'bank', context: '' }))
  assert.equal(response.status, 200)
  const events = await eventsOf(response)
  assert.equal(events[0].type, 'delta')
  assert.equal(events.at(-1).type, 'error')
  assert.equal(events.at(-1).code, 'model_failed')
})

test('cache expires entries and evicts the least recently used', () => {
  let now = 0
  const cache = createCache({ max: 2, ttlMs: 100, now: () => now })
  cache.set('a', '1')
  cache.set('b', '2')
  assert.equal(cache.get('a'), '1')
  cache.set('c', '3')
  assert.equal(cache.get('b'), undefined)
  assert.equal(cache.get('a'), '1')
  now = 101
  assert.equal(cache.get('a'), undefined)
})
