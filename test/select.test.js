const { test } = require('node:test');
const assert = require('node:assert');
const { applySelection } = require('../logic.js');

const DIA = '2026-06-15';
const FRANJA = '09:00-10:30';
const KEY = `${DIA}|${FRANJA}`;

test('selecciona en celda vacia', () => {
  assert.deepStrictEqual(applySelection({}, DIA, FRANJA, 'a'), { [KEY]: 'a' });
});

test('reemplaza el taller anterior de la misma celda', () => {
  assert.deepStrictEqual(applySelection({ [KEY]: 'a' }, DIA, FRANJA, 'b'), { [KEY]: 'b' });
});

test('clicar el ya seleccionado lo deselecciona', () => {
  assert.deepStrictEqual(applySelection({ [KEY]: 'a' }, DIA, FRANJA, 'a'), {});
});

test('no muta el estado original', () => {
  const original = { [KEY]: 'a' };
  applySelection(original, DIA, FRANJA, 'b');
  assert.deepStrictEqual(original, { [KEY]: 'a' });
});
