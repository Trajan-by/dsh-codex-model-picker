import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('..', import.meta.url);
const read = (rel) => readFileSync(new URL(rel, root), 'utf8');

const pkg = JSON.parse(read('package.json'));

test('package.json: name and version are present', () => {
  assert.match(pkg.name, /^[a-z0-9][a-z0-9-]*$/);
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/);
  assert.ok(pkg.description.length > 0);
});

test('package.json: type/module and engines', () => {
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.main, './index.js');
  assert.ok(Number((pkg.engines.node || '').replace('>=', '').split('.')[0]) >= 20);
});

test('package.json: every export target exists on disk', () => {
  assert.equal(typeof pkg.exports, 'object');
  for (const [key, target] of Object.entries(pkg.exports)) {
    if (typeof target !== 'string') continue;
    assert.ok(existsSync(new URL(target, root)), `export "${key}" -> ${target} does not exist`);
  }
  assert.ok(existsSync(new URL(pkg.main, root)), 'main entry does not exist');
});

test('package.json: files list only real files', () => {
  assert.ok(Array.isArray(pkg.files));
  assert.ok(pkg.files.includes('client.js'));
  assert.ok(pkg.files.includes('index.js'));
  for (const file of pkg.files) {
    assert.ok(existsSync(new URL(file, root)), `files entry "${file}" does not exist`);
  }
});

test('package.json: dsh manifest is consistent', () => {
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml');
  assert.ok(existsSync(new URL(pkg.dsh.bundle.patch, root)), 'cordis patch file does not exist');
  assert.equal(pkg.dsh.client.platform, 'web');
  assert.equal(pkg.dsh.client.immediately, true);
  assert.ok(Array.isArray(pkg.dsh.client.inject));
  assert.equal(pkg.dsh.client.inject.length, 3);
  for (const dep of pkg.dsh.client.inject) {
    assert.match(dep, /^@deepseek-ai\//);
  }
});

test('index.js: exports the plugin name and an apply function', async () => {
  const mod = await import(new URL('index.js', root).href);
  assert.equal(mod.name, pkg.name);
  assert.equal(typeof mod.apply, 'function');
});

test('cordis.patch.yml: inserts the plugin by its package name', () => {
  const patch = read('cordis.patch.yml');
  assert.ok(patch.includes(`- id: ${pkg.name}`), 'patch must insert the plugin id');
});

test('index.js exports stay within the declared files', () => {
  const autoIncluded = new Set(['package.json', 'LICENSE']); // npm always ships these
  for (const key of Object.keys(pkg.exports)) {
    const target = pkg.exports[key].replace(/^\.\//, '');
    assert.ok(
      pkg.files.includes(target) || autoIncluded.has(target),
      `export target "${target}" missing from files list`,
    );
  }
});

test('project essentials: README, LICENSE and CHANGELOG exist', () => {
  assert.ok(existsSync(new URL('README.md', root)), 'README.md missing');
  assert.ok(existsSync(new URL('LICENSE', root)), 'LICENSE missing');
  assert.ok(existsSync(new URL('CHANGELOG.md', root)), 'CHANGELOG.md missing');
});

test('no accidental artifacts are shipped', () => {
  const allowlist = new Set([
    ...pkg.files,
    'package.json',
    'README.md',
    'LICENSE',
    'CHANGELOG.md',
    'CONTRIBUTING.md',
    'CODE_OF_CONDUCT.md',
    'SECURITY.md',
    '.git',
    '.gitignore',
    '.editorconfig',
    '.gitattributes',
    '.github',
    'docs',
    'test',
  ]);
  for (const name of readdirSync(root)) {
    assert.ok(allowlist.has(name), `unexpected artifact at repo root: "${name}"`);
  }
  for (const name of ['node_modules', 'coverage']) {
    assert.ok(!existsSync(new URL(name, root)), `"${name}" must not exist in the repo`);
  }
});
