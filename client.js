// Browser half of Highlight Translate. No build step: a lazy module factory loaded by the
// DSH Web client. The host route owns translation; this file only renders the
// selection trigger, the result card, and the two-option settings page.
window.__ModuleLoader__.load({
  id: 'dsh-highlight-translate',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'highlightTranslate'
    const ROUTE = '/api/highlight-translate.translate'
    const PREFS_KEY = 'highlightTranslate.prefs'
    const MAX_TEXT = 2000
    const MAX_CONTEXT = 600
    const TRIGGER_SIZE = 28
    const TRIGGER_GAP = 6
    const TRIGGER_EDGE = 6
    const PANEL_WIDTH = 372
    const PANEL_EDGE = 12
    const PANEL_GAP = 8
    const PANEL_MAX_HEIGHT = 440
    const DISMISS_MS = 600

    const BLOCKED_SELECTOR = [
      'input', 'textarea', 'select',
      '[contenteditable=""]', '[contenteditable="true"]', '[contenteditable="plaintext-only"]',
      '[role="textbox"]', '[role="combobox"]', '[role="dialog"]', '[aria-modal="true"]',
      '[data-ht-ui]',
    ].join(', ')

    const en = {
      'settings.nav': 'Translate',
      'settings.title': 'Translate',
      'settings.mode': 'Translation',
      'settings.modeContext': 'In context',
      'settings.modeTranslate': 'Translation only',
      'settings.modeHelp': 'About translation modes',
      'settings.modeHelpText': 'In context: AI translation; for a short English word or phrase (when the target is Chinese), up to 600 characters from its surrounding paragraph are sent with the selection and a one-sentence Chinese explanation is added; no chat history is sent. A short explanation request typically uses a few hundred to around a thousand tokens, with output capped at 320 tokens.\nTranslation only: Bing / Google machine translation returns the translation without calling a model.',
      'settings.target': 'Target language',
      'settings.targetAuto': 'Auto (Chinese ↔ English)',
      'settings.targetZh': 'Chinese (Simplified)',
      'settings.targetEn': 'English',
      'settings.targetJa': 'Japanese',
      'settings.targetKo': 'Korean',
      'settings.targetFr': 'French',
      'settings.targetDe': 'German',
      'settings.targetEs': 'Spanish',
      'settings.targetIt': 'Italian',
      'settings.targetPt': 'Portuguese',
      'settings.targetRu': 'Russian',
      'settings.targetAr': 'Arabic',
      'settings.model': 'Explanation model',
      'settings.modelHelp': 'About the explanation model',
      'settings.modelHelpText': 'Used only in “In context”; in that mode, using selection translation consumes a small number of tokens from the selected model and may incur charges billed by the model provider. “Translation only” uses Bing / Google machine translation and does not call this model. Defaults to the current session model.',
      'settings.modelSession': 'Current session model',
      'settings.modelLoading': 'Loading models…',
      'settings.modelError': 'Model list unavailable',
      'settings.modelUnavailable': 'unavailable',
      'settings.auto': 'Translate on selection',
      'button.label': 'Translate selection',
      'button.glyph': 'A',
      'selection.action': 'Translate',
      'panel.label': 'Translation',
      'close': 'Close',
      'copy': 'Copy translation',
      'copied': 'Copied',
      'copyFailed': 'Copy failed',
      'retry': 'Retry',
      'loading': 'Translating',
      'error.failed': 'Translation failed',
      'error.model': 'Model unavailable',
      'error.tooLong': 'Selection is too long',
    }
    const zh = {
      'settings.nav': '划词翻译',
      'settings.title': '划词翻译',
      'settings.mode': '翻译方式',
      'settings.modeContext': '语境释义',
      'settings.modeTranslate': '仅译文',
      'settings.modeHelp': '翻译方式说明',
      'settings.modeHelpText': '语境释义：由 AI 翻译；英文短词/短语（目标为中文时）会把所在段落最多 600 字符随选区发给模型，并补一句中文解释，不发送会话历史。短词释义一次约几百至千余 token，输出最多 320 token。\n仅译文：使用 Bing / Google 机器翻译，只返回译文，不调用模型。',
      'settings.target': '目标语言',
      'settings.targetAuto': '自动（中英互译）',
      'settings.targetZh': '简体中文',
      'settings.targetEn': 'English',
      'settings.targetJa': '日本語',
      'settings.targetKo': '한국어',
      'settings.targetFr': 'Français',
      'settings.targetDe': 'Deutsch',
      'settings.targetEs': 'Español',
      'settings.targetIt': 'Italiano',
      'settings.targetPt': 'Português',
      'settings.targetRu': 'Русский',
      'settings.targetAr': 'العربية',
      'settings.model': '释义模型',
      'settings.modelHelp': '释义模型说明',
      'settings.modelHelpText': '仅对“语境释义”生效；该模式下使用划词翻译会少量消耗所选模型 token 并产生相应费用，由模型服务商收取。“仅译文”使用 Bing / Google 机器翻译，不调用这里选择的模型。默认跟随当前会话模型。',
      'settings.modelSession': '当前会话模型',
      'settings.modelLoading': '正在加载模型…',
      'settings.modelError': '暂时无法获取模型列表',
      'settings.modelUnavailable': '不可用',
      'settings.auto': '划词后自动翻译',
      'button.label': '翻译所选文字',
      'button.glyph': '译',
      'selection.action': '翻译',
      'panel.label': '翻译',
      'close': '关闭',
      'copy': '复制译文',
      'copied': '已复制',
      'copyFailed': '复制失败',
      'retry': '重试',
      'loading': '正在翻译',
      'error.failed': '翻译失败',
      'error.model': '模型不可用',
      'error.tooLong': '内容过长',
    }

    const CSS = `
      .ht-layer{position:fixed;inset:0;pointer-events:none;z-index:40;font-family:inherit;}
      .ht-selection-action{padding:5px 10px;border:0;border-radius:0;background:transparent;color:var(--dsw-alias-label-primary,#1f2328);font:inherit;font-size:13px;line-height:20px;white-space:nowrap;cursor:pointer;}
      .ht-selection-action:hover,.ht-selection-action:focus-visible{background:var(--dsw-alias-button-floating-hover,rgba(0,0,0,.06));outline:none;}
      .ht-trigger{position:fixed;pointer-events:auto;box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0.5px solid var(--dsw-alias-border-l3,rgba(0,0,0,.18));border-radius:50%;background:var(--dsw-alias-bg-overlay,#fff);color:var(--dsw-alias-label-primary,#1f2328);font:inherit;font-size:12px;font-weight:600;line-height:1;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.14);transition:background .12s ease,color .12s ease;}
      .ht-trigger:hover{background:var(--dsw-alias-bg-layer-2,#f3f4f6);color:var(--dsw-alias-brand-primary,#2f6fed);}
      .ht-trigger:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#2f6fed));outline-offset:2px;}
      .ht-panel{position:fixed;pointer-events:auto;box-sizing:border-box;padding:16px 18px;overflow-y:auto;overscroll-behavior:contain;border:0.5px solid var(--dsw-alias-border-l2,rgba(0,0,0,.12));border-radius:14px;background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#1f2328);box-shadow:var(--dsw-elevation-prominent,0 12px 32px rgba(0,0,0,.18));animation:ht-in .12s ease-out;}
      .ht-panel:focus{outline:none;}
      @keyframes ht-in{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
      .ht-panel-actions{position:absolute;top:8px;right:8px;z-index:1;display:flex;align-items:center;gap:4px;}
      .ht-close,.ht-copy{display:flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-tertiary,#8a8f9a);cursor:pointer;}
      .ht-close:hover,.ht-copy:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));color:var(--dsw-alias-label-primary,#1f2328);}
      .ht-copy[data-state=copied]{color:var(--dsw-alias-state-business-primary,#2f6fed);}
      .ht-body{padding-right:48px;}
      .ht-error-body{padding-right:18px;}
      .ht-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;}
      .ht-translation{margin:0;font-size:16px;line-height:1.65;font-weight:500;white-space:pre-wrap;overflow-wrap:anywhere;}
      .ht-explanation{margin-top:12px;padding-top:12px;border-top:0.5px solid var(--dsw-alias-border-l2,rgba(0,0,0,.1));}
      .ht-explanation p{margin:0;font-size:14.5px;line-height:1.7;color:var(--dsw-alias-label-secondary,#4b5563);white-space:pre-wrap;overflow-wrap:anywhere;}
      .ht-dots{display:flex;align-items:center;gap:5px;height:26px;}
      .ht-dots span{width:5px;height:5px;border-radius:50%;background:var(--dsw-alias-label-tertiary,#8a8f9a);animation:ht-blink 1.1s infinite ease-in-out;}
      .ht-dots span:nth-child(2){animation-delay:.15s}
      .ht-dots span:nth-child(3){animation-delay:.3s}
      @keyframes ht-blink{0%,80%,100%{opacity:.25}40%{opacity:1}}
      .ht-error-body{display:flex;flex-direction:column;align-items:flex-start;gap:8px;}
      .ht-error{margin:0;font-size:14.5px;line-height:1.6;}
      .ht-retry{padding:0;border:0;background:transparent;color:var(--dsw-alias-brand-primary,#2f6fed);font:inherit;font-size:14px;cursor:pointer;}
      .ht-retry:hover{text-decoration:underline;}
      .ht-settings{display:flex;flex-direction:column;gap:20px;padding:8px 0;color:var(--dsw-alias-label-primary,#1f2328);}
      .ht-settings-title{margin:0;font-size:18px;line-height:28px;font-weight:500;}
      .ht-card{position:relative;min-width:0;padding:0 16px;border:0.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2,rgba(0,0,0,.1)));border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-1,#fff));}
      .ht-row{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:16px 0;border-bottom:0.5px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));}
      .ht-row:last-child{border-bottom:none;}
      .ht-row-label{font-size:14px;line-height:20px;}
      .ht-label-wrap{display:inline-flex;align-items:center;gap:2px;min-width:0;}
      .ht-info-wrap{display:inline-flex;}
      .ht-info-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-sm,6px);background:none;color:var(--dsw-alias-label-tertiary,#8a8f9a);cursor:pointer;transform:translateY(1px);}
      .ht-info-btn:hover,.ht-info-btn[aria-expanded="true"]{background:var(--dsw-alias-bg-layer-4,var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05)));color:var(--dsw-alias-label-secondary,#5b6470);}
      .ht-tooltip{position:absolute;left:16px;top:calc(100% + 8px);z-index:60;box-sizing:border-box;width:max-content;max-width:min(320px,calc(100vw - 96px));padding:8px 10px;border-radius:8px;background:var(--dsw-alias-tooltip-bg,#2f343c);color:var(--dsw-alias-tooltip-label,#fff);font-size:13px;line-height:20px;white-space:pre-line;box-shadow:var(--dsw-elevation-prominent,0 8px 24px rgba(0,0,0,.18));pointer-events:none;}
      .ht-segment{display:inline-flex;align-items:center;gap:2px;padding:2px;border:0.5px solid var(--dsw-alias-border-l3,rgba(0,0,0,.14));border-radius:9px;background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-bg-module-platform,#f1f3f5));}
      .ht-segment-btn{appearance:none;border:0;padding:4px 12px;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary,#5b6470);font:inherit;font-size:13px;line-height:20px;white-space:nowrap;cursor:pointer;}
      .ht-segment-btn[aria-pressed="true"]{background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-1,#fff));color:var(--dsw-alias-label-primary,#1f2328);font-weight:500;box-shadow:0 0.5px 2px rgba(0,0,0,.12);}
      .ht-segment-btn:focus-visible,.ht-info-btn:focus-visible,.ht-select:focus-visible,.ht-switch:focus-visible,.ht-close:focus-visible,.ht-copy:focus-visible,.ht-retry:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#2f6fed));outline-offset:2px;}
      .ht-select-wrap{position:relative;display:inline-flex;align-items:center;flex:0 1 auto;min-width:0;}
      .ht-select{appearance:none;-webkit-appearance:none;box-sizing:border-box;width:280px;max-width:100%;height:34px;padding:0 32px 0 12px;border:0.5px solid var(--dsw-alias-border-l3,rgba(0,0,0,.14));border-radius:9px;background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-bg-module-platform,#f3f4f6));color:var(--dsw-alias-label-primary,#1f2328);font:inherit;font-size:13px;line-height:20px;text-overflow:ellipsis;cursor:pointer;}
      .ht-select:hover{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-4,#eceef1));}
      .ht-chevron{position:absolute;right:10px;top:50%;transform:translateY(-50%);display:inline-flex;pointer-events:none;color:var(--dsw-alias-label-tertiary,#8a8f9a);}
      .ht-switch{box-sizing:border-box;position:relative;flex:0 0 auto;width:36px;height:20px;padding:2px;border:0;border-radius:999px;background:var(--dsw-alias-border-l3,#d0d5dd);cursor:pointer;}
      .ht-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary,#2f6fed);}
      .ht-thumb{display:block;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-switch-thumb,#fff);transition:transform .12s ease;}
      .ht-switch[aria-checked="true"] .ht-thumb{transform:translateX(16px);}
      @media (max-width:520px){.ht-row{flex-wrap:wrap;gap:10px;}.ht-select-wrap{width:100%;}.ht-select{width:100%;}}
      @media (prefers-reduced-motion:reduce){.ht-panel{animation:none}.ht-trigger,.ht-thumb{transition:none}.ht-dots span{animation:none;opacity:.6}}
    `


    function splitSections(text) {
      const match = /\r?\n[ \t]*\r?\n/.exec(text)
      if (match === null) return { translation: text.trim(), explanation: '' }
      return {
        translation: text.slice(0, match.index).trim(),
        explanation: text.slice(match.index + match[0].length).trim(),
      }
    }

    async function copyPlainText(text, clipboard = globalThis.navigator?.clipboard, documentRef = globalThis.document) {
      if (clipboard !== null && clipboard !== undefined && typeof clipboard.writeText === 'function') {
        try {
          await clipboard.writeText(text)
          return true
        } catch {}
      }
      if (documentRef === null || documentRef === undefined || documentRef.body === null || documentRef.body === undefined) return false
      if (typeof documentRef.createElement !== 'function' || typeof documentRef.execCommand !== 'function') return false
      const field = documentRef.createElement('textarea')
      if (field === null || field === undefined || field.style === null || field.style === undefined) return false
      field.value = text
      field.setAttribute('readonly', '')
      field.setAttribute('data-ht-ui', '')
      field.style.position = 'fixed'
      field.style.left = '-9999px'
      field.style.top = '0'
      documentRef.body.appendChild(field)
      const previousFocus = documentRef.activeElement
      let copied = false
      try {
        field.focus()
        field.select()
        copied = documentRef.execCommand('copy') === true
      } catch {}
      field.remove()
      if (previousFocus !== null && previousFocus !== undefined && typeof previousFocus.focus === 'function') {
        try { previousFocus.focus({ preventScroll: true }) } catch {}
      }
      return copied
    }
    function contextWindow(full, selected, max = MAX_CONTEXT) {
      const clean = full.replace(/\u00a0/g, ' ').trim()
      if (clean.length <= max) return clean
      const index = clean.indexOf(selected)
      if (index < 0) return clean.slice(0, max).trim()
      const room = Math.max(0, max - selected.length)
      let start = Math.max(0, index - Math.floor(room / 2))
      let end = Math.min(clean.length, start + max)
      start = Math.max(0, end - max)
      return clean.slice(start, end).trim()
    }

    function panelPlacement(anchor, viewportWidth, viewportHeight) {
      const width = Math.min(PANEL_WIDTH, viewportWidth - PANEL_EDGE * 2)
      const left = Math.max(PANEL_EDGE, Math.min(anchor.left - 8, viewportWidth - PANEL_EDGE - width))
      const below = viewportHeight - anchor.bottom - PANEL_GAP - PANEL_EDGE
      const aboveSpace = anchor.top - PANEL_GAP - PANEL_EDGE
      const above = below < 160 && aboveSpace > below
      const available = Math.max(120, above ? aboveSpace : below)
      const maxHeight = Math.min(PANEL_MAX_HEIGHT, available)
      if (above) {
        return { left, width, bottom: viewportHeight - anchor.top + PANEL_GAP, maxHeight, above: true }
      }
      return { left, width, top: anchor.bottom + PANEL_GAP, maxHeight, above: false }
    }

    function triggerPlacement(rects, viewportWidth, viewportHeight) {
      if (!Array.isArray(rects) || rects.length === 0) return null
      const rect = rects[rects.length - 1]
      const left = Math.max(TRIGGER_EDGE, Math.min(rect.right + 4, viewportWidth - TRIGGER_SIZE - TRIGGER_EDGE))
      const below = rect.bottom + TRIGGER_GAP + TRIGGER_SIZE <= viewportHeight - TRIGGER_EDGE
      const top = below
        ? rect.bottom + TRIGGER_GAP
        : Math.max(TRIGGER_EDGE, rect.top - TRIGGER_SIZE - TRIGGER_GAP)
      return { left, top }
    }

    function errorText(code, t) {
      if (code === 'model_unavailable') return t('error.model')
      if (code === 'too_long') return t('error.tooLong')
      return t('error.failed')
    }

    function createStore(initial) {
      let state = initial
      const listeners = new Set()
      return {
        get: () => state,
        set(patch) {
          state = { ...state, ...patch }
          for (const listener of listeners) listener()
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
      }
    }

    function readService(ctx, key) {
      try {
        return ctx.get(key)
      } catch {
        return undefined
      }
    }

    const MODEL_SESSION = 'session'
    const TARGET_OPTIONS = [
      ['auto', 'settings.targetAuto'],
      ['zh', 'settings.targetZh'],
      ['en', 'settings.targetEn'],
      ['ja', 'settings.targetJa'],
      ['ko', 'settings.targetKo'],
      ['fr', 'settings.targetFr'],
      ['de', 'settings.targetDe'],
      ['es', 'settings.targetEs'],
      ['it', 'settings.targetIt'],
      ['pt', 'settings.targetPt'],
      ['ru', 'settings.targetRu'],
      ['ar', 'settings.targetAr'],
    ]

    function normalizeModel(value) {
      if (value === null || typeof value !== 'object' || Array.isArray(value)) return null
      const provider = typeof value.provider === 'string' ? value.provider.trim() : ''
      const model = typeof value.model === 'string' ? value.model.trim() : ''
      if (provider === '' || provider.length > 128 || model === '' || model.length > 256) return null
      return { provider, model }
    }

    function modelKey(value) {
      const model = normalizeModel(value)
      return model === null ? '' : JSON.stringify([model.provider, model.model])
    }

    function parseModelValue(value) {
      if (typeof value !== 'string' || value === MODEL_SESSION) return null
      try {
        const pair = JSON.parse(value)
        return Array.isArray(pair) ? normalizeModel({ provider: pair[0], model: pair[1] }) : null
      } catch {
        return null
      }
    }

    function findCatalogModel(groups, selection) {
      const wanted = normalizeModel(selection)
      if (wanted === null || !Array.isArray(groups)) return null
      for (const group of groups) {
        if (group === null || typeof group !== 'object' || group.id !== wanted.provider || !Array.isArray(group.models)) continue
        for (const model of group.models) {
          if (model !== null && typeof model === 'object' && model.id === wanted.model) return { group, model }
        }
      }
      return null
    }

    function createModelSource() {
      const store = createStore({ sessionId: null, sessionModel: null, groups: [], status: 'idle', error: null })
      let ctx = null
      let attached = false
      let catalogAttached = false
      let sessionAttached = false
      let disposeFns = []
      let catalog = null
      let catalogStatus = 'idle'
      let catalogError = null
      let projected = null
      let currentSessionId = null

      const publish = () => {
        const fallback = normalizeModel(catalog?.default)
        const sessionModel = normalizeModel(projected?.next) ?? fallback
        store.set({
          sessionId: currentSessionId,
          sessionModel,
          groups: Array.isArray(catalog?.groups) ? catalog.groups : [],
          status: catalogStatus,
          error: catalogError,
        })
      }

      const attachCatalog = () => {
        if (catalogAttached || ctx === null) return catalogAttached
        const directories = readService(ctx, 'modelDirectories')
        const state = directories?.catalogState
        if (state === undefined || state === null || typeof state.getSnapshot !== 'function') return false
        catalogAttached = true
        const readState = () => {
          try {
            const snapshot = state.getSnapshot()
            catalog = snapshot?.value ?? null
            catalogStatus = typeof snapshot?.status === 'string' ? snapshot.status : 'idle'
            catalogError = typeof snapshot?.error === 'string' ? snapshot.error : null
          } catch {
            catalog = null
            catalogStatus = 'error'
            catalogError = 'catalog_unavailable'
          }
          publish()
        }
        readState()
        if (typeof state.subscribe === 'function') {
          try {
            const unsubscribe = state.subscribe(readState)
            if (typeof unsubscribe === 'function') disposeFns.push(unsubscribe)
          } catch {}
        }
        try {
          if (typeof directories.readCatalog === 'function') {
            const pending = directories.readCatalog()
            if (pending !== null && typeof pending?.catch === 'function') pending.catch(() => {})
          }
        } catch {}
        return true
      }

      const attachSession = () => {
        if (sessionAttached || ctx === null) return sessionAttached
        const current = readService(ctx, 'uiSession')?.adapter?.current
        if (current === undefined || current === null
          || typeof current.getSnapshot !== 'function' || typeof current.subscribe !== 'function') return false
        sessionAttached = true
        let releaseProjection = null
        const stopProjection = () => {
          const release = releaseProjection
          releaseProjection = null
          if (typeof release === 'function') {
            try { release() } catch {}
          }
        }
        const readSession = () => {
          stopProjection()
          projected = null
          currentSessionId = null
          let binding = null
          try { binding = current.getSnapshot() } catch {}
          if (typeof binding?.key === 'string' && binding.key !== '') {
            currentSessionId = binding.key
            try {
              const face = binding?.keyedHooks?.projection?.('modelSelection')
              if (face !== undefined && face !== null && typeof face.getSnapshot === 'function') {
                const readProjection = () => {
                  try { projected = face.getSnapshot() } catch { projected = null }
                  publish()
                }
                readProjection()
                if (typeof face.subscribe === 'function') {
                  const release = face.subscribe(readProjection)
                  if (typeof release === 'function') releaseProjection = release
                }
              }
            } catch {}
          }
          publish()
        }
        readSession()
        let unsubscribeCurrent = null
        try {
          const release = current.subscribe(readSession)
          if (typeof release === 'function') unsubscribeCurrent = release
        } catch {}
        disposeFns.push(() => {
          if (typeof unsubscribeCurrent === 'function') {
            try { unsubscribeCurrent() } catch {}
          }
          stopProjection()
        })
        return true
      }

      return {
        get: store.get,
        subscribe: store.subscribe,
        start(nextCtx) {
          if (attached) return () => {}
          attached = true
          ctx = nextCtx
          catalogAttached = false
          sessionAttached = false
          disposeFns = []
          attachCatalog()
          attachSession()
          return () => {
            attached = false
            for (const dispose of disposeFns.splice(0)) {
              try { dispose() } catch {}
            }
            catalogAttached = false
            sessionAttached = false
            ctx = null
            catalog = null
            catalogStatus = 'idle'
            catalogError = null
            projected = null
            currentSessionId = null
            publish()
          }
        },
        ensure() {
          if (!attached || ctx === null) return
          if (!catalogAttached) attachCatalog()
          if (!sessionAttached) attachSession()
          if (!catalogAttached) return
          const directories = readService(ctx, 'modelDirectories')
          try {
            const pending = catalogStatus === 'error'
              ? (typeof directories?.refreshCatalog === 'function' ? directories.refreshCatalog() : undefined)
              : (typeof directories?.readCatalog === 'function' ? directories.readCatalog() : undefined)
            if (pending !== null && typeof pending?.catch === 'function') pending.catch(() => {})
          } catch {}
        },
        resolveModel(preferred) {
          const chosen = normalizeModel(preferred)
          if (chosen !== null) return chosen
          return normalizeModel(store.get().sessionModel)
        },
      }
    }

    function createPrefs() {
      let loaded = false
      let state = { mode: 'context', auto: false, model: null, target: 'auto' }
      const listeners = new Set()
      const load = () => {
        if (loaded) return
        loaded = true
        try {
          const raw = window.localStorage.getItem(PREFS_KEY)
          if (raw === null) return
          const parsed = JSON.parse(raw)
          state = {
            mode: parsed?.mode === 'translate' ? 'translate' : 'context',
            auto: parsed?.auto === true,
            model: normalizeModel(parsed?.model),
            target: TARGET_OPTIONS.some(option => option[0] === parsed?.target) ? parsed.target : 'auto',
          }
        } catch {}
      }
      return {
        get() { load(); return state },
        set(patch) {
          load()
          state = { ...state, ...patch }
          try { window.localStorage.setItem(PREFS_KEY, JSON.stringify(state)) } catch {}
          for (const listener of listeners) listener()
        },
        subscribe(listener) {
          load()
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
      }
    }

    function isOwnUi(target) {
      return typeof Element !== 'undefined' && target instanceof Element && target.closest('[data-ht-ui]') !== null
    }

    function selectionBlocked(node) {
      const element = node !== null && node !== undefined && node.nodeType === 1 ? node : node?.parentElement
      if (element === null || element === undefined || typeof element.closest !== 'function') return true
      return element.closest(BLOCKED_SELECTOR) !== null
    }

    function readSelection() {
      const selection = window.getSelection()
      if (selection === null || selection.rangeCount !== 1 || selection.isCollapsed) return null
      const range = selection.getRangeAt(0)
      if (selectionBlocked(range.commonAncestorContainer)) return null
      const text = selection.toString().replace(/\u00a0/g, ' ').trim()
      if (text === '' || !/[\p{L}\p{N}]/u.test(text)) return null
      const rects = Array.from(range.getClientRects()).filter(rect => (
        rect.width > 1 && rect.height > 1
        && rect.bottom > 0 && rect.top < window.innerHeight
        && rect.right > 0 && rect.left < window.innerWidth
      ))
      if (rects.length === 0) return null
      const anchor = triggerPlacement(rects, window.innerWidth, window.innerHeight)
      return anchor === null ? null : { range, text, anchor }
    }

    function contextForSelection(range, text) {
      const node = range.startContainer
      const element = node !== null && node !== undefined && node.nodeType === 1 ? node : node?.parentElement
      if (element === null || element === undefined || typeof element.closest !== 'function') return ''
      let current = element.closest('p, li, td, th, blockquote, pre, h1, h2, h3, h4, h5, h6, dd, dt, figcaption') || element
      let full = current.innerText || ''
      while (full.trim().length < 160 && current.parentElement !== null && current.parentElement !== document.body) {
        const candidate = current.parentElement.innerText || ''
        if (candidate.trim().length > 2500) break
        current = current.parentElement
        full = candidate
      }
      return contextWindow(full, text, MAX_CONTEXT)
    }

    function emitLine(line, onEvent) {
      let event
      try { event = JSON.parse(line) } catch { return }
      if (event !== null && typeof event === 'object') onEvent(event)
    }

    async function consumeNdjson(response, onEvent) {
      if (response.body === null) throw new Error('No response body')
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      try {
        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          let newline
          while ((newline = buffer.indexOf('\n')) >= 0) {
            const line = buffer.slice(0, newline).trim()
            buffer = buffer.slice(newline + 1)
            if (line !== '') emitLine(line, onEvent)
          }
        }
        buffer += decoder.decode()
        if (buffer.trim() !== '') emitLine(buffer.trim(), onEvent)
      } finally {
        try { reader.releaseLock() } catch {}
      }
    }

    const store = createStore({
      phase: 'idle', anchor: null, panel: null, text: '', context: '',
      mode: 'context', model: null, target: 'auto', status: 'idle', output: '', error: '',
    })
    const prefs = createPrefs()
    const models = createModelSource()

    const controller = {
      connected: false,
      ctx: null,
      sessionId: null,
      request: null,
      triggerTimer: null,
      dismissed: null,
      dismissedAt: 0,

      start(ctx) {
        if (this.connected) return () => {}
        this.connected = true
        this.ctx = ctx
        let unsubscribeSession = null
        try {
          const uiSession = ctx.get('uiSession')
          const current = uiSession?.adapter?.current
          if (current !== undefined && typeof current.getSnapshot === 'function') {
            const readSession = () => {
              try {
                const binding = current.getSnapshot()
                this.sessionId = typeof binding?.key === 'string' && binding.key !== '' ? binding.key : null
              } catch {
                this.sessionId = null
              }
            }
            readSession()
            if (typeof current.subscribe === 'function') unsubscribeSession = current.subscribe(readSession)
          }
        } catch {}
        let frame = 0
        const schedule = () => {
          if (frame !== 0) return
          frame = window.requestAnimationFrame(() => {
            frame = 0
            this.evaluate()
          })
        }
        const onPointerUp = (event) => {
          if (isOwnUi(event.target)) return
          schedule()
        }
        const onPointerDown = (event) => {
          if (isOwnUi(event.target)) return
          this.clearTriggerTimer()
          if (store.get().phase !== 'idle') this.dismiss()
        }
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          this.clearTriggerTimer()
          if (store.get().phase !== 'idle') this.dismiss()
        }
        const onKeyUp = (event) => {
          if (isOwnUi(event.target)) return
          if (event.key === 'Shift' || event.key.startsWith('Arrow')
            || ((event.ctrlKey || event.metaKey) && (event.key === 'a' || event.key === 'A'))) schedule()
        }
        const onSelectionChange = () => {
          if (store.get().phase !== 'trigger') return
          const selection = window.getSelection()
          if (selection === null || selection.isCollapsed || selection.rangeCount === 0) this.close()
        }
        const onScroll = (event) => {
          if (isOwnUi(event.target)) return
          this.clearTriggerTimer()
          if (store.get().phase !== 'idle') this.dismiss()
        }
        const onResize = () => {
          this.clearTriggerTimer()
          if (store.get().phase !== 'idle') this.dismiss()
        }
        document.addEventListener('pointerup', onPointerUp, true)
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        document.addEventListener('keyup', onKeyUp, true)
        document.addEventListener('selectionchange', onSelectionChange)
        window.addEventListener('scroll', onScroll, true)
        window.addEventListener('resize', onResize)
        return () => {
          if (frame !== 0) window.cancelAnimationFrame(frame)
          document.removeEventListener('pointerup', onPointerUp, true)
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
          document.removeEventListener('keyup', onKeyUp, true)
          document.removeEventListener('selectionchange', onSelectionChange)
          window.removeEventListener('scroll', onScroll, true)
          window.removeEventListener('resize', onResize)
          this.clearTriggerTimer()
          if (typeof unsubscribeSession === 'function') {
            try { unsubscribeSession() } catch {}
          }
          this.sessionId = null
          this.connected = false
          this.abort()
          store.set({ phase: 'idle', anchor: null, panel: null, text: '', context: '', mode: 'context', model: null, target: 'auto', status: 'idle', output: '', error: '' })
        }
      },

      evaluate() {
        const selection = readSelection()
        const current = store.get()
        if (selection === null) {
          if (current.phase === 'trigger') this.close()
          return
        }
        if (this.dismissed !== null) {
          if (selection.text === this.dismissed && Date.now() - this.dismissedAt < DISMISS_MS) return
          this.dismissed = null
        }
        if (current.phase !== 'idle' && current.text === selection.text) return
        const context = selection.text.length <= MAX_TEXT
          ? contextForSelection(selection.range, selection.text)
          : ''
        if (current.phase !== 'idle') this.close()
        if (prefs.get().auto) {
          const anchor = selection.anchor
          const anchorRect = {
            left: anchor.left,
            top: anchor.top,
            right: anchor.left + TRIGGER_SIZE,
            bottom: anchor.top + TRIGGER_SIZE,
          }
          try { window.getSelection()?.removeAllRanges() } catch {}
          this.open({
            text: selection.text,
            context,
            mode: prefs.get().mode,
            model: models.resolveModel(prefs.get().model),
            target: prefs.get().target,
            anchorRect,
          })
          return
        }
        this.offerTrigger(selection, context)
      },

      offerTrigger(selection, context) {
        this.clearTriggerTimer()
        const show = () => {
          this.triggerTimer = null
          if (store.get().phase !== 'idle') return
          if (document.querySelector('[data-selection-action-bar]') !== null) return
          const live = window.getSelection()
          if (live === null || live.isCollapsed || live.rangeCount === 0) return
          if (live.toString().replace(/\u00a0/g, ' ').trim() !== selection.text) return
          store.set({
            phase: 'trigger', anchor: selection.anchor, text: selection.text, context,
            mode: prefs.get().mode, panel: null, status: 'idle', output: '', error: '',
          })
        }
        if (document.querySelector('[data-selection-action-bar]') !== null) return
        this.triggerTimer = window.setTimeout(show, 80)
      },

      clearTriggerTimer() {
        if (this.triggerTimer !== null) {
          window.clearTimeout(this.triggerTimer)
          this.triggerTimer = null
        }
      },

      activate() {
        const state = store.get()
        if (state.phase !== 'trigger') return
        this.open({
          text: state.text,
          context: state.context,
          mode: prefs.get().mode,
          model: models.resolveModel(prefs.get().model),
          target: prefs.get().target,
          anchorRect: {
            left: state.anchor.left,
            top: state.anchor.top,
            right: state.anchor.left + TRIGGER_SIZE,
            bottom: state.anchor.top + TRIGGER_SIZE,
          },
        })
      },

      open(input) {
        this.clearTriggerTimer()
        this.dismissed = null
        this.abort()
        const panel = panelPlacement(input.anchorRect, window.innerWidth, window.innerHeight)
        const tooLong = input.text.length > MAX_TEXT
        store.set({
          phase: 'panel', anchor: null, panel, text: input.text, context: input.context,
          mode: input.mode, model: input.model ?? null, target: input.target ?? 'auto',
          status: tooLong ? 'error' : 'loading', output: '', error: tooLong ? 'too_long' : '',
        })
        if (tooLong) return
        const abortController = new AbortController()
        this.request = abortController
        void this.translate(abortController)
      },

      async translate(abortController) {
        const state = store.get()
        try {
          const response = await fetch(ROUTE, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'accept': 'application/x-ndjson' },
            body: JSON.stringify({
              mode: state.mode,
              target: state.target,
              text: state.text,
              context: state.mode === 'context' ? state.context : '',
              ...(this.sessionId === null ? {} : { sessionId: this.sessionId }),
              ...(state.model === null ? {} : { model: state.model }),
            }),
            signal: abortController.signal,
          })
          if (this.request !== abortController) return
          if (!response.ok) {
            let code = 'failed'
            try {
              const payload = await response.json()
              if (typeof payload?.error === 'string') code = payload.error
            } catch {}
            if (this.request !== abortController) return
            store.set({ status: 'error', error: code, output: '' })
            return
          }
          let sawDone = false
          let sawError = false
          await consumeNdjson(response, (event) => {
            if (this.request !== abortController) return
            if (event.type === 'delta' && typeof event.text === 'string') {
              store.set({ output: store.get().output + event.text })
            } else if (event.type === 'error') {
              sawError = true
              store.set({ status: 'error', error: typeof event.code === 'string' ? event.code : 'failed', output: '' })
            } else if (event.type === 'done') {
              sawDone = true
              if (!sawError) {
                if (store.get().output.trim() === '') store.set({ status: 'error', error: 'failed', output: '' })
                else store.set({ status: 'done' })
              }
            }
          })
          if (this.request !== abortController) return
          if (!sawDone && !sawError) store.set({ status: 'error', error: 'failed', output: '' })
        } catch (error) {
          if (abortController.signal.aborted || this.request !== abortController) return
          store.set({ status: 'error', error: typeof error?.code === 'string' ? error.code : 'failed', output: '' })
        }
      },

      retry() {
        const state = store.get()
        if (state.phase !== 'panel' || state.text.length > MAX_TEXT) return
        this.abort()
        const abortController = new AbortController()
        this.request = abortController
        store.set({ status: 'loading', output: '', error: '' })
        void this.translate(abortController)
      },

      abort() {
        const request = this.request
        this.request = null
        if (request !== null) {
          try { request.abort() } catch {}
        }
      },

      close() {
        this.clearTriggerTimer()
        this.abort()
        if (store.get().phase !== 'idle') {
          store.set({ phase: 'idle', anchor: null, panel: null, text: '', context: '', mode: 'context', model: null, target: 'auto', status: 'idle', output: '', error: '' })
        }
      },

      dismiss() {
        const state = store.get()
        if (state.phase === 'idle') return
        this.dismissed = state.text
        this.dismissedAt = Date.now()
        this.close()
      },
    }


    function labeler(props) {
      return typeof props.t === 'function' ? props.t : key => en[key] ?? key
    }

    function keep(event) {
      event.preventDefault()
      event.stopPropagation()
    }

    function CloseGlyph() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 14 14', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M3 3l8 8M11 3l-8 8', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }))
    }

    function CopyGlyph() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('rect', { x: 5.5, y: 5.5, width: 8.5, height: 8.5, rx: 1.8, stroke: 'currentColor', strokeWidth: 1.3 }),
        h('path', { d: 'M10.5 5.5V4.3A1.8 1.8 0 0 0 8.7 2.5H4.3A1.8 1.8 0 0 0 2.5 4.3v4.4a1.8 1.8 0 0 0 1.8 1.8h1.2', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' }))
    }

    function CheckGlyph() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M3 8.5 6.4 11.9 13 4.9', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }

    function InfoGlyph() {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('circle', { cx: 8, cy: 8, r: 6.25, stroke: 'currentColor', strokeWidth: 1.5 }),
        h('circle', { cx: 8, cy: 5, r: 0.95, fill: 'currentColor' }),
        h('path', { d: 'M8 7.1v3.4', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }))
    }

    function ChevronGlyph() {
      return h('svg', { width: 12, height: 12, viewBox: '0 0 12 12', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M2.5 4.5 6 8l3.5-3.5', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }

    function InfoTip({ label, content }) {
      const [open, setOpen] = React.useState(false)
      const tipId = React.useId()
      return h('span', {
        className: 'ht-info-wrap',
        onMouseEnter: () => setOpen(true),
        onMouseLeave: () => setOpen(false),
      },
        h('button', {
          type: 'button', className: 'ht-info-btn', 'aria-label': label,
          'aria-expanded': open, 'aria-describedby': open ? tipId : undefined,
          onFocus: () => setOpen(true),
          onBlur: () => setOpen(false),
          onKeyDown: (event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            event.stopPropagation()
            setOpen(false)
          },
        }, h(InfoGlyph)),
        open ? h('span', { id: tipId, role: 'tooltip', className: 'ht-tooltip' }, content) : null)
    }

    function TranslationPanel({ state, t }) {
      const panelRef = React.useRef(null)
      React.useEffect(() => {
        if (panelRef.current !== null) panelRef.current.focus({ preventScroll: true })
      }, [])
      const parts = splitSections(state.output)
      const [copyState, setCopyState] = React.useState('idle')
      const copyTimer = React.useRef(null)
      const translation = parts.translation
      const canCopy = state.status === 'done' && translation !== ''
      React.useEffect(() => {
        setCopyState('idle')
        if (copyTimer.current !== null) {
          clearTimeout(copyTimer.current)
          copyTimer.current = null
        }
      }, [translation])
      React.useEffect(() => () => {
        if (copyTimer.current !== null) clearTimeout(copyTimer.current)
      }, [])
      const loading = state.status === 'loading'
      const empty = parts.translation === '' && parts.explanation === ''
      const copyLabel = copyState === 'copied' ? t('copied') : copyState === 'failed' ? t('copyFailed') : t('copy')
      const copyTranslation = (event) => {
        event.preventDefault()
        event.stopPropagation()
        if (!canCopy) return
        const settle = (ok) => {
          setCopyState(ok ? 'copied' : 'failed')
          if (copyTimer.current !== null) clearTimeout(copyTimer.current)
          copyTimer.current = setTimeout(() => {
            copyTimer.current = null
            setCopyState('idle')
          }, 1600)
        }
        void copyPlainText(translation).then(settle, () => settle(false))
      }
      const style = {
        left: state.panel.left + 'px',
        width: state.panel.width + 'px',
        maxHeight: state.panel.maxHeight + 'px',
      }
      if (state.panel.above) style.bottom = state.panel.bottom + 'px'
      else style.top = state.panel.top + 'px'
      let content
      if (state.status === 'error') {
        content = h('div', { className: 'ht-error-body' },
          h('p', { className: 'ht-error', role: 'alert' }, errorText(state.error, t)),
          state.error === 'too_long' ? null : h('button', {
            type: 'button', className: 'ht-retry',
            onPointerDown: keep,
            onClick: (event) => { event.preventDefault(); event.stopPropagation(); controller.retry() },
          }, t('retry')))
      } else if (loading && empty) {
        content = h('div', { className: 'ht-dots', role: 'status', 'aria-label': t('loading') },
          h('span'), h('span'), h('span'))
      } else if (empty) {
        content = h('p', { className: 'ht-error', role: 'alert' }, t('error.failed'))
      } else {
        content = h('div', { className: 'ht-body' },
          parts.translation !== '' ? h('p', { className: 'ht-translation' }, parts.translation) : null,
          parts.explanation !== '' ? h('div', { className: 'ht-explanation' }, h('p', null, parts.explanation)) : null)
      }
      return h('div', {
        ref: panelRef, className: 'ht-panel', 'data-ht-ui': '',
        role: 'dialog', 'aria-label': t('panel.label'), tabIndex: -1, style,
      },
        h('div', { className: 'ht-panel-actions' },
          canCopy ? h('button', {
            type: 'button', className: 'ht-copy', 'data-state': copyState,
            'aria-label': copyLabel, title: copyLabel,
            onPointerDown: keep,
            onClick: copyTranslation,
          }, copyState === 'copied' ? h(CheckGlyph) : h(CopyGlyph)) : null,
          h('button', {
            type: 'button', className: 'ht-close', 'aria-label': t('close'), title: t('close'),
            onPointerDown: keep,
            onClick: (event) => { event.preventDefault(); event.stopPropagation(); controller.close() },
          }, h(CloseGlyph))),
        h('span', { className: 'ht-sr-only', role: 'status', 'aria-live': 'polite' },
          copyState === 'copied' ? t('copied') : copyState === 'failed' ? t('copyFailed') : ''),
        content)
    }

    function SelectionAction(props) {
      const t = labeler(props)
      const onClick = (event) => {
        const raw = typeof props.readText === 'function' ? props.readText() : null
        if (raw === null || raw === undefined) {
          if (typeof props.dismiss === 'function') props.dismiss()
          return
        }
        const text = String(raw).replace(/\u00a0/g, ' ').trim()
        if (text === '') {
          if (typeof props.dismiss === 'function') props.dismiss()
          return
        }
        let context = ''
        const selection = window.getSelection()
        if (text.length <= MAX_TEXT && selection !== null && selection.rangeCount === 1 && !selection.isCollapsed) {
          try { context = contextForSelection(selection.getRangeAt(0), text) } catch {}
        }
        const rect = event.currentTarget.getBoundingClientRect()
        if (typeof props.clearSelection === 'function') props.clearSelection()
        if (typeof props.dismiss === 'function') props.dismiss()
        controller.open({
          text,
          context,
          mode: prefs.get().mode,
          model: models.resolveModel(prefs.get().model),
          target: prefs.get().target,
          anchorRect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
        })
      }
      return h('button', {
        type: 'button', className: 'ht-selection-action', 'data-ht-ui': '',
        onPointerDown: keep,
        onClick,
      }, t('selection.action'))
    }

    function Overlay(props) {
      const state = React.useSyncExternalStore(store.subscribe, store.get, store.get)
      const t = labeler(props)
      const style = h('style', null, CSS)
      if (state.phase === 'idle') return style
      return h(React.Fragment, null,
        style,
        h('div', { className: 'ht-layer', 'data-ht-ui': '' },
          state.phase === 'trigger'
            ? h('button', {
                type: 'button', className: 'ht-trigger',
                style: { left: state.anchor.left + 'px', top: state.anchor.top + 'px' },
                'aria-label': t('button.label'), title: t('button.label'),
                onPointerDown: keep,
                onClick: (event) => { event.preventDefault(); event.stopPropagation(); controller.activate() },
              }, t('button.glyph'))
            : h(TranslationPanel, { state, t })))
    }

    function SettingsPage(props) {
      const t = labeler(props)
      const state = React.useSyncExternalStore(prefs.subscribe, prefs.get, prefs.get)
      const modelState = React.useSyncExternalStore(models.subscribe, models.get, models.get)
      React.useEffect(() => { models.ensure() }, [])
      const id = React.useId()
      const modeLabel = id + '-mode'
      const targetId = id + '-target'
      const modelId = id + '-model'
      const autoLabel = id + '-auto'
      const groups = Array.isArray(modelState.groups) ? modelState.groups : []
      const sessionModel = normalizeModel(modelState.sessionModel)
      const sessionFound = findCatalogModel(groups, sessionModel)
      let sessionLabel = t('settings.modelSession')
      if (sessionModel !== null) {
        const sessionName = sessionFound !== null
          ? (sessionFound.model.name || sessionFound.model.id)
          : `${sessionModel.provider}/${sessionModel.model}`
        sessionLabel += ` · ${sessionName}`
      }
      const savedModel = normalizeModel(state.model)
      const options = [h('option', { key: 'session', value: MODEL_SESSION }, sessionLabel)]
      if (savedModel !== null && findCatalogModel(groups, savedModel) === null) {
        options.push(h('option', { key: 'saved', value: modelKey(savedModel) },
          `${savedModel.provider} / ${savedModel.model} · ${t('settings.modelUnavailable')}`))
      }
      for (const group of groups) {
        if (group === null || typeof group !== 'object' || !Array.isArray(group.models)) continue
        const providerId = typeof group.id === 'string' ? group.id : ''
        const entries = group.models
          .filter(model => model !== null && typeof model === 'object' && typeof model.id === 'string' && model.id !== '')
          .map(model => h('option', { key: `${providerId}/${model.id}`, value: modelKey({ provider: providerId, model: model.id }) },
            typeof model.name === 'string' && model.name !== '' ? model.name : model.id))
        if (providerId === '' || entries.length === 0) continue
        options.push(h('optgroup', {
          key: `provider:${providerId}`,
          label: typeof group.name === 'string' && group.name !== '' ? group.name : providerId,
        }, entries))
      }
      if (groups.length === 0) {
        if (modelState.status === 'error') options.push(h('option', { key: 'error', disabled: true }, t('settings.modelError')))
        else if (modelState.status === 'loading' || modelState.status === 'idle') {
          options.push(h('option', { key: 'loading', disabled: true }, t('settings.modelLoading')))
        }
      }
      return h('div', { className: 'ht-settings', 'data-ht-ui': '' },
        h('style', null, CSS),
        h('h2', { className: 'ht-settings-title' }, t('settings.title')),
        h('div', { className: 'ht-card' },
          h('div', { className: 'ht-row' },
            h('div', { className: 'ht-label-wrap' },
              h('div', { className: 'ht-row-label', id: modeLabel }, t('settings.mode')),
              h(InfoTip, { label: t('settings.modeHelp'), content: t('settings.modeHelpText') })),
            h('div', { className: 'ht-segment', role: 'group', 'aria-labelledby': modeLabel },
              h('button', {
                type: 'button', className: 'ht-segment-btn', 'aria-pressed': state.mode === 'context',
                onClick: () => prefs.set({ mode: 'context' }),
              }, t('settings.modeContext')),
              h('button', {
                type: 'button', className: 'ht-segment-btn', 'aria-pressed': state.mode === 'translate',
                onClick: () => prefs.set({ mode: 'translate' }),
              }, t('settings.modeTranslate')))),
          h('div', { className: 'ht-row' },
            h('label', { className: 'ht-row-label', htmlFor: targetId }, t('settings.target')),
            h('span', { className: 'ht-select-wrap' },
              h('select', {
                id: targetId, className: 'ht-select', value: state.target,
                onChange: (event) => prefs.set({ target: event.target.value }),
              }, TARGET_OPTIONS.map(option => h('option', { key: option[0], value: option[0] }, t(option[1])))),
              h('span', { className: 'ht-chevron', 'aria-hidden': true }, h(ChevronGlyph)))),
          h('div', { className: 'ht-row' },
            h('div', { className: 'ht-label-wrap' },
              h('label', { className: 'ht-row-label', htmlFor: modelId }, t('settings.model')),
              h(InfoTip, { label: t('settings.modelHelp'), content: t('settings.modelHelpText') })),
            h('span', { className: 'ht-select-wrap' },
              h('select', {
                id: modelId, className: 'ht-select',
                value: savedModel === null ? MODEL_SESSION : modelKey(savedModel),
                onChange: (event) => {
                  const value = event.target.value
                  if (value === MODEL_SESSION) {
                    prefs.set({ model: null })
                    return
                  }
                  const parsed = parseModelValue(value)
                  if (parsed !== null) prefs.set({ model: parsed })
                },
              }, options),
              h('span', { className: 'ht-chevron', 'aria-hidden': true }, h(ChevronGlyph)))),
          h('div', { className: 'ht-row' },
            h('div', { className: 'ht-row-label', id: autoLabel }, t('settings.auto')),
            h('button', {
              type: 'button', role: 'switch', className: 'ht-switch',
              'aria-checked': state.auto, 'aria-labelledby': autoLabel,
              onClick: () => prefs.set({ auto: !state.auto }),
            }, h('span', { className: 'ht-thumb' })))),
      )
    }

    function SettingsNavIcon({ size = 16 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M4.5 6.8A3.3 3.3 0 0 1 7.8 3.5h7.4a3.3 3.3 0 0 1 3.3 3.3v3.4a3.3 3.3 0 0 1-3.3 3.3H9.6l-3.2 2.7v-2.9a3.3 3.3 0 0 1-1.9-3z', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
        h('path', { d: 'M9.3 11.2 11.5 6.4l2.2 4.8M10.1 9.9h2.8', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }

    let applied = false

    function apply(ctx) {
      if (applied) return
      applied = true
      ctx.effect(() => () => { applied = false }, 'highlight-translate: applied')
      const t = ctx.locale.bind(NS)
      ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'highlight-translate: dictionaries')
      ctx.effect(() => controller.start(ctx), 'highlight-translate: selection')
      ctx.effect(() => models.start(ctx), 'highlight-translate: models')
      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay', id: 'highlight-translate', order: 100, locale: NS,
      }, Overlay))
      ctx.slots.inject('conversation.chat.selection-actions', () => ctx.slots.register({
        name: 'conversation.chat.selection-actions', id: 'highlight-translate.selection',
        order: 100, label: () => t('selection.action'), locale: NS,
      }, SelectionAction))
      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section', id: 'highlight-translate', order: 100,
        label: () => t('settings.nav'), locale: NS,
      }, SettingsPage))
      ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
        name: 'settings.section.icon', id: 'highlight-translate', order: 100,
      }, SettingsNavIcon))
    }

    return {
      name: 'highlight-translate',
      inject: ['slots', 'locale'],
      apply,
      __test: {
        splitSections, copyPlainText, contextWindow, panelPlacement, triggerPlacement,
        normalizeModel, modelKey, parseModelValue, findCatalogModel, createModelSource,
      },
    }
  },
})
