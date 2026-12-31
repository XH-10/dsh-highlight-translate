// Host request handler for POST /api/highlight-translate.translate.
// Success responses are newline-delimited JSON events: delta, done, or error.

import {
  buildModelRequest, MAX_CONTEXT_CHARS, MAX_TEXT_CHARS, needsExplanation, targetLanguage,
} from './prompt.js'
import { AUTO_TARGET, isTarget } from './languages.js'
import { parseModelSelection } from './model.js'


const CACHE_TTL_MS = 10 * 60 * 1000
const CACHE_MAX_ENTRIES = 100
const NDJSON_HEADERS = {
  'content-type': 'application/x-ndjson; charset=utf-8',
  'cache-control': 'no-store',
}

/**
 * Small in-memory LRU cache with a time limit. It never touches disk.
 * @param {{max?: number, ttlMs?: number, now?: () => number}} [options] - cache limits.
 * @returns {{get: (key: string) => string | undefined, set: (key: string, value: string) => void}} cache.
 */
export function createCache({ max = CACHE_MAX_ENTRIES, ttlMs = CACHE_TTL_MS, now = () => Date.now() } = {}) {
  const entries = new Map()
  return {
    get(key) {
      const hit = entries.get(key)
      if (hit === undefined) return undefined
      if (now() - hit.at > ttlMs) {
        entries.delete(key)
        return undefined
      }
      entries.delete(key)
      entries.set(key, hit)
      return hit.value
    },
    set(key, value) {
      entries.delete(key)
      entries.set(key, { at: now(), value })
      while (entries.size > max) {
        const oldest = entries.keys().next()
        if (oldest.done === true) break
        entries.delete(oldest.value)
      }
    },
  }
}

function jsonError(status, error) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

function cachedResponse(text) {
  const body = `${JSON.stringify({ type: 'delta', text })}\n${JSON.stringify({ type: 'done' })}\n`
  return new Response(body, { headers: NDJSON_HEADERS })
}

/**
 * Stream model chunks as NDJSON and cache the full answer only after success.
 * @param {() => AsyncIterable<string>} stream - text chunk source.
 * @param {AbortSignal} signal - caller signal.
 * @param {(text: string) => void} onComplete - cache writer.
 * @returns {Response} streaming response.
 */
function streamModel(stream, signal, onComplete) {
  const encoder = new TextEncoder()
  let closed = false
  let full = ''
  const body = new ReadableStream({
    async start(controller) {
      const send = (event) => {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
        } catch {
          closed = true
        }
      }
      try {
        for await (const piece of stream()) {
          if (closed || signal.aborted) break
          if (typeof piece !== 'string' || piece === '') continue
          full += piece
          send({ type: 'delta', text: piece })
        }
        if (signal.aborted) return
        if (full.trim() === '') {
          send({ type: 'error', code: 'model_failed' })
          return
        }
        onComplete(full)
        send({ type: 'done' })
      } catch (error) {
        if (!signal.aborted) {
          const code = error?.code === 'model_unavailable' ? 'model_unavailable' : 'model_failed'
          send({ type: 'error', code })
        }
      } finally {
        closed = true
        try {
          controller.close()
        } catch {
          // The client already cancelled the stream.
        }
      }
    },
    cancel() {
      closed = true
    },
  })
  return new Response(body, { headers: NDJSON_HEADERS })
}

/**
 * Create the route handler with injectable engines for offline tests.
 * @param {{
 *   machine: (input: {text: string, target: 'zh' | 'en', signal: AbortSignal}) => Promise<string>,
 *   startModel: (input: object) => Promise<{key: string, stream: () => AsyncIterable<string>}>,
 *   cache?: ReturnType<typeof createCache>,
 *   maxTextChars?: number,
 * }} deps - engines and limits.
 * @returns {(request: Request) => Promise<Response>} handler.
 */
export function createHandler({ machine, startModel, cache = createCache(), maxTextChars = MAX_TEXT_CHARS }) {
  return async function handle(request) {
    if (request.method !== 'POST') return jsonError(405, 'method_not_allowed')
    let body
    try {
      body = await request.json()
    } catch {
      return jsonError(400, 'bad_request')
    }
    if (body === null || typeof body !== 'object' || Array.isArray(body)) return jsonError(400, 'bad_request')
    const mode = body.mode
    if (mode !== 'context' && mode !== 'translate') return jsonError(400, 'bad_request')
    const text = typeof body.text === 'string' ? body.text.trim() : ''
    if (text === '') return jsonError(400, 'empty_text')
    if (text.length > maxTextChars) return jsonError(413, 'too_long')
    const rawContext = typeof body.context === 'string' ? body.context.trim() : ''
    const sessionId = typeof body.sessionId === 'string' && body.sessionId.trim() !== ''
      ? body.sessionId.trim().slice(0, 256)
      : undefined
    let selectedModel
    if (body.model !== undefined) {
      selectedModel = parseModelSelection(body.model)
      if (selectedModel === null) return jsonError(400, 'bad_request')
    }
    let requestedTarget = AUTO_TARGET
    if (body.target !== undefined) {
      if (!isTarget(body.target)) return jsonError(400, 'bad_request')
      requestedTarget = body.target
    }
    const target = targetLanguage(text, requestedTarget)

    if (mode === 'translate') {
      const key = `m\u0000${target}\u0000${text}`
      const cached = cache.get(key)
      if (cached !== undefined) return cachedResponse(cached)
      let translated
      try {
        translated = await machine({ text, target, signal: request.signal })
      } catch (error) {
        if (request.signal.aborted || error?.code === 'aborted') return jsonError(499, 'aborted')
        return jsonError(502, 'machine_failed')
      }
      if (typeof translated !== 'string' || translated.trim() === '') return jsonError(502, 'machine_failed')
      cache.set(key, translated)
      return cachedResponse(translated)
    }

    const explain = needsExplanation(text, target)
    const context = explain ? rawContext.slice(0, MAX_CONTEXT_CHARS) : ''
    const modelKey = selectedModel === undefined ? 'default' : `${selectedModel.provider}/${selectedModel.model}`
    const key = `l\u0000${target}\u0000${explain ? '1' : '0'}\u0000${modelKey}\u0000${text}\u0000${context}`
    const cached = cache.get(key)
    if (cached !== undefined) return cachedResponse(cached)
    const prompt = buildModelRequest({ text, context, target, explain })
    let prepared
    try {
      prepared = await startModel({
        ...prompt, text, context, target, sessionId,
        ...(selectedModel === undefined ? {} : { model: selectedModel }),
        signal: request.signal,
      })
    } catch (error) {
      if (request.signal.aborted || error?.code === 'aborted') return jsonError(499, 'aborted')
      if (error?.code === 'model_unavailable') return jsonError(503, 'model_unavailable')
      return jsonError(502, 'model_failed')
    }
    return streamModel(prepared.stream, request.signal, (full) => { cache.set(key, full) })
  }
}
