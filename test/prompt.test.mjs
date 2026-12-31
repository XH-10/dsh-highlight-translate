import test from 'node:test'
import assert from 'node:assert/strict'
import { buildModelRequest, needsExplanation, targetLanguage } from '../lib/prompt.js'

test('English and code selections translate to Chinese', () => {
  assert.equal(targetLanguage('hello'), 'zh')
  assert.equal(targetLanguage('diagKey'), 'zh')
  assert.equal(targetLanguage('123'), 'zh')
  assert.equal(targetLanguage('Привет'), 'zh')
})

test('Chinese selections translate to English', () => {
  assert.equal(targetLanguage('你好'), 'en')
  assert.equal(targetLanguage('翻译 API'), 'en')
  assert.equal(targetLanguage('DeepSeek 翻译'), 'zh')
})

test('Japanese with kana is not treated as Chinese', () => {
  assert.equal(targetLanguage('こんにちは世界'), 'zh')
})

test('an explicit target language overrides automatic direction', () => {
  assert.equal(targetLanguage('hello', 'auto'), 'zh')
  assert.equal(targetLanguage('你好', 'auto'), 'en')
  assert.equal(targetLanguage('hello', 'ja'), 'ja')
  assert.equal(targetLanguage('你好', 'en'), 'en')
  assert.equal(targetLanguage('hello', 'not-a-language'), 'zh')
})

test('only English words and short phrases qualify for a contextual explanation', () => {
  assert.equal(needsExplanation('bank', 'zh'), true)
  assert.equal(needsExplanation('in the loop', 'zh'), true)
  assert.equal(needsExplanation('state-of-the-art', 'zh'), true)
  assert.equal(needsExplanation('This is a full sentence.', 'zh'), false)
  assert.equal(needsExplanation('one two three four', 'zh'), true)
  assert.equal(needsExplanation('one two three four five', 'zh'), false)
  assert.equal(needsExplanation('hello\nworld', 'zh'), false)
  assert.equal(needsExplanation('你好', 'zh'), false)
  assert.equal(needsExplanation('bank', 'en'), false)
  assert.equal(needsExplanation('e.g.', 'zh'), false)
  assert.equal(needsExplanation('a'.repeat(81), 'zh'), false)
})

test('context is included only when a contextual explanation is requested', () => {
  const explain = buildModelRequest({ text: 'bank', context: 'We sat on the river bank.', target: 'zh', explain: true })
  assert.match(explain.user, /We sat on the river bank\./)
  assert.match(explain.system, /Simplified Chinese/)
  assert.match(explain.system, /two paragraphs/i)
  assert.ok(explain.maxTokens <= 400)
  const plain = buildModelRequest({ text: 'This is a full sentence.', context: 'must not be sent', target: 'zh', explain: false })
  assert.equal(plain.user, 'This is a full sentence.')
  assert.doesNotMatch(plain.system, /two paragraphs/i)
  assert.doesNotMatch(plain.system, /must not be sent/)
})

test('target language appears in the literal translation instruction', () => {
  const en = buildModelRequest({ text: '你好', context: '', target: 'en', explain: false })
  assert.match(en.system, /English/)
  const ja = buildModelRequest({ text: 'hello', context: '', target: 'ja', explain: false })
  assert.match(ja.system, /Japanese/)
  assert.doesNotMatch(ja.system, /Simplified Chinese/)
})
