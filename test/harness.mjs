import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const source = readFileSync(join(root, 'client.js'), 'utf8');

/** Recursively converts a vm-realm value into a plain host-realm one (keeps undefined). */
export const plain = (value) => {
  if (Array.isArray(value)) return Array.from(value).map(plain);
  if (value !== null && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value)) out[key] = plain(value[key]);
    return out;
  }
  return value;
};

export function defaultDirectory() {
  return {
    store: {
      subscribe: () => () => {},
      getSnapshot: () => ({
        current: null,
        groups: [],
        failures: [],
        status: 'idle',
        pending: null,
        error: null,
      }),
    },
    load() {},
    select() {
      return Promise.resolve({ ok: true });
    },
  };
}

/**
 * Loads client.js inside a vm with the white-box test flag enabled and a
 * stubbed module environment. Returns the exported module, the white-box
 * helpers, the sandbox and a recorder for whatever the stubs captured.
 */
export function loadPlugin() {
  const recorded = { loadDef: null };

  const styleEl = {
    setAttribute() {},
    textContent: '',
    removed: false,
    parentNode: null,
    remove() {
      this.removed = true;
      if (this.parentNode) this.parentNode.removeChild(this);
    },
  };
  const documentStub = {
    head: {
      appendChild(el) {
        recorded.style = el;
        el.parentNode = documentStub.head;
      },
      removeChild(el) {
        recorded.styleRemoved = el;
        el.removed = true;
      },
    },
    querySelector() {
      return null;
    },
    createElement() {
      return styleEl;
    },
    documentElement: { lang: 'zh-CN' },
  };

  const sandbox = {
    __DSH_CODEX_TEST__: true,
    document: documentStub,
    console,
    window: {
      __ModuleLoader__: {
        load(def) {
          recorded.loadDef = def;
        },
      },
    },
  };
  vm.createContext(sandbox);

  vm.runInContext(source, sandbox, { filename: 'client.js' });
  if (!recorded.loadDef) throw new Error('window.__ModuleLoader__.load was not called');

  const requireStub = (spec) => {
    if (spec === 'react') {
      return {
        createElement: (type, props, ...children) => ({ type, props, children }),
        Fragment: Symbol.for('react.fragment'),
        useCallback: (fn) => fn,
        useEffect: () => {},
        useId: () => 'test-id',
        useLayoutEffect: () => {},
        useRef: (initial) => ({ current: initial }),
        useState: (initial) => [initial, () => {}],
        useSyncExternalStore: (subscribe, getSnapshot) => getSnapshot(),
      };
    }
    if (spec === 'react-dom') return { createPortal: (node) => node };
    if (spec === '@deepseek-ai/dsh-client-ui-primitives') {
      return {
        IconCheckOutlineRegular: () => null,
        IconChevronDownOutlineRegular: () => null,
        MenuSurface: () => null,
        StateDot: () => null,
      };
    }
    throw new Error('unexpected require: ' + spec);
  };

  const moduleObj = recorded.loadDef.factory(requireStub);
  const helpers = sandbox.__dshCodexModelPickerForTests;
  return { moduleObj, helpers, sandbox, recorded, styleEl };
}

/**
 * Builds a ctx stub for `apply(ctx)` and records everything the plugin does.
 */
export function makeCtx(options = {}) {
  const directory = options.directory || defaultDirectory();
  const subagentAddress = options.subagentAddress || (() => undefined);
  const directoryFor = options.directoryFor || (() => directory);

  const recorded = {
    localeNs: null,
    localeDict: null,
    bindNs: null,
    translateCalls: [],
    effectLabels: [],
    injectDeps: null,
    slotName: null,
    registerOptions: null,
    component: null,
    directoryForSessionId: null,
  };

  const t = (key, params) => {
    recorded.translateCalls.push({ key, params });
    return '[' + key + ']';
  };

  const scope = {
    slots: {
      inject: (slot, factory) => {
        recorded.slotName = slot;
        recorded.slotResult = factory();
      },
      register: (options, component) => {
        recorded.registerOptions = options;
        recorded.component = component;
        return { options, component };
      },
    },
    modelDirectories: {
      directoryFor(sessionId) {
        recorded.directoryForSessionId = sessionId;
        return directoryFor(sessionId);
      },
    },
    sessions: { subagentAddress },
  };

  const ctx = {
    locale: {
      register(ns, dict) {
        recorded.localeNs = ns;
        recorded.localeDict = dict;
      },
      bind(ns) {
        recorded.bindNs = ns;
        return t;
      },
    },
    effect(fn, label) {
      recorded.effectLabels.push(label);
      recorded.effectCleanup = fn();
    },
    inject(deps, cb) {
      recorded.injectDeps = deps;
      cb(scope);
    },
  };

  return { ctx, recorded, directory, scope };
}

/** Captures `{ok}` and cleans any leftover pending state, like a real async settle. */
export function settle(promise) {
  return promise.then(
    (value) => ({ ok: true, value }),
    (error) => ({ ok: false, error }),
  );
}
