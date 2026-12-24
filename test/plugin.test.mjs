import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPlugin, makeCtx, defaultDirectory, source, settle, plain } from './harness.mjs';

test('module exports the expected shape', () => {
  const { moduleObj } = loadPlugin();
  assert.equal(moduleObj.name, 'dsh-codex-model-picker');
  assert.deepEqual(plain(moduleObj.inject), ['slots', 'modelDirectories', 'sessions', 'locale']);
  assert.equal(typeof moduleObj.apply, 'function');
});

test('apply registers the locale dictionary in the required {zh, en} shape', () => {
  const { moduleObj } = loadPlugin();
  const { ctx, recorded } = makeCtx();
  moduleObj.apply(ctx);
  assert.equal(recorded.localeNs, 'dshCodexModelPicker');
  assert.deepEqual(Object.keys(recorded.localeDict).sort(), ['en', 'zh']);
  const zh = Object.keys(recorded.localeDict.zh).sort();
  const en = Object.keys(recorded.localeDict.en).sort();
  assert.deepEqual(zh, en);
  assert.ok(zh.length >= 28);
  assert.equal(recorded.bindNs, 'dshCodexModelPicker');
});

test('apply registers the slot at priority -1 with a component and session inject', () => {
  const { moduleObj } = loadPlugin();
  const { ctx, recorded } = makeCtx();
  moduleObj.apply(ctx);

  assert.deepEqual(plain(recorded.injectDeps), ['slots', 'modelDirectories', 'sessions']);
  assert.equal(recorded.slotName, 'conversation.input.model');
  assert.equal(typeof recorded.slotResult, 'object');

  const options = recorded.registerOptions;
  assert.equal(options.name, 'conversation.input.model');
  assert.equal(options.id, 'dsh-codex-model-picker');
  assert.equal(options.order, -1);
  assert.equal(options.priority, -1);
  assert.equal(options.locale, 'dshCodexModelPicker');
  assert.equal(typeof options.inject, 'function');
  assert.equal(typeof recorded.component, 'function');
});

test('slot inject returns a wired store for normal sessions', () => {
  const { moduleObj } = loadPlugin();
  const directory = defaultDirectory();
  const { ctx, recorded } = makeCtx({ directory });
  moduleObj.apply(ctx);
  const injected = recorded.registerOptions.inject('sess-1');

  assert.equal(recorded.directoryForSessionId, 'sess-1');
  assert.equal(injected.available, true);
  assert.equal(injected.directory, directory.store);
  assert.equal(typeof injected.load, 'function');
  assert.equal(typeof injected.select, 'function');
});

test('slot inject returns an inert shell for subagent sessions', () => {
  const { moduleObj } = loadPlugin();
  const { ctx, recorded } = makeCtx({ subagentAddress: () => 'some-subagent-address' });
  moduleObj.apply(ctx);
  const injected = recorded.registerOptions.inject('sess-1');
  assert.equal(injected.available, false);
  assert.equal(injected.directory, null);
  assert.equal(typeof injected.load, 'function');
  assert.equal(typeof injected.select, 'function');
});

test('slot inject degrades gracefully when the directory lookup throws', () => {
  const { moduleObj } = loadPlugin();
  const { ctx, recorded } = makeCtx({
    directoryFor: () => {
      throw new Error('boom');
    },
  });
  moduleObj.apply(ctx);
  const injected = recorded.registerOptions.inject('sess-1');
  assert.equal(injected.available, false);
  assert.equal(injected.directory, null);
});

test('slot inject select delegates to the directory and returns its promise', async () => {
  const { moduleObj } = loadPlugin();
  const directory = defaultDirectory();
  let seen = null;
  directory.select = (selection) => {
    seen = selection;
    return Promise.resolve({ ok: true });
  };
  const { ctx, recorded } = makeCtx({ directory });
  moduleObj.apply(ctx);
  const injected = recorded.registerOptions.inject('sess-1');
  const result = await settle(injected.select({ provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'high' }));
  assert.deepEqual(seen, { provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'high' });
  assert.deepEqual(result, { ok: true, value: { ok: true } });
});

test('style is injected on apply and removed by the effect cleanup', () => {
  const { moduleObj, recorded, styleEl } = loadPlugin();
  const { ctx, recorded: ctxRec } = makeCtx();
  moduleObj.apply(ctx);
  assert.ok(recorded.style, 'a style element should have been appended');
  assert.match(recorded.style.textContent, /\.cx-pop/);
  assert.match(recorded.style.textContent, /@media \(max-width: 480px\)/);
  // apply() schedules a disposal effect; running its cleanup removes the tag.
  assert.equal(typeof ctxRec.effectCleanup, 'function');
  ctxRec.effectCleanup();
  assert.equal(styleEl.removed, true);
  assert.equal(recorded.styleRemoved, styleEl);
});

test('every CSS class referenced in JS has a rule in the stylesheet', () => {
  const css = /const CSS_TEXT = `([\s\S]*?)\n`;/.exec(source)[1];
  const defined = new Set([...css.matchAll(/\.cx-([a-z0-9-]+)/g)].map((m) => m[1]));
  const used = [...source.matchAll(/'cx-([a-z0-9-]+)'/g)].map((m) => m[1]);
  const missing = [...new Set(used)].filter((name) => !defined.has(name));
  assert.deepEqual(missing, [], 'JS references CSS classes without a definition');
});

test('every literal t(...) key exists in both dictionaries', () => {
  const { helpers } = loadPlugin();
  const keys = [...source.matchAll(/\bt\('([^']+)'/g)].map((m) => m[1]);
  const missing = [...new Set(keys)].filter((key) => helpers.DICT.zh[key] === undefined);
  assert.deepEqual(missing, []);
});

test('narrow-screen and reduced-motion modes are present', () => {
  assert.match(source, /@media \(max-width: 480px\)/);
  assert.match(source, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(source, /max-height: calc\(100vh - 16px\)/);
});

test('client.js loads twice without breaking (idempotent module load)', () => {
  const first = loadPlugin();
  const second = loadPlugin();
  assert.equal(first.moduleObj.name, second.moduleObj.name);
  assert.deepEqual(plain(first.moduleObj.inject), plain(second.moduleObj.inject));
});
