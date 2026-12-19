import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { root } from '../../scripts/load-content.mjs';
const html = existsSync(join(root, 'dist', 'web', 'index.html')) ? readFileSync(join(root, 'dist', 'web', 'index.html'), 'utf8') : null;
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
test('offline bundle exists and is self-contained', { skip: !html && 'run npm run build first' }, () => {
  assert.ok(!/<script[^>]+src=/i.test(html), 'no external scripts');
  assert.ok(!/<link[^>]+rel="stylesheet"/i.test(html), 'no external stylesheets');
  assert.ok(!/@import\s+url\(/i.test(html), 'no remote CSS imports');
  assert.ok(html.includes('Content-Security-Policy'));
  assert.ok(html.includes(`const __FA_VERSION__ = '${pkg.version}'`));
});
test('no credentials or provider keys in the client', { skip: !html }, () => {
  /* the Claude provider takes the user's own key at runtime (stored on the device only); no key is ever built in */
  assert.ok(!/sk-ant-[A-Za-z0-9_-]{16,}/.test(html)); assert.ok(!/sk-[A-Za-z0-9]{20,}/.test(html));
  assert.ok(!/ANTHROPIC_API_KEY|OPENAI_API_KEY/.test(html));
});
test('the book is not embedded', { skip: !html }, () => {
  assert.ok(html.length < 2_500_000, 'bundle stays small');
  assert.ok(!/%PDF-/.test(html));
});
