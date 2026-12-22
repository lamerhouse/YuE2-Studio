#!/usr/bin/env node
// Reports what the Italian interface is missing after an upstream merge.
//
//   node scripts/italiano-audit.mjs                 missing Italian only
//   node scripts/italiano-audit.mjs --since HEAD    also Italian whose English changed since HEAD
//   node scripts/italiano-audit.mjs --json out.json machine-readable report (worklist for translators)
//
// Covers the flat dictionary (app/i18n/it.ts against every English key) and every
// per-language map in app/ that holds `en` and other languages but no `it`, or an
// `it` lacking keys of `en`. Exit code 1 when anything is missing.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const app = join(root, 'app');
const requireApp = createRequire(join(app, 'package.json'));
const { build } = await import(pathToFileURL(requireApp.resolve('rolldown')).href);
const { parseSync } = await import(pathToFileURL(requireApp.resolve('rolldown/experimental')).href);

const args = process.argv.slice(2);
const option = name => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
const since = option('--since');
const jsonOut = option('--json');

const OTHER = ['ru', 'zh', 'ja', 'ko', 'pt', 'hu', 'de', 'sl'];
// Maps that are not interface text, or that never carry Italian by design.
const NOT_UI = new Set([
  'services/issueReport.ts:ORDER', // GitHub issue form files; unknown languages use the English form
  'services/songbookSyllables.ts:dictionaries', // lyrics hyphenation dictionaries
  'i18n/translations.ts:translations', // the flat dictionaries themselves, checked key by key above
]);

const git = (...command) => {
  const result = spawnSync('git', command, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (result.status !== 0) throw new Error(`git ${command.join(' ')}: ${result.stderr}`);
  return result.stdout;
};

// ---------- flat dictionary ----------

async function loadDictionaries(i18nDir) {
  const out = mkdtempSync(join(tmpdir(), 'it-audit-'));
  try {
    const entry = join(out, 'entry.ts');
    const at = file => JSON.stringify(join(i18nDir, file).replaceAll('\\', '/'));
    writeFileSync(entry, `export { translations } from ${at('translations.ts')};\nexport { it } from ${at('it.ts')};\n`);
    await build({ input: entry, platform: 'node', logLevel: 'silent', output: { dir: out, format: 'esm', entryFileNames: 'bundle.mjs' } });
    const module = await import(pathToFileURL(join(out, 'bundle.mjs')).href);
    return { en: module.translations.en, it: module.it };
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

function extractRef(ref) {
  const dir = mkdtempSync(join(tmpdir(), 'it-audit-ref-'));
  const archive = join(dir, 'app.tar');
  git('archive', '--format=tar', '-o', archive, ref, 'app/i18n', 'app/services', 'app/types.ts');
  const tar = spawnSync('tar', ['-xf', archive, '-C', dir], { encoding: 'utf8' });
  if (tar.status !== 0) throw new Error(`tar: ${tar.stderr}`);
  return dir;
}

// ---------- per-language maps ----------

const keyName = property => {
  if (property.type !== 'Property' || property.computed) return undefined;
  const key = property.key;
  if (key.type === 'Identifier') return key.name;
  if (key.type === 'Literal' && typeof key.value === 'string') return key.value;
  return undefined;
};

function walk(node, visit, chain = []) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit, chain);
    return;
  }
  if (typeof node.type !== 'string') return;
  let next = chain;
  if (node.type === 'VariableDeclarator' && node.id?.type === 'Identifier') next = [...chain, node.id.name];
  else if (node.type === 'Property') next = [...chain, keyName(node) ?? '?'];
  if (node.type === 'ObjectExpression') visit(node, next);
  for (const [field, child] of Object.entries(node)) {
    if (field === 'parent' || field === 'start' || field === 'end') continue;
    if (child && typeof child === 'object') walk(child, visit, next);
  }
}

function topLevelConsts(program) {
  const consts = new Map();
  for (let statement of program.body) {
    if (statement.type === 'ExportNamedDeclaration' && statement.declaration) statement = statement.declaration;
    if (statement.type !== 'VariableDeclaration') continue;
    for (const declarator of statement.declarations) {
      if (declarator.id?.type === 'Identifier' && declarator.init) consts.set(declarator.id.name, declarator.init);
    }
  }
  return consts;
}

const unwrap = node => {
  while (node && ['TSAsExpression', 'TSSatisfiesExpression', 'TSTypeAssertion', 'ParenthesizedExpression'].includes(node.type)) node = node.expression;
  return node;
};

/** Every language map of one file: chain -> { en text, en keys, it present, it keys, line }. */
function languageMaps(file, code) {
  const { program, errors } = parseSync(file, code);
  if (errors?.length && !program?.body?.length) throw new Error(`${file}: ${errors[0].message}`);
  const consts = topLevelConsts(program);
  const resolveValue = node => {
    node = unwrap(node);
    if (node?.type === 'Identifier' && consts.has(node.name)) return unwrap(consts.get(node.name));
    return node;
  };
  const line = offset => code.slice(0, offset).split('\n').length;
  const maps = new Map();
  walk(program, (object, chain) => {
    const props = new Map();
    for (const property of object.properties) {
      const name = keyName(property);
      if (name) props.set(name, property);
    }
    if (!props.has('en') || OTHER.filter(code => props.has(code)).length < 3) return;
    let id = chain.join('.') || '(anonymous)';
    for (let n = 2; maps.has(id); n++) id = `${chain.join('.')}#${n}`;
    const en = resolveValue(props.get('en').value);
    const it = props.has('it') ? resolveValue(props.get('it').value) : undefined;
    const keysOf = value => (value?.type === 'ObjectExpression' ? value.properties.map(keyName).filter(Boolean) : undefined);
    maps.set(id, {
      line: line(object.start),
      enText: code.slice(en.start, en.end).replace(/\s+/g, ' '),
      enKeys: keysOf(en),
      hasIt: Boolean(it),
      itKeys: keysOf(it),
    });
  });
  return maps;
}

function sourceFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) sourceFiles(path, out);
    else if (/\.tsx?$/.test(entry.name) && !/\.(test|spec)\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) out.push(path);
  }
  return out;
}

/** Module maps consumed through translations.ts: their Italian lives in the flat it.ts. */
function moduleMaps() {
  const code = readFileSync(join(app, 'i18n', 'translations.ts'), 'utf8');
  const { program } = parseSync('translations.ts', code);
  const consumed = new Set();
  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration') continue;
    for (const specifier of statement.specifiers) consumed.add(`i18n/${statement.source.value.replace('./', '')}.ts:${specifier.imported?.name ?? specifier.local.name}`);
  }
  return consumed;
}

// ---------- report ----------

const report = { flat: { missing: [], changed: [], extra: [] }, maps: { missing: [], missingKeys: [], changed: [] } };

const now = await loadDictionaries(join(app, 'i18n'));
const enKeys = Object.keys(now.en);
report.flat.missing = enKeys.filter(key => !(key in now.it)).map(key => ({ key, en: now.en[key] }));
report.flat.extra = Object.keys(now.it).filter(key => !(key in now.en));

let refDir;
let before;
if (since) {
  refDir = extractRef(since);
  before = await loadDictionaries(join(refDir, 'app', 'i18n'));
  report.flat.changed = enKeys
    .filter(key => key in now.it && key in before.en && before.en[key] !== now.en[key])
    .map(key => ({ key, before: before.en[key], en: now.en[key], it: now.it[key] }));
}

const consumed = moduleMaps();
for (const path of sourceFiles(app)) {
  const file = relative(app, path).replaceAll('\\', '/');
  const code = readFileSync(path, 'utf8');
  if (!/\ben\s*[:,]/.test(code)) continue;
  const maps = languageMaps(file, code);
  let previous;
  for (const [chain, map] of maps) {
    const id = `${file}:${chain}`;
    if (consumed.has(id) || NOT_UI.has(id)) continue;
    const where = `app/${file}:${map.line} (${chain})`;
    if (!map.hasIt) {
      report.maps.missing.push({ where, en: map.enText.slice(0, 160) });
      continue;
    }
    const lacking = map.enKeys && map.itKeys ? map.enKeys.filter(key => !map.itKeys.includes(key)) : [];
    if (lacking.length) report.maps.missingKeys.push({ where, keys: lacking });
    if (since) {
      if (previous === undefined) {
        try {
          previous = languageMaps(file, git('show', `${since}:app/${file}`));
        } catch {
          previous = new Map();
        }
      }
      const old = previous.get(chain);
      if (old && old.enText !== map.enText) report.maps.changed.push({ where });
    }
  }
}
if (refDir) rmSync(refDir, { recursive: true, force: true });

// ---------- news and release notes (app/data/news.json, also shown on the update screen) ----------

report.news = JSON.parse(readFileSync(join(app, 'data', 'news.json'), 'utf8'))
  .flatMap(item => ['title', 'body'].filter(field => item[field]?.en && !item[field].it?.trim()).map(field => `${item.id}.${field}`));

const { flat, maps, news } = report;
const lines = [];
const section = (title, items, format) => {
  if (!items.length) return;
  lines.push(`\n${title} (${items.length})`);
  for (const item of items) lines.push(`  ${format(item)}`);
};
section('Chiavi senza traduzione in app/i18n/it.ts', flat.missing, item => `${item.key}: ${JSON.stringify(item.en)}`);
section('Chiavi in app/i18n/it.ts che non esistono più in inglese', flat.extra, key => key);
section('Chiavi il cui inglese è cambiato (rivedere l\'italiano)', flat.changed, item => `${item.key}: ${JSON.stringify(item.before)} -> ${JSON.stringify(item.en)}`);
section('Mappe per lingua senza "it"', maps.missing, item => item.where);
section('Mappe con "it" incompleto', maps.missingKeys, item => `${item.where}: ${item.keys.join(', ')}`);
section('Mappe il cui inglese è cambiato (rivedere l\'italiano)', maps.changed, item => item.where);
section('Notizie senza italiano in app/data/news.json', news, item => item);

const missing = flat.missing.length + flat.extra.length + maps.missing.length + maps.missingKeys.length + news.length;
const review = flat.changed.length + maps.changed.length;
lines.push(`\nItaliano: ${missing} mancanze, ${review} da rivedere${since ? '' : ' (usa --since <ref> per controllare le frasi cambiate)'}.`);
console.log(lines.join('\n'));
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(report, null, 2));
process.exitCode = missing ? 1 : 0;
