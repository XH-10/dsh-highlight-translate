/** Host half of Highlight Translate: one authenticated fetch route for selection translation. */

import { translateMachine } from './lib/machine.js'
import { parseModelSelection } from './lib/model.js'
import { createCache, createHandler } from './lib/route.js'

export const name = 'highlight-translate'
export const inject = ['connection']
export const ROUTE_PATH = '/api/highlight-translate.translate'

function readService(ctx, key) {
  try {
    return ctx.get(key)
  } catch {
    return undefined
  }
}

function codedError(code, message) {
  return Object.assign(new Error(message), { code })
}

/**
 * Build the model starter. An explicit provider/model from the request is
 * used when present; otherwise this follows DSH's default selection. Either
 * way it asks for the lowest reasoning effort the model offers, so a short
 * lookup stays quick and cheap.
 * @param {object} ctx - host plugin context.
 * @returns {(input: object) => Promise<{key: string, stream: () => AsyncIterable<string>}>} starter.
 */
export function createStartModel(ctx) {
  return async function startModel({ system, user, maxTokens, sessionId, model, signal }) {
    const llm = readService(ctx, 'llm')
    if (llm === undefined || llm === null || typeof llm.prepareCall !== 'function') {
      throw codedError('model_unavailable', 'Model service unavailable')
    }
    let selection
    if (model !== undefined && model !== null) {
      selection = parseModelSelection(model)
      if (selection === null) throw codedError('model_unavailable', 'Invalid model selection')
    } else {
      const defaults = readService(ctx, 'agentDefaultModel')
      if (defaults === undefined || defaults === null || typeof defaults.currentSelection !== 'function') {
        throw codedError('model_unavailable', 'Model service unavailable')
      }
      try {
        selection = defaults.currentSelection()
      } catch {
        selection = undefined
      }
      if (selection === undefined || selection === null
        || typeof selection.provider !== 'string' || selection.provider === ''
        || typeof selection.model !== 'string' || selection.model === '') {
        throw codedError('model_unavailable', 'No default model selected')
      }
    }
    let prepared
    try {
      prepared = await llm.prepareCall(
        { provider: selection.provider, model: selection.model },
        signal,
        (controls, model) => {
          const effort = model?.reasoning?.efforts?.[0]?.id
          return {
            ...controls,
            maxTokens,
            ...(effort === undefined ? {} : { reasoningEffort: effort }),
          }
        },
      )
    } catch (error) {
      if (signal?.aborted || error?.code === 'aborted' || error?.name === 'AbortError') {
        throw codedError('aborted', 'Model preparation aborted')
      }
      if (error?.code === 'NO_ADAPTER' || error?.code === 'INVALID_MODEL_INFO' || error?.code === 'UNKNOWN_MODEL') {
        throw codedError('model_unavailable', 'Model unavailable')
      }
      throw codedError('model_failed', 'Model preparation failed')
    }
    return {
      key: `${selection.provider}/${selection.model}`,
      stream: () => (async function* () {
        const options = {
          ...prepared.config,
          system,
          messages: [{ role: 'user', content: [{ type: 'text', text: user }] }],
          signal,
          ...(typeof sessionId === 'string' && sessionId !== '' ? { sessionId } : {}),
        }
        let finished = false
        for await (const chunk of prepared.stream(options)) {
          if (chunk?.type === 'text-delta' && typeof chunk.text === 'string') {
            yield chunk.text
          } else if (chunk?.type === 'finish') {
            finished = true
            if (chunk.reason?.kind === 'error') throw codedError('model_failed', 'Model request failed')
            if (chunk.reason?.kind === 'aborted') throw codedError('aborted', 'Model request aborted')
          }
        }
        if (!finished && signal?.aborted) throw codedError('aborted', 'Model request aborted')
      })(),
    }
  }
}

export function apply(ctx) {
  const handler = createHandler({
    machine: translateMachine,
    startModel: createStartModel(ctx),
    cache: createCache(),
  })
  ctx.effect(() => ctx.connection.fetch.register({
    path: ROUTE_PATH,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: handler,
  }), 'highlight-translate: translate route')
}
