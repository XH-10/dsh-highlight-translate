// Fixed target languages supported by both translation engines.

export const AUTO_TARGET = 'auto'

export const TARGET_LANGUAGES = Object.freeze({
  zh: Object.freeze({ prompt: 'Simplified Chinese', bing: 'zh-Hans', google: 'zh-CN' }),
  en: Object.freeze({ prompt: 'English', bing: 'en', google: 'en' }),
  ja: Object.freeze({ prompt: 'Japanese', bing: 'ja', google: 'ja' }),
  ko: Object.freeze({ prompt: 'Korean', bing: 'ko', google: 'ko' }),
  fr: Object.freeze({ prompt: 'French', bing: 'fr', google: 'fr' }),
  de: Object.freeze({ prompt: 'German', bing: 'de', google: 'de' }),
  es: Object.freeze({ prompt: 'Spanish', bing: 'es', google: 'es' }),
  it: Object.freeze({ prompt: 'Italian', bing: 'it', google: 'it' }),
  pt: Object.freeze({ prompt: 'Portuguese', bing: 'pt', google: 'pt' }),
  ru: Object.freeze({ prompt: 'Russian', bing: 'ru', google: 'ru' }),
  ar: Object.freeze({ prompt: 'Arabic', bing: 'ar', google: 'ar' }),
})

/**
 * Whether a request target is the automatic mode or a supported fixed target.
 * @param {unknown} value - candidate target setting.
 * @returns {boolean} validity.
 */
export function isTarget(value) {
  return value === AUTO_TARGET || fixedTarget(value) !== null
}

/**
 * Return a supported fixed language code, or null for automatic/unknown values.
 * @param {unknown} value - candidate target code.
 * @returns {string | null} fixed language code.
 */
export function fixedTarget(value) {
  return typeof value === 'string' && Object.hasOwn(TARGET_LANGUAGES, value) ? value : null
}
