import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadContent, appSource, root } from '../../scripts/load-content.mjs';
const { CASES, SOURCES, UI, CHAPTERS } = loadContent();
const base = JSON.parse(readFileSync(join(root, 'docs', 'baseline-v0', 'package', 'kapsam_istatistikleri.json'), 'utf8'));

test('baseline coverage is preserved or grown, never lost', () => {
  const playable = CASES.filter(c => c.scenes && c.scenes.length >= 2);
  assert.equal(CHAPTERS.length, 13);
  assert.ok(CASES.length >= 107);
  assert.ok(playable.length >= 24);
  assert.ok(playable.reduce((n, c) => n + c.scenes.length, 0) >= 63);
  assert.ok(Object.keys(SOURCES).length >= 30);
  assert.equal(base.cases ?? 107, 107);
});
test('record, scene and branch IDs used by saved notes stay stable', () => {
  const ky = CASES.find(c => c.id === 'kyoto-kokura-1945');
  assert.deepEqual(ky.scenes.map(s => s.id), ['k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8', 'k9']);
  assert.deepEqual(ky.branchPoints.map(b => b.id), ['bp-visit', 'bp-cloud']);
  assert.deepEqual(ky.branchPoints[1].branches.map(b => b.id), ['C', 'D']);
});
test('the four sensitive records remain inventory-only with their label', () => {
  for (const id of ['jansen-1905', 'dome-plot', 'bloch-1944', 'whitman-1966']) {
    const c = CASES.find(x => x.id === id); assert.ok(c, id); assert.ok(c.sensitive, id); assert.ok(!(c.scenes && c.scenes.length >= 2), id);
  }
});
test('every TR string has an EN counterpart', () => {
  assert.deepEqual(Object.keys(UI.tr).sort(), Object.keys(UI.en).sort());
});
test('dispute accounts only cite sources linked to the claim', () => {
  for (const c of CASES) for (const s of c.scenes || []) for (const cl of s.claims) if (cl.dispute) for (const a of cl.dispute.accounts) for (const id of a.s) assert.ok(cl.s.includes(id), `${c.id}/${s.id}`);
});
test('a search snippet is never promoted to a read source', () => {
  for (const [id, s] of Object.entries(SOURCES)) if (s.status === 'snippet') assert.ok(!s.reviewedAt || s.reviewedWhat, id);
});
test('pure helpers: Turkish search folding and the deterministic toy model', () => {
  const src = appSource();
  const foldSrc = src.match(/const fold = [^\n]+\n[^\n]+\n/)[0];
  const mul = src.match(/const mulberry32 = [^\n]+/)[0];
  const toy = src.match(/function toyModel\([\s\S]+?\n}\n/)[0];
  const f = new Function(`${foldSrc}; ${mul}; ${toy}; return { fold, toyModel };`)();
  assert.equal(f.fold('İSTANBUL'), 'istanbul');
  assert.equal(f.fold('KOKURA'), f.fold('kokura'));
  assert.equal(f.fold('Şişli Göğüs Çağ Öykü Ünlü ılık'), 'sisli gogus cag oyku unlu ilik');
  assert.equal(f.fold('Iğdır'), 'igdir');
  const a = f.toyModel(0.15, 12, 200, 42), b = f.toyModel(0.15, 12, 200, 42), c = f.toyModel(0.15, 12, 200, 43);
  assert.deepEqual(a, b); assert.equal(a.re + a.div, 200); assert.notDeepEqual(a, c);
});
