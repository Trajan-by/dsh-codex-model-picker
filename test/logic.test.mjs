import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPlugin, plain } from './harness.mjs';

const { helpers } = loadPlugin();
const {
  DICT, TIER_META, TIER_ALIAS, normalizeTierId, createStopChoice, splitEfforts,
  findChoice, activeKeyFor, choiceLabel, choiceTone, choiceColor, choiceLevel,
  isExtremeTier, signalCountFor, modelLabelOf, providerLabel, providerRank,
  orderGroups, rawErrorMessage, errorMessage, detentPosition,
} = helpers;

const t = (key) => '[' + key + ']';

test('DICT is zh/en paired with identical keys', () => {
  const zh = Object.keys(DICT.zh).sort();
  const en = Object.keys(DICT.en).sort();
  assert.deepEqual(zh, en);
  assert.ok(zh.length >= 28, 'expected a sensible key count');
  for (const key of zh) {
    assert.ok(typeof DICT.zh[key] === 'string' && DICT.zh[key].length > 0, 'zh ' + key);
    assert.ok(typeof DICT.en[key] === 'string' && DICT.en[key].length > 0, 'en ' + key);
  }
  assert.match(DICT.zh['trigger.aria'], /\{model\}/);
  assert.match(DICT.zh['trigger.aria'], /\{effort\}/);
});

