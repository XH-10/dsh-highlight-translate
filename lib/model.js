// Shared validation for an optional provider/model selection sent to the translate route.

const MAX_PROVIDER_CHARS = 128
const MAX_MODEL_CHARS = 256

/**
 * Normalize an untrusted model selection.
 * @param {unknown} value - candidate selection object.
 * @returns {{provider: string, model: string} | null} valid selection, or null.
 */
export function parseModelSelection(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null
  const provider = typeof value.provider === 'string' ? value.provider.trim() : ''
  const model = typeof value.model === 'string' ? value.model.trim() : ''
  if (provider === '' || provider.length > MAX_PROVIDER_CHARS) return null
  if (model === '' || model.length > MAX_MODEL_CHARS) return null
  return { provider, model }
}
