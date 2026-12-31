// Keyless machine translation: Bing first, Google as the fallback. The host
// performs the requests, so the browser has no cross-origin or auth concerns.

import { TARGET_LANGUAGES } from './languages.js'

export const BING_ENDPOINT = 'https://edge.microsoft.com/translate/translatetext'
export const GOOGLE_ENDPOINT = 'https://translate.googleapis.com/translate_a/single'

export class MachineError extends Error {
  constructor(code, options) {
    super(code, options)
    this.name = 'MachineError'
    this.code = code
  }
}

function languageTag(target) {
  return TARGET_LANGUAGES[target]?.bing ?? TARGET_LANGUAGES.zh.bing
}

function googleTag(target) {
  return TARGET_LANGUAGES[target]?.google ?? TARGET_LANGUAGES.zh.google
}

async function translateBing(fetchImpl, text, target, signal) {
  const url = new URL(BING_ENDPOINT)
  url.searchParams.set('to', languageTag(target))
  url.searchParams.set('isEnterpriseClient', 'false')
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify([text]),
    redirect: 'error',
    credentials: 'omit',
    signal,
  })
  if (!response.ok) throw new MachineError('machine_failed')
  const payload = await response.json()
  const translated = payload?.[0]?.translations?.[0]?.text
  if (typeof translated !== 'string' || translated.trim() === '') throw new MachineError('machine_failed')
  return translated
}

async function translateGoogle(fetchImpl, text, target, signal) {
  const form = new URLSearchParams({
    client: 'gtx',
    sl: 'auto',
    tl: googleTag(target),
    dt: 't',
    q: text,
  })
  const response = await fetchImpl(GOOGLE_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
    redirect: 'error',
    credentials: 'omit',
    signal,
  })
  if (!response.ok) throw new MachineError('machine_failed')
  const payload = await response.json()
  if (!Array.isArray(payload) || !Array.isArray(payload[0])) throw new MachineError('machine_failed')
  const translated = payload[0]
    .map(segment => (Array.isArray(segment) && typeof segment[0] === 'string' ? segment[0] : ''))
    .join('')
  if (translated.trim() === '') throw new MachineError('machine_failed')
  return translated
}

/**
 * Translate one selection with anonymous Bing, then Google if Bing fails.
 * @param {{text: string, target: string, signal?: AbortSignal, fetchImpl?: typeof fetch, timeoutMs?: number}} input - request.
 * @returns {Promise<string>} translated text.
 */
export async function translateMachine({ text, target, signal, fetchImpl = fetch, timeoutMs = 8000 }) {
  if (signal?.aborted) throw new MachineError('aborted')
  const providers = [translateBing, translateGoogle]
  for (const provider of providers) {
    if (signal?.aborted) throw new MachineError('aborted')
    const budget = AbortSignal.timeout(timeoutMs)
    const scoped = signal === undefined ? budget : AbortSignal.any([signal, budget])
    try {
      const translated = await provider(fetchImpl, text, target, scoped)
      if (signal?.aborted) throw new MachineError('aborted')
      return translated
    } catch (error) {
      if (signal?.aborted) throw new MachineError('aborted')
      // A provider failure (including its timeout) falls through to the next one.
    }
  }
  throw new MachineError('machine_failed')
}
