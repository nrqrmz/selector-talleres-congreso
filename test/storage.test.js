// test/storage.test.js
const { test } = require('node:test');
const assert = require('node:assert');
const { loadState, saveState } = require('../logic.js');

function fakeStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('saveState luego loadState devuelve el mismo objeto', () => {
  const s = fakeStorage();
  const state = { '2026-06-15|09:00-10:30': 'landing-cc' };
  saveState(s, state);
  assert.deepStrictEqual(loadState(s), state);
});

test('loadState con storage vacio devuelve {}', () => {
  assert.deepStrictEqual(loadState(fakeStorage()), {});
});

test('loadState con JSON corrupto devuelve {}', () => {
  assert.deepStrictEqual(loadState(fakeStorage({ 'congreso-seleccion': '{no-json' })), {});
});

test('loadState/saveState con storage null no rompen', () => {
  assert.deepStrictEqual(loadState(null), {});
  assert.doesNotThrow(() => saveState(null, { a: 1 }));
});
