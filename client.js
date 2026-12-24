/**
 * Client half of `dsh-codex-model-picker`.
 *
 * Shadow-registers `conversation.input.model` at a lower priority so the stock
 * ModelSelect is replaced by a Codex-style picker: a searchable model list with
 * checkmarks, and a rainbow sliding rail for the reasoning effort.
 */

window.__ModuleLoader__.load({
  id: 'dsh-codex-model-picker',
  factory(require) {
    const React = require('react');
    const ReactDOM = require('react-dom');
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives');
    const h = React.createElement;
    const {
      useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore,
    } = React;
    const {
      IconCheckOutlineRegular, IconChevronDownOutlineRegular, MenuSurface, StateDot,
    } = primitives;

    const ID = 'dsh-codex-model-picker';
    const NS = 'dshCodexModelPicker';
    const SLOT = 'conversation.input.model';
    const ORDER = -1;
    const PRIORITY = -1;
    const AUTO_KEY = '__auto__';
    const AUTO_IDS = new Set(['auto', 'default', 'provider-default']);
    const FIRST_STOP = 46;
    const LAST_STOP = 21;
    const FALLBACK_WIDTH = 344;

    let translate = null;

    const DICT_ZH = {
      'menu.aria': '选择模型与思考强度',
      'trigger.aria': '{model} · {effort}',
      'trigger.plain': '{model}',
      'trigger.choose': '选择模型',
      'provider.account': 'DeepSeek 账号',
      'search.placeholder': '搜索模型…',
      'search.label': '搜索模型',
      'models.label': '模型列表',
      'status.loading': '正在加载模型…',
      'empty.models': '没有可用模型',
      'empty.search': '没有匹配的模型',
      'error.load': '无法加载模型：{message}',
      'error.action': '操作失败：{message}',
      'error.sessionInUse': '当前会话正在使用此模型，暂时无法切换。',
      'retry': '重试',
      'effort.section': '思考强度',
      'effort.auto': '自动',
      'tier.none': '默认',
      'tier.off': '关',
      'tier.minimal': '最低',
      'tier.low': '低',
      'tier.medium': '中',
      'tier.high': '高',
      'tier.xhigh': '极高',
      'tier.max': 'Max',
      'tier.ultra': 'Ultra',
      'tier.ultracode': 'Ultracode',
      'tier.enabled': '开',
    };

    const DICT_EN = {
      'menu.aria': 'Choose model and thinking effort',
      'trigger.aria': '{model} · {effort}',
      'trigger.plain': '{model}',
      'trigger.choose': 'Choose model',
      'provider.account': 'DeepSeek account',
      'search.placeholder': 'Search models…',
      'search.label': 'Search models',
      'models.label': 'Models',
      'status.loading': 'Loading models…',
      'empty.models': 'No models available',
      'empty.search': 'No matching models',
      'error.load': 'Could not load models: {message}',
      'error.action': 'Action failed: {message}',
      'error.sessionInUse': 'This model is in use by the current session; try again later.',
      'retry': 'Retry',
      'effort.section': 'Thinking effort',
      'effort.auto': 'Auto',
      'tier.none': 'Default',
      'tier.off': 'Off',
      'tier.minimal': 'Minimal',
      'tier.low': 'Low',
      'tier.medium': 'Medium',
      'tier.high': 'High',
      'tier.xhigh': 'XHigh',
      'tier.max': 'Max',
      'tier.ultra': 'Ultra',
      'tier.ultracode': 'Ultracode',
      'tier.enabled': 'On',
    };

    const DICT = { zh: DICT_ZH, en: DICT_EN };

    function fallbackT(key, params) {
      let text;
      if (translate) {
        try {
          text = translate(key, params);
        } catch (error) {
          text = undefined;
        }
      }
      if (text === undefined || text === null || text === key) {
        const lang = typeof document !== 'undefined' && document.documentElement
          ? String(document.documentElement.lang || '').toLowerCase()
          : '';
        const flat = lang.indexOf('en') === 0 ? DICT_EN : DICT_ZH;
        text = flat[key] !== undefined ? flat[key] : key;
        if (params) {
          text = String(text).replace(/\{(\w+)\}/g, (match, name) => (
            params[name] === undefined ? match : String(params[name])
          ));
        }
      }
      return text;
    }

    function cx() {
      return Array.prototype.slice.call(arguments).filter(Boolean).join(' ');
    }

    const TIER_META = {
      none: { labelKey: 'tier.none', color: '#8e8e93' },
      off: { labelKey: 'tier.off', color: '#8e8e93' },
      minimal: { labelKey: 'tier.minimal', color: '#4ade80' },
      low: { labelKey: 'tier.low', color: '#4ade80' },
      medium: { labelKey: 'tier.medium', color: '#facc15' },
      high: { labelKey: 'tier.high', color: '#fb923c' },
      xhigh: { labelKey: 'tier.xhigh', color: '#f87171' },
      max: { labelKey: 'tier.max', color: '#c084fc' },
      ultra: { labelKey: 'tier.ultra', color: '#d946ef' },
      ultracode: { labelKey: 'tier.ultracode', color: '#d946ef' },
      enabled: { labelKey: 'tier.enabled', color: '#60a5fa' },
    };

    const TIER_ALIAS = {
      'none': 'none',
      'off': 'off',
      'disabled': 'off',
      'false': 'off',
      'no-thinking': 'off',
      'minimal': 'minimal',
      'min': 'minimal',
      'low': 'low',
      'light': 'low',
      'medium': 'medium',
      'med': 'medium',
      'mid': 'medium',
      'high': 'high',
      'xhigh': 'xhigh',
      'x-high': 'xhigh',
      'extra-high': 'xhigh',
      'extra_high': 'xhigh',
      'very-high': 'xhigh',
      'max': 'max',
      'maximum': 'max',
      'highest': 'max',
      'ultra': 'ultra',
      'ultracode': 'ultracode',
      'ultra-code': 'ultracode',
      'enabled': 'enabled',
      'true': 'enabled',
      'on': 'enabled',
    };

    function normalizeTierId(value) {
      const raw = String(value === undefined || value === null ? '' : value)
        .trim().toLowerCase().replace(/[\s_]+/g, '-');
      return TIER_ALIAS[raw] || raw;
    }

    function createStopChoice(effort, index) {
      const raw = effort && effort.id !== undefined && effort.id !== null
        ? String(effort.id).trim()
        : '';
      const tierId = normalizeTierId(raw);
      const meta = TIER_META[tierId];
      const hostName = effort && effort.name !== undefined && effort.name !== null
        ? String(effort.name).trim()
        : '';
      return {
        key: 'stop:' + (raw || 'level-' + (index + 1)),
        effort: raw || undefined,
        auto: false,
        tierId: tierId || undefined,
        label: meta ? undefined : (hostName || raw || 'level-' + (index + 1)),
        labelKey: meta ? meta.labelKey : undefined,
        color: meta ? meta.color : undefined,
      };
    }

    function splitEfforts(model) {
      const reasoning = model && model.reasoning;
      if (!reasoning || typeof reasoning !== 'object') {
        return { stops: [], auto: null, defaultEffort: undefined };
      }
      const listed = Array.isArray(reasoning.efforts) ? reasoning.efforts : [];
      let explicitAuto = null;
      const stops = [];
      for (const effort of listed) {
        if (effort === null || effort === undefined || effort.id === undefined || effort.id === null) continue;
        if (AUTO_IDS.has(normalizeTierId(effort.id))) {
          if (explicitAuto === null) explicitAuto = effort;
          continue;
        }
        stops.push(createStopChoice(effort, stops.length));
      }
      const defaultEffort = reasoning.defaultEffort;
      const defaultNorm = defaultEffort === undefined || defaultEffort === null
        ? ''
        : normalizeTierId(defaultEffort);
      const wantsAuto = explicitAuto !== null || defaultEffort === undefined ||
        (defaultNorm !== '' && AUTO_IDS.has(defaultNorm));
      if (stops.length === 0 && defaultNorm !== '' && !AUTO_IDS.has(defaultNorm)) {
        stops.push(createStopChoice({ id: defaultEffort }, 0));
      }
      return {
        stops,
        auto: wantsAuto ? {
          key: AUTO_KEY,
          effort: explicitAuto !== null ? explicitAuto.id : undefined,
          auto: true,
          tierId: 'auto',
          labelKey: 'effort.auto',
          color: '#82749f',
        } : null,
        defaultEffort,
      };
    }

    function findChoice(split, key) {
      if (!split || key === null || key === undefined) return null;
      if (split.auto && key === AUTO_KEY) return split.auto;
      for (const stop of split.stops) {
        if (stop.key === key) return stop;
      }
      return null;
    }

    function activeKeyFor(model, current, split) {
      const reasoning = model && model.reasoning;
      const matchStop = (value) => {
        const raw = String(value);
        const exact = split.stops.find((stop) => stop.effort !== undefined && String(stop.effort) === raw);
        if (exact) return exact.key;
        const tier = normalizeTierId(value);
        const byTier = split.stops.find((stop) => stop.tierId !== undefined && stop.tierId === tier);
        return byTier ? byTier.key : null;
      };
      if (current && current.reasoningEffort !== undefined && current.reasoningEffort !== null) {
        const tier = normalizeTierId(current.reasoningEffort);
        if (AUTO_IDS.has(tier) && split.auto) return AUTO_KEY;
        const key = matchStop(current.reasoningEffort);
        if (key !== null) return key;
      }
      if (reasoning && reasoning.defaultEffort !== undefined && reasoning.defaultEffort !== null) {
        const tier = normalizeTierId(reasoning.defaultEffort);
        if (AUTO_IDS.has(tier) && split.auto) return AUTO_KEY;
        const key = matchStop(reasoning.defaultEffort);
        if (key !== null) return key;
      }
      if (split.auto) return AUTO_KEY;
      return split.stops.length > 0 ? split.stops[0].key : null;
    }

    function choiceLabel(choice, t) {
      if (!choice) return '';
      if (choice.labelKey) return t(choice.labelKey);
      if (choice.label) return String(choice.label);
      if (choice.effort !== undefined && choice.effort !== null) return String(choice.effort);
      return '';
    }

    function isExtremeTier(tierId) {
      return tierId === 'ultra' || tierId === 'ultracode';
    }

    function choiceTone(choice) {
      if (!choice) return 'neutral';
      if (choice.auto) return 'auto';
      const tier = choice.tierId;
      if (tier === 'off' || tier === 'none') return 'off';
      return 'tier';
    }

    function choiceColor(choice) {
      if (!choice || !choice.color) return '#8e8e93';
      return choice.color;
    }

    function choiceLevel(choice, stops) {
      if (!choice || choice.auto) return 0;
      const index = stops.findIndex((stop) => stop.key === choice.key);
      if (index < 0) return 0;
      return stops.length === 1 ? 0.5 : index / (stops.length - 1);
    }

    function signalCountFor(choice, stops) {
      if (!choice) return 0;
      if (choice.auto) return 1;
      const tier = choice.tierId;
      if (!tier) return 0;
      if (tier === 'off' || tier === 'none') return 1;
      if (isExtremeTier(tier)) return 4;
      if (stops.length <= 1) return 1;
      const index = stops.findIndex((stop) => stop.key === choice.key);
      if (index < 0) return 0;
      return 1 + Math.round(index / (stops.length - 1) * 3);
    }

    function toneInkStyle(color) {
      return {
        background: 'light-dark(color-mix(in srgb, ' + color + ' 15%, transparent), color-mix(in srgb, ' + color + ' 22%, transparent))',
        color: 'light-dark(color-mix(in srgb, ' + color + ' 78%, #000), color-mix(in srgb, ' + color + ' 65%, #fff))',
      };
    }

    function modelLabelOf(model) {
      if (!model) return '';
      const name = model.name;
      if (name !== undefined && name !== null && name !== '') return String(name);
      if (model.id === undefined || model.id === null) return '';
      return String(model.id);
    }

    function providerLabel(group, t) {
      const name = group ? group.name : undefined;
      if (name !== undefined && name !== null && name !== '') return String(name);
      if (group && group.id === 'deepseek-account') return t('provider.account');
      return group && group.id !== undefined ? String(group.id) : t('trigger.choose');
    }

    function providerRank(group) {
      if (!group) return 90;
      switch (String(group.id)) {
        case 'deepseek-account': return 0;
        case 'openai': return 1;
        case 'anthropic': return 2;
        case 'google': return 3;
        case 'xai': return 4;
        case 'openrouter': return 10;
        default: return 50;
      }
    }

    function orderGroups(groups) {
      return groups
        .map((group, index) => ({ group, index }))
        .sort((a, b) => providerRank(a.group) - providerRank(b.group) || a.index - b.index);
    }

    function rawErrorMessage(error) {
      if (error === undefined || error === null) return 'Unknown error';
      if (typeof error === 'string') return error;
      if (error instanceof Error) return error.message || String(error);
      if (typeof error.message === 'string' && error.message !== '') return error.message;
      const parts = [error.code, error.detail]
        .filter((part) => part !== undefined && part !== null && part !== '');
      if (parts.length > 0) return parts.join(': ');
      try {
        return JSON.stringify(error);
      } catch (stringifyError) {
        return String(error);
      }
    }

    function errorMessage(error, t, kind) {
      if (error && typeof error === 'object' && error.code !== undefined &&
        String(error.code) === 'session/writer-held') {
        return t('error.sessionInUse');
      }
      return t(kind === 'load' ? 'error.load' : 'error.action', { message: rawErrorMessage(error) });
    }

    function detentPosition(fraction, width, stops) {
      const interval = width / (stops - 1);
      const center = Math.round(fraction * (stops - 1)) / (stops - 1);
      const distance = (fraction - center) * width;
      const radius = Math.min(12, interval * 0.28);
      const hold = Math.min(3.5, radius * 0.38);
      if (Math.abs(distance) >= radius) return fraction;
      if (Math.abs(distance) <= hold) return center;
      const t = (Math.abs(distance) - hold) / (radius - hold);
      return center + (fraction - center) * t * t * (3 - 2 * t);
    }

    // White-box test export (zero cost in production: only attached when the
    // test harness opts in via `globalThis.__DSH_CODEX_TEST__ === true`).
    if (typeof globalThis !== 'undefined' && globalThis.__DSH_CODEX_TEST__ === true) {
      globalThis.__dshCodexModelPickerForTests = {
        ID, NS, SLOT, ORDER, PRIORITY, AUTO_KEY, AUTO_IDS,
        DICT, TIER_META, TIER_ALIAS,
        normalizeTierId, createStopChoice, splitEfforts, findChoice, activeKeyFor,
        choiceLabel, isExtremeTier, choiceTone, choiceColor, choiceLevel,
        signalCountFor, modelLabelOf, providerLabel, providerRank, orderGroups,
        rawErrorMessage, errorMessage, detentPosition, fallbackT,
      };
    }

    function SearchIcon(props) {
      return h('svg', {
        className: props.className,
        viewBox: '0 0 24 24',
        width: 14,
        height: 14,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.9,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
      }, [
        h('circle', { key: 'circle', cx: 11, cy: 11, r: 7 }),
        h('path', { key: 'handle', d: 'M16.5 16.5 21 21' }),
      ]);
    }

    function SignalBars(props) {
      const lit = Math.max(0, Math.min(4, Number(props.lit) || 0));
      if (lit <= 0) return null;
      return h('span', {
        className: 'cx-signal',
        style: { color: props.color },
        'aria-hidden': 'true',
      }, [0, 1, 2, 3].map((index) => h('i', {
        key: index,
        'data-lit': index < lit ? 'true' : undefined,
      })));
    }

    const CSS_TEXT = `
.cx-root,
.cx-pop {
  --cx-fg: var(--dsw-alias-label-primary, light-dark(#232327, #f4f3f5));
  --cx-muted: var(--dsw-alias-label-secondary, light-dark(#5d5c64, #c9c7ce));
  --cx-faint: var(--dsw-alias-label-tertiary, light-dark(#7a7982, #a9a7b0));
  --cx-hover: var(--dsw-alias-interactive-bg-hover, light-dark(rgba(0, 0, 0, .05), rgba(255, 255, 255, .07)));
  --cx-selected: light-dark(rgba(0, 0, 0, .08), rgba(255, 255, 255, .14));
  --cx-line: color-mix(in srgb, var(--cx-fg) 9%, transparent);
  --cx-soft: color-mix(in srgb, var(--cx-fg) 3.5%, transparent);
  --cx-track: light-dark(rgba(0, 0, 0, .06), rgba(0, 0, 0, .35));
  --cx-dot: light-dark(rgba(58, 57, 66, .65), rgba(255, 255, 255, .55));
  --cx-focus: var(--dsw-focus-ring-color, light-dark(#406da7, #9dc9ff));
  --cx-rainbow: repeating-linear-gradient(90deg, #5eead4 0%, #60a5fa 7%, #a78bfa 14%, #f472b6 21%, #fb923c 29%, #facc15 36%, #4ade80 43%, #5eead4 50%);
  --cx-wave: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 28' preserveAspectRatio='none'%3E%3Cpath d='M0 12 C18 12 22 20 40 16 S64 8 80 9 S108 5 126 3 S148 2 160 1 L160 28 L0 28 Z'/%3E%3C/svg%3E");
  --cx-snap: 200ms cubic-bezier(.2, .86, .28, 1.12);
}
.cx-root {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-width: 0;
  flex: 0 0 auto;
  font: inherit;
  color: var(--cx-fg);
}
.cx-root, .cx-root *, .cx-pop, .cx-pop * { box-sizing: border-box; }
.cx-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: min(300px, 50vw);
  height: 28px;
  margin: 0;
  padding: 0 7px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--cx-fg);
  font: inherit;
  font-size: 12.5px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color .14s ease;
}
.cx-trigger:hover:not(:disabled) { background: var(--cx-hover); }
.cx-trigger:disabled { opacity: .5; cursor: default; }
.cx-trigger-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 500;
}
.cx-trigger-badge {
  flex: 0 0 auto;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  line-height: 14px;
  white-space: nowrap;
}
.cx-chevron { flex: 0 0 auto; color: var(--cx-muted); transition: transform .16s ease; }
.cx-chevron-open { transform: rotate(180deg); }
.cx-trigger-dot { flex: 0 0 auto; }
.cx-signal {
  display: inline-grid;
  grid-template-columns: repeat(4, 3px);
  column-gap: 1px;
  align-items: end;
  flex: 0 0 auto;
  height: 12px;
  overflow: hidden;
}
.cx-signal i {
  display: block;
  border-radius: 1px;
  background: currentColor;
  opacity: .22;
  transform: scaleY(.84);
}
.cx-signal i[data-lit="true"] { opacity: 1; transform: scaleY(1); }
.cx-signal i:nth-child(1) { height: 4px; }
.cx-signal i:nth-child(2) { height: 6.5px; }
.cx-signal i:nth-child(3) { height: 9px; }
.cx-signal i:nth-child(4) { height: 11.5px; }
.cx-pop.cx-pop {
  position: fixed;
  z-index: 1100;
  display: flex;
  flex-direction: column;
  width: 344px;
  max-width: calc(100vw - 16px);
  padding: 8px;
  overflow: hidden;
  max-height: calc(100vh - 16px);
  border-radius: 16px;
  color: var(--cx-fg);
  font: inherit;
  box-shadow: 0 12px 40px light-dark(rgb(0 0 0 / 16%), rgb(0 0 0 / 45%));
  outline: none;
}
.cx-search {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 32px;
  padding: 0 10px;
  border-radius: 12px;
  background: var(--cx-track);
  color: var(--cx-muted);
}
.cx-search-icon { flex: 0 0 auto; }
.cx-search-input {
  flex: 1 1 auto;
  min-width: 0;
  height: 32px;
  margin: 0;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--cx-fg);
  font: inherit;
  font-size: 13px;
  line-height: 1;
}
.cx-search-input::placeholder { color: var(--cx-faint); }
.cx-search-input::-webkit-search-cancel-button { display: none; }
.cx-list {
  flex: 1 1 auto;
  min-height: 0;
  max-height: min(264px, 42vh);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 2px 0 4px;
  scrollbar-width: thin;
}
.cx-group {
  display: flex;
  align-items: center;
  gap: 3px;
  width: calc(100% - 14px);
  margin: 8px 7px 3px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--cx-muted);
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
}
.cx-group:hover { color: var(--cx-fg); }
.cx-group:focus-visible { outline: 2px solid var(--cx-focus); outline-offset: 1px; border-radius: 4px; }
.cx-group-chevron { flex: 0 0 auto; transition: transform .14s ease; }
.cx-group-chevron-collapsed { transform: rotate(-90deg); }
.cx-group-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cx-options { display: flex; flex-direction: column; gap: 1px; }
.cx-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: 32px;
  margin: 0;
  padding: 0 10px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--cx-fg);
  font: inherit;
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.2;
  text-align: left;
  cursor: pointer;
  transition: background-color 110ms ease-out;
}
.cx-row:hover:not([aria-disabled="true"]) { background: var(--cx-hover); }
.cx-row[aria-selected="true"] { background: var(--cx-selected); font-weight: 600; }
.cx-row[aria-disabled="true"] { opacity: .55; cursor: default; }
.cx-row-name {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cx-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 16px;
  width: 16px;
  height: 16px;
}
.cx-status { padding: 9px 9px; color: var(--cx-muted); font-size: 12px; line-height: 17px; }
.cx-notice {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 2px 1px 3px;
  padding: 6px 8px;
  border-radius: 8px;
  background: var(--cx-soft);
  font-size: 11.5px;
  line-height: 16px;
}
.cx-notice-text {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  overflow-wrap: anywhere;
}
.cx-notice-title { font-weight: 500; }
.cx-notice-detail { color: var(--cx-muted); font-size: 11px; }
.cx-retry {
  flex: 0 0 auto;
  padding: 1px 7px;
  border: 0;
  border-radius: 6px;
  background: var(--cx-hover);
  color: var(--cx-fg);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.cx-effort {
  flex: 0 0 auto;
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid var(--cx-line);
}
.cx-effort-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.cx-effort-title { font-size: 12px; font-weight: 600; color: var(--cx-muted); }
.cx-badge {
  padding: 1px 8px;
  border-radius: 99px;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 16px;
  white-space: nowrap;
}
.cx-pill {
  display: inline-flex;
  align-items: center;
  height: 22px;
  margin: 6px 0 0;
  padding: 0 10px;
  border: 0;
  border-radius: 99px;
  background: var(--cx-selected);
  color: var(--cx-fg);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
}
.cx-pill[aria-pressed="true"] { box-shadow: inset 0 0 0 1px var(--cx-muted); }
.cx-pill:disabled { opacity: .55; cursor: default; }
.cx-slider {
  --cx-first-stop: 46px;
  position: relative;
  margin-top: 6px;
  min-width: 0;
  font: inherit;
}
.cx-track {
  position: relative;
  width: 100%;
  height: 34px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 17px;
  background: var(--cx-track);
  overflow: hidden;
  touch-action: none;
  cursor: pointer;
  user-select: none;
  outline: none;
  box-shadow: inset 0 1px 2px rgb(0 0 0 / 12%);
}
.cx-track:focus-visible, .cx-pill:focus-visible { outline: 2px solid var(--cx-focus); outline-offset: 2px; }
.cx-track[aria-disabled="true"] { opacity: .55; cursor: default; }
.cx-rail { position: absolute; inset: 0 21px 0 var(--cx-first-stop); pointer-events: none; }
.cx-rail::before {
  content: '';
  position: absolute;
  left: -2px;
  right: -2px;
  top: 50%;
  height: 4px;
  transform: translateY(-50%);
  background: radial-gradient(circle at 2px center, var(--cx-dot) 1.8px, transparent 2.1px) left center / calc((100% - 4px) / (var(--cx-stops) - 1)) 4px repeat-x;
  opacity: .56;
}
.cx-fill {
  position: absolute;
  left: calc(7px - var(--cx-first-stop));
  top: 50%;
  transform: translateY(-50%);
  width: calc(var(--cx-thumb) + var(--cx-first-stop) - 7px);
  height: 28px;
  transition: width var(--cx-snap);
}
.cx-fill::before {
  content: '';
  position: absolute;
  inset: 30% 0;
  background-image: var(--cx-rainbow);
  background-size: 200% 100%;
  filter: blur(6px);
  opacity: .35;
  animation: cx-flow 6s linear infinite;
}
.cx-spectrum {
  position: absolute;
  inset: 0;
  z-index: 1;
  filter: saturate(.82);
  background-image: var(--cx-rainbow);
  background-size: 200% 100%;
  animation: cx-flow 6s linear infinite;
  mask-image: radial-gradient(circle, black 1.8px, transparent 2.1px) left center / 4px 4px repeat-x, var(--cx-wave);
  mask-size: 4px 4px, 100% 100%;
  mask-repeat: repeat-x, no-repeat;
  mask-composite: intersect;
}
@keyframes cx-flow {
  from { background-position: 0% 50%; }
  to { background-position: 100% 50%; }
}
.cx-thumb {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  position: absolute;
  top: 2px;
  left: var(--cx-thumb);
  width: 30px;
  height: 30px;
  border-radius: 11px;
  transform: translateX(-50%);
  background: light-dark(#fff, #e7e6e9);
  color: #64636a;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 45%), 0 1px 4px rgb(0 0 0 / 30%);
  transition: left var(--cx-snap), transform var(--cx-snap);
  pointer-events: none;
}
.cx-thumb i { width: 3px; height: 3px; border-radius: 50%; background: currentColor; }
.cx-slider[data-pending="true"] .cx-thumb i { animation: cx-wait 840ms ease-in-out infinite both; }
.cx-slider[data-pending="true"] .cx-thumb i:nth-child(2) { animation-delay: 100ms; }
.cx-slider[data-pending="true"] .cx-thumb i:nth-child(3) { animation-delay: 200ms; }
@keyframes cx-wait {
  0%, 75%, 100% { opacity: .4; }
  35% { opacity: 1; }
}
.cx-slider[data-dragging="true"] .cx-thumb { transform: translateX(-50%) scale(1.1, .94); }
.cx-slider[data-dragging="true"] .cx-fill { transition: none; }
.cx-slider[data-neutral="true"] .cx-thumb {
  background: transparent;
  box-shadow: inset 0 0 0 2px var(--cx-muted);
  color: var(--cx-muted);
}
.cx-slider[data-neutral="true"] .cx-fill { visibility: hidden; }
.cx-slider[data-extreme="true"] .cx-thumb {
  background: color-mix(in srgb, light-dark(#fff, #e7e6e9) 86%, var(--cx-tone));
}
.cx-trigger:focus-visible,
.cx-row:focus-visible,
.cx-retry:focus-visible,
.cx-search-input:focus-visible {
  outline: 2px solid var(--cx-focus);
  outline-offset: 1px;
}
@media (prefers-reduced-motion: reduce) {
  .cx-trigger, .cx-chevron, .cx-row { transition: none; }
  .cx-fill::before, .cx-spectrum, .cx-thumb i { animation: none; }
  .cx-slider[data-dragging="true"] .cx-thumb { transform: translateX(-50%); }
}
@media (max-width: 480px) {
  .cx-trigger { max-width: min(200px, 45vw); }
  .cx-trigger-badge { display: none; }
  .cx-pop.cx-pop { width: calc(100vw - 16px); max-width: calc(100vw - 16px); }
  .cx-row { font-size: 13px; }
}
`;

    function injectStyle() {
      if (typeof document === 'undefined' || !document.head) return null;
      let style = document.querySelector('style[data-plugin="' + ID + '"]');
      if (!style) {
        style = document.createElement('style');
        style.setAttribute('data-plugin', ID);
        document.head.appendChild(style);
      }
      style.textContent = CSS_TEXT;
      return style;
    }

    function CodexModelSelect(props) {
      if (!props.available || !props.directory) return null;
      return h(ModelPicker, props);
    }

    function ModelPicker(props) {
      const t = typeof props.t === 'function' ? props.t : fallbackT;
      const directory = props.directory;
      const subscribe = useCallback((listener) => directory.subscribe(listener), [directory]);
      const getSnapshot = useCallback(() => directory.getSnapshot(), [directory]);
      const state = useSyncExternalStore(subscribe, getSnapshot) || {};
      const locked = Boolean(props.locked);
      const loading = state.status === 'loading';

      const rootRef = useRef(null);
      const triggerRef = useRef(null);
      const menuRef = useRef(null);
      const searchRef = useRef(null);
      const listRef = useRef(null);
      const trackRef = useRef(null);
      const railRef = useRef(null);
      const inFlightRef = useRef(false);
      const loadRef = useRef(null);
      const previewKeyRef = useRef(null);
      const pointerRef = useRef(undefined);
      const railBoundsRef = useRef(null);
      const keyTimerRef = useRef(null);

      const [open, setOpen] = useState(false);
      const [query, setQuery] = useState('');
      const [inFlight, setInFlight] = useState(false);
      const [pending, setPending] = useState(false);
      const [dragging, setDragging] = useState(false);
      const [previewKey, setPreviewKey] = useState(null);
      const [dragFraction, setDragFraction] = useState(null);
      const [collapsed, setCollapsed] = useState(() => ({}));
      const [lastAction, setLastAction] = useState('load');
      const [actionError, setActionError] = useState(null);
      const [menuPos, setMenuPos] = useState({ left: 0, top: 0, ready: false });
      // `ModelDirectory.select` keeps its `pending` marker when the RPC rejects,
      // so track our own in-flight selection instead of trusting `state.pending`.
      const busy = inFlight;

      const menuId = useId();
      const rawGroups = Array.isArray(state.groups) ? state.groups : [];
      const availableGroups = orderGroups(rawGroups.filter((group) => (
        group && Array.isArray(group.models) && group.models.length > 0
      ))).map((entry) => entry.group);
      const failures = Array.isArray(state.failures) ? state.failures : [];
      const current = state.current;
      let currentModel = null;
      if (current && availableGroups.length > 0) {
        const group = availableGroups.find((candidate) => (
          String(candidate.id) === String(current.provider)
        ));
        if (group) {
          currentModel = group.models.find((candidate) => (
            String(candidate.id) === String(current.model)
          )) || null;
        }
      }
      const currentProvider = current && current.provider !== undefined ? String(current.provider) : undefined;
      const currentModelId = current && current.model !== undefined ? String(current.model) : undefined;
      const currentKey = current ? currentProvider + '\u0000' + currentModelId : null;
      const currentLabel = currentModel ? modelLabelOf(currentModel) : (currentModelId || '');
      const split = splitEfforts(currentModel);
      const splitSignature = (currentModel ? String(currentModel.id) : '') + '|' +
        split.stops.map((stop) => stop.key).join(',');
      const activeKey = current ? activeKeyFor(currentModel, current, split) : null;
      const activeChoice = current ? findChoice(split, activeKey) : null;
      let effortLabel;
      if (activeChoice) {
        effortLabel = choiceLabel(activeChoice, t);
      } else if (current && current.reasoningEffort !== undefined && current.reasoningEffort !== null) {
        effortLabel = String(current.reasoningEffort);
      }
      const modelLabel = currentLabel || t('trigger.choose');
      const ariaLabel = effortLabel
        ? t('trigger.aria', { model: modelLabel, effort: effortLabel })
        : t('trigger.plain', { model: modelLabel });

      const needle = query.trim().toLowerCase();
      const searching = needle.length > 0;
      const grouped = [];
      for (const group of availableGroups) {
        const matched = [];
        for (const model of group.models) {
          if (!model || typeof model !== 'object') continue;
          if (searching) {
            const hay = (
              modelLabelOf(model) + ' ' +
              String(model.id === undefined || model.id === null ? '' : model.id) + ' ' +
              providerLabel(group, t)
            ).toLowerCase();
            if (hay.indexOf(needle) < 0) continue;
          }
          matched.push(model);
        }
        if (matched.length > 0 || !searching) {
          grouped.push({ group, models: matched });
        }
      }
      const rowCount = grouped.reduce((sum, entry) => sum + entry.models.length, 0);

      const close = useCallback((restoreFocus) => {
        setOpen(false);
        setQuery('');
        setActionError(null);
        setCollapsed({});
        setDragging(false);
        setDragFraction(null);
        setPreviewKey(null);
        previewKeyRef.current = null;
        pointerRef.current = undefined;
        railBoundsRef.current = null;
        if (restoreFocus) {
          const trigger = triggerRef.current;
          if (trigger) {
            try {
              trigger.focus();
            } catch (error) {
              // Ignore focus failures on detached elements.
            }
          }
        }
      }, []);

      const cancelPreview = () => {
        if (keyTimerRef.current !== null) {
          clearTimeout(keyTimerRef.current);
          keyTimerRef.current = null;
        }
        pointerRef.current = undefined;
        railBoundsRef.current = null;
        setDragging(false);
        setDragFraction(null);
        previewKeyRef.current = null;
        setPreviewKey(null);
      };

      const openMenu = () => {
        setMenuPos((previous) => ({ ...previous, ready: false }));
        setQuery('');
        setActionError(null);
        setLastAction('load');
        cancelPreview();
        setOpen(true);
      };

      const load = () => {
        setLastAction('load');
        setActionError(null);
        let pendingLoad;
        try {
          pendingLoad = typeof props.load === 'function' ? props.load() : undefined;
        } catch (error) {
          setActionError(errorMessage(error, t, 'load'));
          return;
        }
        if (pendingLoad && typeof pendingLoad.catch === 'function') {
          pendingLoad.catch((error) => {
            setActionError(errorMessage(error, t, 'load'));
          });
        }
      };
      loadRef.current = load;

      const runSelection = (selection, onSettled) => {
        if (typeof props.select !== 'function' || inFlightRef.current) return;
        inFlightRef.current = true;
        setInFlight(true);
        setLastAction('select');
        setActionError(null);
        const settle = (error) => {
          inFlightRef.current = false;
          setInFlight(false);
          setPending(false);
          setPreviewKey(null);
          previewKeyRef.current = null;
          if (error !== undefined) setActionError(errorMessage(error, t, 'action'));
          if (typeof onSettled === 'function') onSettled();
        };
        let pendingSelect;
        try {
          pendingSelect = props.select(selection);
        } catch (error) {
          settle(error);
          return;
        }
        if (!pendingSelect || typeof pendingSelect.then !== 'function') {
          settle();
          return;
        }
        pendingSelect.then((result) => {
          settle(result && result.ok === false
            ? (result.error !== undefined ? result.error : result)
            : undefined);
        }, settle);
      };

      const commitChoice = (key) => {
        if (keyTimerRef.current !== null) {
          clearTimeout(keyTimerRef.current);
          keyTimerRef.current = null;
        }
        if (locked || busy || inFlightRef.current) return;
        if (!current || !currentModel) return;
        if (key === null || key === undefined) return;
        const choice = findChoice(split, key);
        if (!choice) return;
        if (key === activeKey) {
          cancelPreview();
          return;
        }
        const selection = { provider: current.provider, model: current.model };
        if (choice.effort !== undefined) selection.reasoningEffort = choice.effort;
        setPending(true);
        runSelection(selection);
      };

      const chooseModel = (group, model) => {
        if (locked || busy || inFlightRef.current) return;
        if (typeof props.select !== 'function') return;
        if (String(group.id) === currentProvider && String(model.id) === currentModelId) return;
        const selection = { provider: group.id, model: model.id };
        const defaultEffort = model.reasoning ? model.reasoning.defaultEffort : undefined;
        if (defaultEffort !== undefined && defaultEffort !== null) selection.reasoningEffort = defaultEffort;
        runSelection(selection);
      };

      const place = () => {
        const root = rootRef.current;
        const menu = menuRef.current;
        if (!root || !menu) return;
        const rect = root.getBoundingClientRect();
        const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 0;
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
        const margin = 12;
        const gap = 8;
        const menuRect = menu.getBoundingClientRect();
        const width = Math.min(menuRect.width || FALLBACK_WIDTH, Math.max(0, viewportWidth - margin * 2));
        const height = menuRect.height || 0;
        let left = rect.right - width;
        left = Math.min(left, viewportWidth - margin - width);
        left = Math.max(margin, left);
        let top = rect.top - height - gap;
        if (top < margin) {
          const below = rect.bottom + gap;
          top = below + height <= viewportHeight - margin
            ? below
            : Math.max(margin, Math.min(viewportHeight - margin - height, top));
        }
        const nextLeft = Math.round(left);
        const nextTop = Math.round(top);
        setMenuPos((previous) => (
          previous.ready && previous.left === nextLeft && previous.top === nextTop
            ? previous
            : { left: nextLeft, top: nextTop, ready: true }
        ));
      };

      useLayoutEffect(() => {
        if (!open) return undefined;
        place();
        const menu = menuRef.current;
        let observer = null;
        if (typeof ResizeObserver === 'function' && menu) {
          observer = new ResizeObserver(() => place());
          observer.observe(menu);
        }
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, true);
        return () => {
          if (observer) observer.disconnect();
          window.removeEventListener('resize', place);
          window.removeEventListener('scroll', place, true);
        };
      }, [open]);

      useEffect(() => {
        if (!open) return undefined;
        const onPointerDown = (event) => {
          const target = event.target;
          const root = rootRef.current;
          const menu = menuRef.current;
          if (root && target instanceof Node && root.contains(target)) return;
          if (menu && target instanceof Node && menu.contains(target)) return;
          close(false);
        };
        const onFocusIn = (event) => {
          const target = event.target;
          const root = rootRef.current;
          const menu = menuRef.current;
          if (root && target instanceof Node && root.contains(target)) return;
          if (menu && target instanceof Node && menu.contains(target)) return;
          close(false);
        };
        document.addEventListener('pointerdown', onPointerDown, true);
        document.addEventListener('focusin', onFocusIn, true);
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true);
          document.removeEventListener('focusin', onFocusIn, true);
        };
      }, [open, close]);

      useEffect(() => {
        if (!open) return undefined;
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return;
          if (event.isComposing || event.keyCode === 229) return;
          const track = trackRef.current;
          if (previewKeyRef.current !== null && track &&
            event.target instanceof Node && track.contains(event.target)) {
            // Let the slider cancel its preview; a second Esc closes the menu.
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          close(true);
        };
        document.addEventListener('keydown', onKeyDown, true);
        return () => document.removeEventListener('keydown', onKeyDown, true);
      }, [open, close]);

      useEffect(() => {
        if (!open) return undefined;
        const onBlur = () => cancelPreview();
        window.addEventListener('blur', onBlur);
        return () => window.removeEventListener('blur', onBlur);
      }, [open]);

      useEffect(() => {
        if (!open || !menuPos.ready) return;
        const search = searchRef.current;
        if (!search) return;
        try {
          search.focus({ preventScroll: true });
        } catch (error) {
          search.focus();
        }
        if (typeof search.setSelectionRange === 'function' && typeof search.value === 'string') {
          try {
            search.setSelectionRange(search.value.length, search.value.length);
          } catch (error) {
            // Some input states (e.g. email) disallow selection ranges.
          }
        }
      }, [open, menuPos.ready]);

      useEffect(() => {
        if (!open || !menuPos.ready) return;
        const menu = menuRef.current;
        if (!menu) return;
        const target = menu.querySelector('[data-active-row="true"]');
        if (target && typeof target.scrollIntoView === 'function') {
          try {
            target.scrollIntoView({ block: 'nearest' });
          } catch (error) {
            // Ignore scroll failures.
          }
        }
      }, [open, menuPos.ready, loading, currentKey]);

      useEffect(() => {
        if (open && locked) close(false);
      }, [open, locked, close]);

      useEffect(() => {
        if (!open) return;
        loadRef.current();
      }, [open]);

      useEffect(() => {
        if (!open) return;
        cancelPreview();
        setPending(false);
      }, [open, splitSignature]);

      useEffect(() => () => {
        inFlightRef.current = false;
      }, []);

      // ---------- slider ----------

      const stopCount = split.stops.length;
      const displayChoice = previewKey !== null ? findChoice(split, previewKey) : activeChoice;
      const displayAuto = displayChoice !== null && displayChoice.auto;
      const displayIndex = displayChoice === null || displayAuto
        ? -1
        : split.stops.findIndex((stop) => stop.key === displayChoice.key);
      const stopFraction = displayIndex >= 0 && stopCount > 1
        ? displayIndex / (stopCount - 1)
        : 0;
      const fraction = dragFraction !== null ? dragFraction : stopFraction;
      const thumbLeft = 'calc(' + FIRST_STOP + 'px + ' + fraction + ' * (100% - ' + (FIRST_STOP + LAST_STOP) + 'px))';
      const displayTone = choiceTone(displayChoice);
      const displayColor = choiceColor(displayChoice);
      const displayLevel = displayAuto ? 0.5 : choiceLevel(displayChoice, split.stops);
      const displayLabel = displayChoice ? choiceLabel(displayChoice, t) : '';
      const extreme = displayChoice !== null && !displayChoice.auto &&
        isExtremeTier(displayChoice.tierId);

      const paintPreview = (key, fractionValue) => {
        if (fractionValue !== undefined) setDragFraction(fractionValue);
        if (key !== previewKeyRef.current) {
          previewKeyRef.current = key;
          setPreviewKey(key);
        }
      };

      const railBounds = () => {
        if (railBoundsRef.current) return railBoundsRef.current;
        const rail = railRef.current;
        if (!rail) return null;
        const bounds = rail.getBoundingClientRect();
        railBoundsRef.current = bounds;
        return bounds;
      };

      const fractionAt = (clientX) => {
        const bounds = railBounds();
        if (!bounds || bounds.width <= 0) return null;
        return Math.min(1, Math.max(0, (clientX - bounds.left) / bounds.width));
      };

      const nearestStop = (fractionValue) => {
        const index = Math.round(fractionValue * (stopCount - 1));
        return split.stops[index];
      };

      const followPointer = (event) => {
        const fractionValue = fractionAt(event.clientX);
        if (fractionValue === null) return;
        const stop = nearestStop(fractionValue);
        const display = detentPosition(fractionValue, railBounds().width, stopCount);
        paintPreview(stop.key, display);
      };

      const startDrag = (event) => {
        if (locked || busy || inFlightRef.current || pending) return;
        if (pointerRef.current !== undefined || event.button !== 0) return;
        event.preventDefault();
        try {
          event.currentTarget.focus({ preventScroll: true });
        } catch (error) {
          event.currentTarget.focus();
        }
        if (keyTimerRef.current !== null) {
          clearTimeout(keyTimerRef.current);
          keyTimerRef.current = null;
        }
        pointerRef.current = event.pointerId;
        railBoundsRef.current = null;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch (error) {
          // Pointer capture can fail on synthetic events.
        }
        setDragging(true);
        followPointer(event);
      };

      const endDrag = (event) => {
        if (pointerRef.current !== event.pointerId) return;
        const fractionValue = fractionAt(event.clientX);
        const target = fractionValue === null ? previewKeyRef.current : nearestStop(fractionValue).key;
        pointerRef.current = undefined;
        railBoundsRef.current = null;
        setDragging(false);
        setDragFraction(null);
        commitChoice(target);
      };

      const cancelDrag = (event) => {
        if (pointerRef.current !== event.pointerId) return;
        pointerRef.current = undefined;
        railBoundsRef.current = null;
        setDragging(false);
        setDragFraction(null);
        previewKeyRef.current = null;
        setPreviewKey(null);
      };

      const sliderKeyIndex = () => {
        if (displayAuto || displayIndex < 0) return -1;
        return displayIndex;
      };

      const onTrackKeyDown = (event) => {
        if (event.key === 'Escape') {
          cancelPreview();
          return;
        }
        if (locked || busy || inFlightRef.current || pending || pointerRef.current !== undefined) return;
        let index = sliderKeyIndex();
        switch (event.key) {
          case 'ArrowLeft':
          case 'ArrowDown':
            index -= 1;
            break;
          case 'ArrowRight':
          case 'ArrowUp':
            index += 1;
            break;
          case 'Home':
            index = 0;
            break;
          case 'End':
            index = stopCount - 1;
            break;
          case 'Enter':
          case ' ':
            event.preventDefault();
            event.stopPropagation();
            commitChoice(previewKeyRef.current);
            return;
          default:
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        index = Math.min(stopCount - 1, Math.max(index, 0));
        const target = split.stops[index];
        paintPreview(target.key, null);
        setDragFraction(null);
        if (keyTimerRef.current !== null) clearTimeout(keyTimerRef.current);
        keyTimerRef.current = setTimeout(() => {
          keyTimerRef.current = null;
          commitChoice(previewKeyRef.current);
        }, 400);
      };

      const onTrackBlur = () => {
        if (pointerRef.current === undefined) cancelPreview();
      };

      // ---------- trigger ----------

      const onTriggerClick = () => {
        if (open) close(false);
        else openMenu();
      };

      const onTriggerKeyDown = (event) => {
        if (open) return;
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        event.preventDefault();
        openMenu();
      };

      const onSearchKeyDown = (event) => {
        if (event.isComposing || event.keyCode === 229) return;
        if (event.key === 'Enter') {
          event.preventDefault();
          if (grouped.length > 0 && grouped[0].models.length > 0) {
            chooseModel(grouped[0].group, grouped[0].models[0]);
          }
          return;
        }
        if (event.key === 'ArrowDown') {
          const list = listRef.current;
          const first = list ? list.querySelector('button[data-model-row="true"]') : null;
          if (first) {
            event.preventDefault();
            first.focus();
          }
        }
      };

      const onRowKeyDown = (event) => {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' &&
          event.key !== 'Home' && event.key !== 'End') return;
        if (event.isComposing || event.keyCode === 229) return;
        const list = listRef.current;
        if (!list) return;
        const buttons = Array.prototype.slice.call(
          list.querySelectorAll('button[data-model-row="true"]'),
        );
        if (buttons.length === 0) return;
        const currentIndex = buttons.indexOf(event.currentTarget);
        let nextIndex = currentIndex;
        if (event.key === 'ArrowDown') nextIndex = Math.min(buttons.length - 1, currentIndex + 1);
        else if (event.key === 'ArrowUp') nextIndex = Math.max(0, currentIndex - 1);
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = buttons.length - 1;
        const next = buttons[nextIndex];
        if (next && next !== event.currentTarget) {
          event.preventDefault();
          next.focus();
        }
      };

      const makeNotice = (key, title, detail, action) => h('div', { key, className: 'cx-notice' }, [
        h('div', { key: 'text', className: 'cx-notice-text' }, detail
          ? [
            h('span', { key: 'title', className: 'cx-notice-title' }, title),
            h('span', { key: 'detail', className: 'cx-notice-detail' }, detail),
          ]
          : h('span', { key: 'title', className: 'cx-notice-title' }, title)),
        action || null,
      ]);

      const signalColor = activeChoice ? choiceColor(activeChoice) : '#8e8e93';
      const signalLit = signalCountFor(activeChoice, split.stops);
      const badgeStyle = activeChoice && activeChoice.auto
        ? toneInkStyle('#82749f')
        : toneInkStyle(signalColor);

      const triggerButton = h('button', {
        ref: triggerRef,
        type: 'button',
        className: 'cx-trigger',
        disabled: locked,
        title: effortLabel ? modelLabel + ' · ' + effortLabel : modelLabel,
        'aria-haspopup': 'dialog',
        'aria-expanded': open ? 'true' : 'false',
        'aria-controls': open ? menuId : undefined,
        'aria-label': ariaLabel,
        onClick: onTriggerClick,
        onKeyDown: onTriggerKeyDown,
      }, [
        signalLit > 0 ? h(SignalBars, { key: 'signal', lit: signalLit, color: signalColor }) : null,
        h('span', { key: 'name', className: 'cx-trigger-name' }, modelLabel),
        effortLabel ? h('span', {
          key: 'badge',
          className: 'cx-trigger-badge',
          style: badgeStyle,
        }, effortLabel) : null,
        busy
          ? h(StateDot, { key: 'busy', className: 'cx-trigger-dot', state: 'ongoing' })
          : h(IconChevronDownOutlineRegular, {
            key: 'chevron',
            className: cx('cx-chevron', open && 'cx-chevron-open'),
            size: 14,
          }),
      ]);

      if (!open) {
        return h(React.Fragment, null,
          h('div', { ref: rootRef, className: 'cx-root' }, triggerButton),
          null);
      }

      const searchRow = h('div', { key: 'search', className: 'cx-search' }, [
        h(SearchIcon, { key: 'icon', className: 'cx-search-icon' }),
        h('input', {
          key: 'input',
          ref: searchRef,
          type: 'search',
          className: 'cx-search-input',
          placeholder: t('search.placeholder'),
          'aria-label': t('search.label'),
          value: query,
          autoComplete: 'off',
          spellCheck: false,
          onChange: (event) => setQuery(event.target.value),
          onKeyDown: onSearchKeyDown,
        }),
      ]);

      const listTop = [];
      const loadError = lastAction === 'load'
        ? (actionError || (state.error ? errorMessage(state.error, t, 'load') : null))
        : null;
      const selectionError = lastAction === 'select' ? actionError : null;
      if (loadError) {
        listTop.push(makeNotice('load-error', loadError, null,
          h('button', {
            key: 'retry',
            type: 'button',
            className: 'cx-retry',
            onClick: () => load(),
          }, t('retry'))));
      }
      if (selectionError) listTop.push(makeNotice('select-error', selectionError));
      failures.forEach((failure, index) => {
        let name = '';
        let message = '';
        if (typeof failure === 'string') {
          message = failure;
        } else if (failure && typeof failure === 'object') {
          name = failure.id === 'deepseek-account'
            ? t('provider.account')
            : (failure.name !== undefined && failure.name !== null ? String(failure.name) : '');
          message = failure.message !== undefined && failure.message !== null
            ? String(failure.message)
            : '';
        }
        listTop.push(makeNotice('failure-' + index, name || t('models.label'), message || null));
      });

      let placeholder = null;
      if (rowCount === 0) {
        if (loading && availableGroups.length === 0) {
          placeholder = h('div', { key: 'loading', className: 'cx-status' }, t('status.loading'));
        } else if (availableGroups.length === 0) {
          if (!loadError) placeholder = h('div', { key: 'empty', className: 'cx-status' }, t('empty.models'));
        } else if (searching) {
          placeholder = h('div', { key: 'empty-search', className: 'cx-status' }, t('empty.search'));
        } else {
          placeholder = h('div', { key: 'empty-filter', className: 'cx-status' }, t('empty.models'));
        }
      }

      const toggleGroup = (groupId) => {
        setCollapsed((previous) => ({ ...previous, [groupId]: !previous[groupId] }));
      };

      const listChildren = [];
      for (const { group, models } of grouped) {
        const groupId = String(group.id);
        const isCollapsed = !searching && Boolean(collapsed[groupId]);
        if (models.length > 0 && !searching) {
          listChildren.push(h('button', {
            key: 'group:' + groupId,
            type: 'button',
            className: 'cx-group',
            'aria-expanded': isCollapsed ? 'false' : 'true',
            onClick: () => toggleGroup(groupId),
          }, [
            h('span', { key: 'name', className: 'cx-group-name' }, providerLabel(group, t)),
            h(IconChevronDownOutlineRegular, {
              key: 'chevron',
              size: 12,
              className: cx('cx-group-chevron', isCollapsed && 'cx-group-chevron-collapsed'),
            }),
          ]));
        }
        if (isCollapsed) continue;
        for (const model of models) {
          const id = String(group.id) + '\u0000' + String(model.id);
          const isActive = id === currentKey;
          listChildren.push(h('button', {
            key: id,
            type: 'button',
            role: 'option',
            'data-model-row': 'true',
            'data-active-row': isActive ? 'true' : undefined,
            'aria-selected': isActive ? 'true' : 'false',
            'aria-disabled': (locked || busy) ? 'true' : undefined,
            className: 'cx-row',
            onClick: () => chooseModel(group, model),
            onKeyDown: onRowKeyDown,
          }, [
            h('span', { key: 'name', className: 'cx-row-name' }, modelLabelOf(model)),
            isActive ? h('span', { key: 'check', className: 'cx-check' },
              h(IconCheckOutlineRegular, { size: 16 })) : null,
          ]));
        }
      }

      const listPane = h('div', {
        key: 'list',
        ref: listRef,
        className: 'cx-list',
      }, [
        ...listTop,
        placeholder,
        listChildren.length > 0 ? h('div', {
          key: 'options',
          className: 'cx-options',
          role: 'listbox',
          'aria-label': t('models.label'),
        }, listChildren) : null,
      ]);

      // ---------- reasoning section ----------

      const showEffortSection = currentModel !== null && (split.auto !== null || stopCount > 0);
      const effortChildren = [];
      if (showEffortSection) {
        effortChildren.push(h('div', { key: 'head', className: 'cx-effort-head' }, [
          h('span', { key: 'title', className: 'cx-effort-title' }, t('effort.section')),
          displayChoice ? h('span', {
            key: 'badge',
            className: 'cx-badge',
            style: displayAuto ? toneInkStyle('#82749f') : toneInkStyle(displayColor),
          }, displayLabel) : null,
        ]));
        if (split.auto) {
          effortChildren.push(h('button', {
            key: 'auto',
            type: 'button',
            className: 'cx-pill',
            'aria-pressed': displayAuto ? 'true' : 'false',
            disabled: locked || busy || pending,
            onClick: () => commitChoice(AUTO_KEY),
          }, t('effort.auto')));
        }
        if (stopCount === 1) {
          effortChildren.push(h('button', {
            key: 'static',
            type: 'button',
            className: 'cx-pill',
            'aria-pressed': displayIndex === 0 ? 'true' : 'false',
            disabled: locked || busy || pending || displayIndex === 0,
            onClick: () => commitChoice(split.stops[0].key),
          }, choiceLabel(split.stops[0], t)));
        } else if (stopCount > 1) {
          const tone = displayTone === 'off' ? 'off' : displayTone;
          effortChildren.push(h('div', {
            key: 'slider',
            className: 'cx-slider',
            'data-tone': tone,
            'data-neutral': displayChoice === null || displayAuto ? 'true' : undefined,
            'data-extreme': extreme ? 'true' : undefined,
            'data-dragging': dragging ? 'true' : undefined,
            'data-pending': pending ? 'true' : undefined,
            style: {
              '--cx-stops': String(stopCount),
              '--cx-thumb': thumbLeft,
              '--cx-tier-level': String(displayLevel),
              '--cx-tone': displayColor,
            },
          }, [
            h('div', {
              key: 'track',
              ref: trackRef,
              className: 'cx-track',
              role: 'slider',
              tabIndex: 0,
              'aria-label': t('effort.section'),
              'aria-valuemin': 0,
              'aria-valuemax': stopCount - 1,
              ...(displayIndex >= 0 ? { 'aria-valuenow': displayIndex } : {}),
              'aria-valuetext': displayLabel,
              'aria-disabled': (locked || busy || pending) ? 'true' : undefined,
              onPointerDown: startDrag,
              onPointerMove: (event) => {
                if (pointerRef.current === event.pointerId) followPointer(event);
              },
              onPointerUp: endDrag,
              onPointerCancel: cancelDrag,
              onLostPointerCapture: cancelDrag,
              onKeyDown: onTrackKeyDown,
              onBlur: onTrackBlur,
            }, [
              h('div', { key: 'rail', ref: railRef, className: 'cx-rail' }),
              h('div', { key: 'fill', className: 'cx-fill' }, [
                h('span', { key: 'spectrum', className: 'cx-spectrum' }),
              ]),
              h('div', { key: 'thumb', className: 'cx-thumb', 'aria-hidden': 'true' }, [
                h('i', { key: 0 }),
                h('i', { key: 1 }),
                h('i', { key: 2 }),
              ]),
            ]),
          ]));
        }
      }

      const popover = ReactDOM.createPortal(
        h(MenuSurface, {
          ref: menuRef,
          id: menuId,
          role: 'dialog',
          'aria-label': t('menu.aria'),
          tabIndex: -1,
          className: 'cx-pop',
          style: {
            left: menuPos.left + 'px',
            top: menuPos.top + 'px',
            visibility: menuPos.ready ? 'visible' : 'hidden',
          },
        }, [
          searchRow,
          listPane,
          showEffortSection ? h('div', { key: 'effort', className: 'cx-effort' }, effortChildren) : null,
        ]),
        document.body,
      );

      return h(React.Fragment, null,
        h('div', { ref: rootRef, className: 'cx-root' }, triggerButton),
        popover);
    }

    function apply(ctx) {
      translate = ctx.locale.bind(NS);
      ctx.effect(() => ctx.locale.register(NS, DICT), 'dsh-codex-model-picker.locale');
      const style = injectStyle();
      ctx.effect(() => () => {
        if (style && style.parentNode) style.parentNode.removeChild(style);
      }, 'dsh-codex-model-picker.style');

      ctx.inject(['slots', 'modelDirectories', 'sessions'], (scope) => {
        scope.slots.inject(SLOT, () => scope.slots.register({
          name: SLOT,
          id: ID,
          order: ORDER,
          priority: PRIORITY,
          locale: NS,
          inject: (sessionId) => {
            try {
              const available = sessionId !== undefined &&
                scope.sessions.subagentAddress(sessionId) === undefined;
              if (!available) {
                return { available: false, directory: null, load: () => undefined, select: () => undefined };
              }
              const directory = scope.modelDirectories.directoryFor(sessionId);
              return {
                available: true,
                directory: directory.store,
                load: () => directory.load(),
                select: (selection) => directory.select(selection),
              };
            } catch (error) {
              console.error('[' + ID + '] could not access the model directory', error);
              return { available: false, directory: null, load: () => undefined, select: () => undefined };
            }
          },
        }, CodexModelSelect));
      });
    }

    return {
      name: ID,
      inject: ['slots', 'modelDirectories', 'sessions', 'locale'],
      apply,
    };
  },
});