test('TIER_META has no dangling desc keys, valid colors, and resolvable label keys', () => {
  for (const [id, meta] of Object.entries(TIER_META)) {
    assert.equal(meta.descKey, undefined, id + ' still carries a descKey');
    assert.match(meta.color, /^#[0-9a-f]{6}$/i, id);
    assert.equal(TIER_ALIAS[id], id, id + ' should normalize to itself');
    assert.ok(DICT.zh[meta.labelKey], 'label key ' + meta.labelKey + ' missing');
    assert.ok(DICT.en[meta.labelKey], 'label key ' + meta.labelKey + ' missing (en)');
  }
});

test('normalizeTierId maps aliases to canonical ids', () => {
  assert.equal(normalizeTierId('x-high'), 'xhigh');
  assert.equal(normalizeTierId('X High'), 'xhigh');
  assert.equal(normalizeTierId('light'), 'low');
  assert.equal(normalizeTierId('very-high'), 'xhigh');
  assert.equal(normalizeTierId('true'), 'enabled');
  assert.equal(normalizeTierId('disabled'), 'off');
  assert.equal(normalizeTierId('no-thinking'), 'off');
  assert.equal(normalizeTierId('  MED  '), 'medium');
  assert.equal(normalizeTierId(undefined), '');
  assert.equal(normalizeTierId(null), '');
  assert.equal(normalizeTierId('unknown-tier'), 'unknown-tier');
});

test('splitEfforts: no reasoning metadata', () => {
  assert.deepEqual(plain(splitEfforts(null)), { stops: [], auto: null, defaultEffort: undefined });
  assert.deepEqual(plain(splitEfforts({})), { stops: [], auto: null, defaultEffort: undefined });
  assert.deepEqual(plain(splitEfforts({ reasoning: null })), { stops: [], auto: null, defaultEffort: undefined });
});

test('splitEfforts: plain stops with a default', () => {
  const model = { reasoning: { efforts: [{ id: 'low' }, { id: 'high' }], defaultEffort: 'low' } };
  const split = splitEfforts(model);
  assert.equal(split.stops.length, 2);
  assert.equal(split.auto, null);
  assert.equal(split.defaultEffort, 'low');
  assert.equal(split.stops[0].key, 'stop:low');
  assert.equal(split.stops[0].labelKey, 'tier.low');
  assert.equal(split.stops[1].key, 'stop:high');
});

test('splitEfforts: explicit auto effort is extracted, stops keep order', () => {
  const model = {
    reasoning: {
      efforts: [{ id: 'low' }, { id: 'auto' }, { id: 'high' }],
      defaultEffort: 'auto',
    },
  };
  const split = splitEfforts(model);
  assert.equal(split.stops.length, 2);
  assert.deepEqual(plain(split.stops.map((s) => s.effort)), ['low', 'high']);
  assert.notEqual(split.auto, null);
  assert.equal(split.auto.effort, 'auto');
  assert.equal(split.auto.labelKey, 'effort.auto');
  assert.ok(DICT.zh['effort.auto'], 'effort.auto label key must exist');
});

test('splitEfforts: missing defaultEffort implies auto', () => {
  const model = { reasoning: { efforts: [{ id: 'low' }] } };
  const split = splitEfforts(model);
  assert.notEqual(split.auto, null);
  assert.equal(split.auto.effort, undefined);
});

test('splitEfforts: defaultEffort not listed becomes a synthetic stop', () => {
  const model = { reasoning: { efforts: [], defaultEffort: 'high' } };
  const split = splitEfforts(model);
  assert.equal(split.stops.length, 1);
  assert.equal(split.stops[0].key, 'stop:high');
  assert.equal(split.stops[0].effort, 'high');
  assert.equal(split.auto, null);
});

test('splitEfforts: auto-id default with no stops yields auto only', () => {
  const model = { reasoning: { efforts: [], defaultEffort: 'default' } };
  const split = splitEfforts(model);
  assert.equal(split.stops.length, 0);
  assert.notEqual(split.auto, null);
});

test('createStopChoice: known tiers use label keys, unknown ids keep host names', () => {
  const known = createStopChoice({ id: 'high' }, 0);
  assert.equal(known.key, 'stop:high');
  assert.equal(known.labelKey, 'tier.high');
  assert.equal(known.label, undefined);
  assert.equal(known.color, TIER_META.high.color);

  const unknown = createStopChoice({ id: 'thinking-9', name: 'Thinking 9' }, 2);
  assert.equal(unknown.key, 'stop:thinking-9');
  assert.equal(unknown.labelKey, undefined);
  assert.equal(unknown.label, 'Thinking 9');
  assert.equal(unknown.color, undefined);

  const nameless = createStopChoice({}, 0);
  assert.equal(nameless.key, 'stop:level-1');
  assert.equal(nameless.label, 'level-1');
});

test('findChoice resolves stop keys and the auto key', () => {
  const split = splitEfforts({ reasoning: { efforts: [{ id: 'low' }, { id: 'high' }], defaultEffort: undefined } });
  assert.equal(findChoice(split, 'stop:low').key, 'stop:low');
  assert.equal(findChoice(split, '__auto__').key, '__auto__');
  assert.equal(findChoice(split, 'nope'), null);
  assert.equal(findChoice(split, null), null);
});

test('activeKeyFor: explicit effort > defaultEffort > auto > first stop', () => {
  const model = { reasoning: { efforts: [{ id: 'low' }, { id: 'high' }], defaultEffort: 'low' } };
  const split = splitEfforts(model);
  assert.equal(activeKeyFor(model, { reasoningEffort: 'high' }, split), 'stop:high');
  assert.equal(activeKeyFor(model, { reasoningEffort: 'unknown' }, split), 'stop:low');
  assert.equal(activeKeyFor(model, {}, split), 'stop:low');
  assert.equal(activeKeyFor(model, null, split), 'stop:low');
});

test('activeKeyFor: auto ids resolve to the auto key', () => {
  const model = { reasoning: { efforts: [{ id: 'low' }, { id: 'high' }], defaultEffort: undefined } };
  const split = splitEfforts(model);
  assert.equal(activeKeyFor(model, { reasoningEffort: 'auto' }, split), '__auto__');
  assert.equal(activeKeyFor(model, { reasoningEffort: 'provider-default' }, split), '__auto__');
  assert.equal(activeKeyFor(model, {}, split), '__auto__');
});

test('activeKeyFor: no auto and no match falls back to the first stop', () => {
  const model = { reasoning: { efforts: [{ id: 'low' }], defaultEffort: 'low' } };
  const split = splitEfforts(model);
  assert.equal(activeKeyFor(model, { reasoningEffort: 'whatever' }, split), 'stop:low');
});

test('choiceLabel prefers labelKey, then host label, then effort id', () => {
  assert.equal(choiceLabel({ labelKey: 'tier.high' }, t), '[tier.high]');
  assert.equal(choiceLabel({ label: 'Custom' }, t), 'Custom');
  assert.equal(choiceLabel({ effort: 'low' }, t), 'low');
  assert.equal(choiceLabel(null, t), '');
});

test('choiceTone/choiceColor classify choices', () => {
  assert.equal(choiceTone(null), 'neutral');
  assert.equal(choiceTone({ auto: true }), 'auto');
  assert.equal(choiceTone({ tierId: 'off' }), 'off');
  assert.equal(choiceTone({ tierId: 'low' }), 'tier');
  assert.equal(choiceTone({ tierId: 'mystery' }), 'tier');
  assert.equal(choiceColor({ auto: true }), '#8e8e93');
  assert.equal(choiceColor(null), '#8e8e93');
  assert.equal(choiceColor({ tierId: 'high', color: TIER_META.high.color }), TIER_META.high.color);
});

test('choiceLevel maps a choice to its stop fraction', () => {
  const stops = [{ key: 'stop:low' }, { key: 'stop:medium' }, { key: 'stop:high' }];
  assert.equal(choiceLevel({ key: 'stop:low' }, stops), 0);
  assert.equal(choiceLevel({ key: 'stop:high' }, stops), 1);
  assert.equal(choiceLevel({ auto: true }, stops), 0);
  assert.equal(choiceLevel(null, stops), 0);
  assert.equal(choiceLevel({ key: 'stop:only' }, [{ key: 'stop:only' }]), 0.5);
});

test('isExtremeTier recognizes ultra tiers only', () => {
  assert.equal(isExtremeTier('ultra'), true);
  assert.equal(isExtremeTier('ultracode'), true);
  assert.equal(isExtremeTier('max'), false);
  assert.equal(isExtremeTier('low'), false);
});

test('signalCountFor maps stops to 1..4 bars', () => {
  const stops = [
    { key: 'stop:off', tierId: 'off' },
    { key: 'stop:low', tierId: 'low' },
    { key: 'stop:medium', tierId: 'medium' },
    { key: 'stop:high', tierId: 'high' },
  ];
  assert.equal(signalCountFor({ auto: true }, stops), 1);
  assert.equal(signalCountFor({ key: 'stop:off', tierId: 'off' }, stops), 1);
  assert.equal(signalCountFor({ key: 'stop:low', tierId: 'low' }, stops), 2);
  assert.equal(signalCountFor({ key: 'stop:medium', tierId: 'medium' }, stops), 3);
  assert.equal(signalCountFor({ key: 'stop:high', tierId: 'high' }, stops), 4);
  assert.equal(signalCountFor(null, stops), 0);
  assert.equal(signalCountFor({ key: 'stop:x' }, stops), 0);
});

test('signalCountFor saturates at 4 bars for many stops', () => {
  const stops = Array.from({ length: 8 }, (_, index) => ({ key: 'stop:s' + index, tierId: 's' + index }));
  assert.equal(signalCountFor({ key: 'stop:s7', tierId: 's7' }, stops), 4);
  assert.equal(signalCountFor({ key: 'stop:s0', tierId: 's0' }, stops), 1);
});

test('modelLabelOf / providerLabel / providerRank / orderGroups', () => {
  assert.equal(modelLabelOf({ id: 'm1', name: 'Model One' }), 'Model One');
  assert.equal(modelLabelOf({ id: 'm1' }), 'm1');
  assert.equal(modelLabelOf({}), '');
  assert.equal(modelLabelOf(null), '');

  assert.equal(providerLabel({ id: 'deepseek-account' }, t), '[provider.account]');
  assert.equal(providerLabel({ id: 'deepseek-account', name: 'DeepSeek' }, t), 'DeepSeek');
  assert.equal(providerLabel({ id: 'openai', name: 'OpenAI' }, t), 'OpenAI');
  assert.equal(providerLabel({ id: 'openai' }, t), 'openai');
  assert.equal(providerLabel(null, t), '[trigger.choose]');

  assert.equal(providerRank({ id: 'deepseek-account' }), 0);
  assert.equal(providerRank({ id: 'openai' }), 1);
  assert.equal(providerRank({ id: 'anthropic' }), 2);
  assert.equal(providerRank({ id: 'google' }), 3);
  assert.equal(providerRank({ id: 'xai' }), 4);
  assert.equal(providerRank({ id: 'openrouter' }), 10);
  assert.equal(providerRank({ id: 'stranger' }), 50);

  const groups = [{ id: 'stranger' }, { id: 'openai' }, { id: 'deepseek-account' }, { id: 'openrouter' }];
  const ordered = plain(orderGroups(groups).map((entry) => entry.group.id));
  assert.deepEqual(ordered, ['deepseek-account', 'openai', 'openrouter', 'stranger']);
});

test('orderGroups keeps the original order inside a rank', () => {
  const ordered = plain(orderGroups([{ id: 'z' }, { id: 'a' }]).map((entry) => entry.group.id));
  assert.deepEqual(ordered, ['z', 'a']);
});

test('rawErrorMessage / errorMessage', () => {
  assert.equal(rawErrorMessage({ message: 'boom' }), 'boom');
  assert.equal(rawErrorMessage({ code: 'x', detail: 'y' }), 'x: y');
  assert.equal(rawErrorMessage('boom3'), 'boom3');
  assert.equal(rawErrorMessage(null), 'Unknown error');
  assert.equal(rawErrorMessage(undefined), 'Unknown error');
  assert.equal(errorMessage({ code: 'session/writer-held' }, t, 'action'), '[error.sessionInUse]');
  assert.equal(errorMessage({ code: 'x', message: 'boom' }, t, 'load'), '[error.load]');
  assert.equal(errorMessage({ code: 'x', message: 'boom' }, t, 'action'), '[error.action]');
});

test('detentPosition holds at exact stops and returns far fractions untouched', () => {
  const stops = 4;
  assert.equal(detentPosition(1 / 3, 300, stops), 1 / 3);
  assert.equal(detentPosition(0, 300, stops), 0);
  assert.equal(detentPosition(1, 300, stops), 1);
  const near = detentPosition(0.35, 300, stops);
  assert.ok(near > 0.3 && near < 0.35, 'should ease toward the nearest stop');
  assert.equal(detentPosition(0.5, 300, stops), 0.5);
});
