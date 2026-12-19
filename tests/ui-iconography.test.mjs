import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [html, main, css] = await Promise.all([
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../src/main.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/style.css', import.meta.url), 'utf8'),
]);

test('workshop HUD uses the authored SVG symbol set instead of emoji glyphs', () => {
  const requiredSymbols = [
    'icon-gear',
    'icon-screwdriver',
    'icon-brush',
    'icon-tweezers',
    'icon-oil',
    'icon-winding-key',
    'icon-volume',
    'icon-volume-muted',
  ];
  for (const symbol of requiredSymbols) {
    assert.match(html, new RegExp(`<symbol id="${symbol}"`), `missing ${symbol}`);
  }
  assert.doesNotMatch(html, /\\p{Extended_Pictographic}/u, 'HTML HUD should not contain emoji pictographs');
  assert.match(html, /<svg class="tool-icon" aria-hidden="true"><use href="#icon-screwdriver"><\\/use><\\/svg>/);
  assert.match(html, /<svg class="tool-icon" aria-hidden="true"><use href="#icon-winding-key"><\\/use><\\/svg>/);
});

test('audio toggle exposes its state and a localized action label', () => {
  assert.match(html, /id="mute-btn"[^>]*aria-label="Activer le son"[^>]*aria-pressed="false"/);
  assert.match(main, /muteBtn\\.setAttribute\\('aria-pressed', String\\(saveState\\.muted\\)\\)/);
  assert.match(main, /muteBtn\\.setAttribute\\('aria-label', muteLabel\\)/);
  assert.match(main, /saveState\\.lang === 'ar'/);
  assert.match(css, /\\.audio-toggle[\\s{]/);
});

test('SVG icon geometry scales with the HUD at mobile breakpoints', () => {
  assert.match(css, /\\.tool-icon \\{[\\s\\S]*?width: 22px/);
  assert.match(css, /\\.tool-icon \\{ width: clamp\\(17px, 5vw, 20px\\); height: clamp\\(17px, 5vw, 20px\\);/);
});
