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
      'settings.auto': 'Translate on selection',
      'button.label': 'Translate selection',
      'button.glyph': 'A',
      'selection.action': 'Translate',
      'panel.label': 'Translation',
      'close': 'Close',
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
      'settings.auto': '划词后自动翻译',
      'button.label': '翻译所选文字',
      'button.glyph': '译',
      'selection.action': '翻译',
      'panel.label': '翻译',
      'close': '关闭',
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
      .ht-close{position:absolute;top:8px;right:8px;display:flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-tertiary,#8a8f9a);cursor:pointer;}
      .ht-close:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));color:var(--dsw-alias-label-primary,#1f2328);}
      .ht-body,.ht-error-body{padding-right:18px;}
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
      .ht-card{min-width:0;padding:0 16px;border:0.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2,rgba(0,0,0,.1)));border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-1,#fff));}
      .ht-row{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:16px 0;border-bottom:0.5px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));}
      .ht-row:last-child{border-bottom:none;}
      .ht-row-label{font-size:14px;line-height:20px;}
      .ht-segment{display:inline-flex;align-items:center;gap:2px;padding:2px;border:0.5px solid var(--dsw-alias-border-l3,rgba(0,0,0,.14));border-radius:9px;background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-bg-module-platform,#f1f3f5));}
      .ht-segment-btn{appearance:none;border:0;padding:4px 12px;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary,#5b6470);font:inherit;font-size:13px;line-height:20px;white-space:nowrap;cursor:pointer;}
      .ht-segment-btn[aria-pressed="true"]{background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-1,#fff));color:var(--dsw-alias-label-primary,#1f2328);font-weight:500;box-shadow:0 0.5px 2px rgba(0,0,0,.12);}
      .ht-segment-btn:focus-visible,.ht-switch:focus-visible,.ht-close:focus-visible,.ht-retry:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#2f6fed));outline-offset:2px;}
      .ht-switch{box-sizing:border-box;position:relative;flex:0 0 auto;width:36px;height:20px;padding:2px;border:0;border-radius:999px;background:var(--dsw-alias-border-l3,#d0d5dd);cursor:pointer;}
      .ht-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary,#2f6fed);}
      .ht-thumb{display:block;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-switch-thumb,#fff);transition:transform .12s ease;}
      .ht-switch[aria-checked="true"] .ht-thumb{transform:translateX(16px);}
      @media (max-width:520px){.ht-row{flex-wrap:wrap;gap:10px;}}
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

    function createPrefs() {
      let loaded = false
      let state = { mode: 'context', auto: false }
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
      mode: 'context', status: 'idle', output: '', error: '',
    })
    const prefs = createPrefs()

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
          store.set({ phase: 'idle', anchor: null, panel: null, text: '', context: '', mode: 'context', status: 'idle', output: '', error: '' })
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
          mode: input.mode, status: tooLong ? 'error' : 'loading', output: '', error: tooLong ? 'too_long' : '',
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
              text: state.text,
              context: state.mode === 'context' ? state.context : '',
              ...(this.sessionId === null ? {} : { sessionId: this.sessionId }),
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
          store.set({ phase: 'idle', anchor: null, panel: null, text: '', context: '', mode: 'context', status: 'idle', output: '', error: '' })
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

    function TranslationPanel({ state, t }) {
      const panelRef = React.useRef(null)
      React.useEffect(() => {
        if (panelRef.current !== null) panelRef.current.focus({ preventScroll: true })
      }, [])
      const parts = splitSections(state.output)
      const loading = state.status === 'loading'
      const empty = parts.translation === '' && parts.explanation === ''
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
        h('button', {
          type: 'button', className: 'ht-close', 'aria-label': t('close'), title: t('close'),
          onPointerDown: keep,
          onClick: (event) => { event.preventDefault(); event.stopPropagation(); controller.close() },
        }, h(CloseGlyph)),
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
      const id = React.useId()
      const modeLabel = id + '-mode'
      const autoLabel = id + '-auto'
      return h('div', { className: 'ht-settings', 'data-ht-ui': '' },
        h('style', null, CSS),
        h('h2', { className: 'ht-settings-title' }, t('settings.title')),
        h('div', { className: 'ht-card' },
          h('div', { className: 'ht-row' },
            h('div', { className: 'ht-row-label', id: modeLabel }, t('settings.mode')),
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
      __test: { splitSections, contextWindow, panelPlacement, triggerPlacement },
    }
  },
})
