// test/group.test.js
const { test } = require('node:test');
const assert = require('node:assert');
const { groupWorkshops } = require('../logic.js');

test('agrupa por dia y franja, con dias y franjas ordenados', () => {
  const ws = [
    { id: 'a', dia: '2026-06-16', franja: '11:00-12:30' },
    { id: 'b', dia: '2026-06-15', franja: '09:00-10:30' },
    { id: 'c', dia: '2026-06-15', franja: '09:00-10:30' },
  ];
  const g = groupWorkshops(ws);
  assert.deepStrictEqual(g.dias, ['2026-06-15', '2026-06-16']);
  assert.deepStrictEqual(g.franjas, ['09:00-10:30', '11:00-12:30']);
  assert.deepStrictEqual(g.cells['2026-06-15|09:00-10:30'].map((w) => w.id), ['b', 'c']);
  assert.deepStrictEqual(g.cells['2026-06-16|11:00-12:30'].map((w) => w.id), ['a']);
});

test('devuelve estructura vacia para lista vacia', () => {
  assert.deepStrictEqual(groupWorkshops([]), { dias: [], franjas: [], cells: {} });
});
