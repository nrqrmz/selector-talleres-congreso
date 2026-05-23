// test/format.test.js
const { test } = require('node:test');
const assert = require('node:assert');
const { formatDia } = require('../logic.js');

test('formatea ISO a "DiaSemana DD"', () => {
  assert.strictEqual(formatDia('2026-06-15'), 'Lun 15'); // 15 jun 2026 es lunes
  assert.strictEqual(formatDia('2026-06-16'), 'Mar 16');
  assert.strictEqual(formatDia('2026-06-17'), 'Mié 17');
});
