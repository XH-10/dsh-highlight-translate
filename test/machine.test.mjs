import test from 'node:test'
import assert from 'node:assert/strict'
import { MachineError, translateMachine } from '../lib/machine.js'

test('Bing returns the first translation and uses the zh-Hans target', async () => {
  let seen
  const fetchImpl = async (url, init) => {
    seen = { url: String(url), init }
    return Response.json([{ translations: [{ text: '你好' }] }])
  }
  const out = await translateMachine({ text: 'hello', target: 'zh', fetchImpl })
  assert.equal(out, '你好')
  assert.match(seen.url, /edge\.microsoft\.com/)
  assert.match(seen.url, /to=zh-Hans/)
  assert.equal(seen.init.method, 'POST')
  assert.deepEqual(JSON.parse(seen.init.body), ['hello'])
  assert.equal(seen.init.credentials, 'omit')
  assert.equal(seen.init.redirect, 'error')
})

test('falls back to Google when Bing fails', async () => {
  const calls = []
  const fetchImpl = async (url) => {
    calls.push(String(url))
    if (String(url).includes('microsoft')) return new Response('nope', { status: 503 })
    return Response.json([[['你好', 'hello']], null, 'en'])
  }
  const out = await translateMachine({ text: 'hello', target: 'zh', fetchImpl })
  assert.equal(out, '你好')
  assert.equal(calls.length, 2)
  assert.match(calls[1], /translate\.googleapis\.com/)
})

test('an explicit target language uses matching Bing and Google tags', async () => {
  const calls = []
  const fetchImpl = async (url, init) => {
    calls.push({ url: String(url), body: typeof init?.body === 'string' ? init.body : '' })
    if (String(url).includes('microsoft')) return new Response('nope', { status: 503 })
    return Response.json([[['こんにちは', 'hello']], null, 'en'])
  }
  const out = await translateMachine({ text: 'hello', target: 'ja', fetchImpl })
  assert.equal(out, 'こんにちは')
  assert.match(calls[0].url, /[?&]to=ja(?:&|$)/)
  assert.match(calls[1].body, /(?:^|&)tl=ja(?:&|$)/)
})

test('both providers failing surfaces machine_failed', async () => {
  const fetchImpl = async () => new Response('nope', { status: 503 })
  await assert.rejects(
    () => translateMachine({ text: 'hello', target: 'zh', fetchImpl }),
    error => error instanceof MachineError && error.code === 'machine_failed',
  )
})

test('an aborted signal is not retried against the second provider', async () => {
  const controller = new AbortController()
  controller.abort()
  let calls = 0
  const fetchImpl = async () => { calls += 1; return Response.json([{ translations: [{ text: 'x' }] }]) }
  await assert.rejects(
    () => translateMachine({ text: 'hello', target: 'zh', signal: controller.signal, fetchImpl }),
    error => error instanceof MachineError && error.code === 'aborted',
  )
  assert.equal(calls, 0)
})
