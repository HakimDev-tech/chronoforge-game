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
    'icon-gear', 'icon-screwdriver', 'icon-brush', 'icon-tweezers',
    'icon-oil', 'icon-winding-key', 'icon-volume', 'icon-volume-muted',
  ];
  for (const symbol of requiredSymbols) assert.ok(html.includes(`<symbol id="${symbol}"`), `missing ${symbol}`);
  assert.equal(Array.from(html).some((character) => character.codePointAt(0) >= 0x1f300 && character.codePointAt(0) <= 0x1faff), false);
  assert.ok(html.includes('<svg class="tool-icon" aria-hidden="true"><use href="#icon-screwdriver"></use></svg>'));
  assert.ok(html.includes('<svg class="tool-icon" aria-hidden="true"><use href="#icon-winding-key"></use></svg>'));
});

test('audio toggle exposes its state and a localized action label', () => {
  assert.ok(html.includes('id="mute-btn" type="button" title="Audio SFX" aria-label="Activer le son" aria-pressed="false"'));
  assert.ok(main.includes("muteBtn.setAttribute('aria-pressed', String(saveState.muted))"));
  assert.ok(main.includes("muteBtn.setAttribute('aria-label', muteLabel)"));
  assert.ok(main.includes("saveState.lang === 'ar'"));
  assert.ok(css.includes('.audio-toggle {'));
});

test('SVG icon geometry scales with the HUD at mobile breakpoints', () => {
  assert.ok(css.includes('width: 22px;\n  height: 22px;'));
  assert.ok(css.includes('width: clamp(17px, 5vw, 20px); height: clamp(17px, 5vw, 20px);'));
});
