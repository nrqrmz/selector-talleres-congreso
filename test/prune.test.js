// test/prune.test.js
const { test } = require('node:test');
const assert = require('node:assert');
const { pruneState } = require('../logic.js');

const workshops = [
  { id: 'landing-cc', dia: '2026-06-15', franja: '09:00-10:30' },
  { id: 'ia-gen', dia: '2026-06-16', franja: '11:00-12:30' },
];

test('mantiene entradas validas', () => {
  const state = { '2026-06-15|09:00-10:30': 'landing-cc' };
  assert.deepStrictEqual(pruneState(state, workshops), state);
});

test('descarta ids que ya no existen', () => {
  const state = { '2026-06-15|09:00-10:30': 'taller-borrado' };
  assert.deepStrictEqual(pruneState(state, workshops), {});
});

test('descarta talleres que cambiaron de dia/franja', () => {
  const state = { '2026-06-15|11:00-12:30': 'landing-cc' }; // landing-cc ya no esta en esa franja
  assert.deepStrictEqual(pruneState(state, workshops), {});
});
