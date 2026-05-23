# Selector de talleres del congreso — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App estática (HTML+CSS+vanilla JS) donde un asistente elige máx. 1 taller por franja/día en una rejilla calendario de 3 días, con persistencia en localStorage.

**Architecture:** Lógica pura (agrupación, selección, persistencia, formato de fecha) aislada en `logic.js` y probada con el runner integrado de Node (`node --test`, sin dependencias). El renderizado del DOM y el cableado de eventos viven en `app.js` y se verifican **end-to-end con el MCP de Playwright** conduciendo el navegador (no añadimos jsdom ni `@playwright/test`: la verificación e2e se hace con el MCP en tiempo de ejecución, dejando el repo sin dependencias ni binarios). Los datos viven en `data.js` como `const WORKSHOPS`. Sin paso de build: la app se abre con doble clic en `index.html` (`file://`).

**Tech Stack:** HTML5, CSS3 (CSS Grid + media query), JavaScript vanilla (ES2020). Tests unitarios con `node:test` + `node:assert` (sin instalar nada). Verificación e2e con el MCP de Playwright (herramienta de desarrollo, no entra al repo).

---

## Estructura de archivos

```
index.html         → estructura base + <script> de data.js, logic.js, app.js
styles.css         → tema (paleta coral), rejilla en escritorio, apilado en móvil
data.js            → const WORKSHOPS = [...]  (datos de ejemplo; el usuario los reemplaza)
logic.js           → funciones puras: groupWorkshops, formatDia, loadState, saveState, pruneState, applySelection
app.js             → getStorage, buildCard, buildGrid, init (render + eventos)
test/group.test.js     → tests de groupWorkshops
test/format.test.js    → tests de formatDia
test/storage.test.js   → tests de loadState/saveState
test/prune.test.js     → tests de pruneState
test/select.test.js    → tests de applySelection
package.json       → solo script "test": "node --test test/"; sin dependencias
```

**Responsabilidades:**
- `logic.js` no toca el DOM ni `window`; recibe todo por parámetro (incluido el `storage`) para ser 100% testeable en Node. Expone las funciones como globales en navegador y vía `module.exports` en Node (guarda con `typeof module`).
- `app.js` es el único que conoce el DOM, `window.localStorage` y los eventos de clic.
- `data.js` es el único origen de verdad de los talleres.

**Patrón de exportación dual** (al final de `logic.js`):
```js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { groupWorkshops, formatDia, loadState, saveState, pruneState, applySelection };
}
```
En el navegador `module` no existe, así que la guarda se salta y las funciones quedan como globales. En Node, `require('../logic.js')` devuelve el objeto exportado.

---

## Convención de verificación e2e (MCP de Playwright)

Las tasks de UI (7–10) y la verificación final se comprueban conduciendo el navegador con el **MCP de Playwright** ya disponible. No se instala `@playwright/test` ni se añaden archivos al repo: son comprobaciones en tiempo de ejecución.

**URL de la app** (vía `file://`, ajusta la ruta absoluta si el repo se movió):
```
file:///home/enrique/code/lewagon/workshops/tmp/cc26052301/index.html
```

**Tools del MCP que se usan:**
- `browser_navigate` → abrir la URL (y recargar: volver a navegar a la misma URL).
- `browser_evaluate` → ejecutar JS en la página para **aserciones deterministas** (contar nodos, leer clases, leer `localStorage`, leer estilos computados). Es la vía principal de comprobación.
- `browser_click` no es imprescindible: para clics deterministas usamos `browser_evaluate` con `document.querySelector('[data-id="..."]').click()`.
- `browser_resize` → simular escritorio (p. ej. 1200×800) y móvil (p. ej. 390×800).
- `browser_take_screenshot` → captura opcional para revisión visual.
- `browser_console_messages` → comprobar que no hay errores en consola.

**Patrón de aserción**: cada `browser_evaluate` devuelve un valor (booleano u objeto); el ejecutor confirma que coincide con lo esperado antes de marcar el paso. Si no coincide, es un fallo: arreglar antes de continuar. Antes de pruebas de selección, limpiar estado con `browser_evaluate` → `localStorage.clear()` y recargar.

---

## Task 1: Infra de tests + `groupWorkshops`

Agrupa los talleres por día (columnas) y franja (filas), devolviendo días y franjas ordenados.

**Files:**
- Create: `package.json`
- Create: `logic.js`
- Test: `test/group.test.js`

- [ ] **Step 1: Crear `package.json`**

```json
{
  "name": "selector-talleres-congreso",
  "version": "1.0.0",
  "description": "App estatica para seleccionar talleres de un congreso",
  "private": true,
  "scripts": {
    "test": "node --test test/"
  }
}
```

- [ ] **Step 2: Crear `logic.js` con stubs y la guarda de exportación**

Stubs vacíos para las 6 funciones (se irán implementando en este task y en las tasks 2–5). Los stubs permiten que `require('../logic.js')` funcione desde ya:

```js
// logic.js — funciones puras, sin DOM ni window.
function groupWorkshops() {}
function formatDia() {}
function loadState() {}
function saveState() {}
function pruneState() {}
function applySelection() {}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { groupWorkshops, formatDia, loadState, saveState, pruneState, applySelection };
}
```

- [ ] **Step 3: Escribir el test que falla**

```js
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
```

- [ ] **Step 4: Ejecutar el test y verificar que falla**

Run: `node --test test/group.test.js`
Expected: FAIL (el stub `groupWorkshops` devuelve `undefined` → "Cannot read properties of undefined (reading 'dias')").

- [ ] **Step 5: Implementar `groupWorkshops` en `logic.js`** (reemplaza el stub)

```js
function groupWorkshops(workshops) {
  const diasSet = new Set();
  const franjasSet = new Set();
  const cells = {};
  for (const w of workshops) {
    diasSet.add(w.dia);
    franjasSet.add(w.franja);
    const key = `${w.dia}|${w.franja}`;
    (cells[key] = cells[key] || []).push(w);
  }
  return {
    dias: [...diasSet].sort(),
    franjas: [...franjasSet].sort(),
    cells,
  };
}
```

- [ ] **Step 6: Ejecutar el test y verificar que pasa**

Run: `node --test test/group.test.js`
Expected: PASS (1 test).

- [ ] **Step 7: Commit**

```bash
git add package.json logic.js test/group.test.js
git commit -m "$(printf 'feat: groupWorkshops e infra de tests\n\nCo-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>')"
```

---

## Task 2: `formatDia`

Convierte una fecha ISO (`2026-06-15`) en etiqueta corta (`Lun 15`) sin bugs de zona horaria.

**Files:**
- Modify: `logic.js` (reemplaza el stub `formatDia`)
- Test: `test/format.test.js`

- [ ] **Step 1: Escribir el test que falla**

```js
// test/format.test.js
const { test } = require('node:test');
const assert = require('node:assert');
const { formatDia } = require('../logic.js');

test('formatea ISO a "DiaSemana DD"', () => {
  assert.strictEqual(formatDia('2026-06-15'), 'Lun 15'); // 15 jun 2026 es lunes
  assert.strictEqual(formatDia('2026-06-16'), 'Mar 16');
  assert.strictEqual(formatDia('2026-06-17'), 'Mié 17');
});
```

- [ ] **Step 2: Ejecutar el test y verificar que falla**

Run: `node --test test/format.test.js`
Expected: FAIL (el stub devuelve `undefined`, no `'Lun 15'`).

- [ ] **Step 3: Implementar `formatDia`** (reemplaza el stub)

```js
function formatDia(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return `${dias[dt.getUTCDay()]} ${d}`;
}
```

- [ ] **Step 4: Ejecutar el test y verificar que pasa**

Run: `node --test test/format.test.js`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add logic.js test/format.test.js
git commit -m "$(printf 'feat: formatDia (ISO a etiqueta corta sin bug de TZ)\n\nCo-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>')"
```

---

## Task 3: `loadState` / `saveState`

Lee y escribe la selección en un `storage` inyectado (testeable con un fake). Tolera storage nulo o JSON corrupto.

**Files:**
- Modify: `logic.js` (reemplaza los stubs `loadState` y `saveState`)
- Test: `test/storage.test.js`

- [ ] **Step 1: Escribir el test que falla**

```js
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
```

- [ ] **Step 2: Ejecutar el test y verificar que falla**

Run: `node --test test/storage.test.js`
Expected: FAIL (los stubs no persisten ni devuelven `{}`).

- [ ] **Step 3: Implementar `loadState` y `saveState`** (reemplaza los stubs)

```js
const STORAGE_KEY = 'congreso-seleccion';

function loadState(storage) {
  if (!storage) return {};
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function saveState(storage, state) {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    /* storage lleno o no disponible: se ignora */
  }
}
```

- [ ] **Step 4: Ejecutar el test y verificar que pasa**

Run: `node --test test/storage.test.js`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add logic.js test/storage.test.js
git commit -m "$(printf 'feat: loadState/saveState con storage inyectable y tolerante a fallos\n\nCo-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>')"
```

---

## Task 4: `pruneState`

Descarta entradas de la selección guardada cuyo `id` ya no existe o cuyo taller cambió de día/franja.

**Files:**
- Modify: `logic.js` (reemplaza el stub `pruneState`)
- Test: `test/prune.test.js`

- [ ] **Step 1: Escribir el test que falla**

```js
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
```

- [ ] **Step 2: Ejecutar el test y verificar que falla**

Run: `node --test test/prune.test.js`
Expected: FAIL (el stub devuelve `undefined`).

- [ ] **Step 3: Implementar `pruneState`** (reemplaza el stub)

```js
function pruneState(state, workshops) {
  const valid = {};
  const known = new Set(workshops.map((w) => `${w.dia}|${w.franja}|${w.id}`));
  for (const key of Object.keys(state)) {
    if (known.has(`${key}|${state[key]}`)) valid[key] = state[key];
  }
  return valid;
}
```

- [ ] **Step 4: Ejecutar el test y verificar que pasa**

Run: `node --test test/prune.test.js`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add logic.js test/prune.test.js
git commit -m "$(printf 'feat: pruneState descarta selecciones obsoletas\n\nCo-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>')"
```

---

## Task 5: `applySelection`

Aplica un clic: selecciona el taller, reemplaza el anterior de la misma celda, o lo deselecciona si se vuelve a clicar. Inmutable (devuelve nuevo objeto).

**Files:**
- Modify: `logic.js` (reemplaza el stub `applySelection`)
- Test: `test/select.test.js`

- [ ] **Step 1: Escribir el test que falla**

```js
// test/select.test.js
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
```

- [ ] **Step 2: Ejecutar el test y verificar que falla**

Run: `node --test test/select.test.js`
Expected: FAIL (el stub devuelve `undefined`).

- [ ] **Step 3: Implementar `applySelection`** (reemplaza el stub)

```js
function applySelection(state, dia, franja, id) {
  const key = `${dia}|${franja}`;
  const next = { ...state };
  if (next[key] === id) {
    delete next[key];
  } else {
    next[key] = id;
  }
  return next;
}
```

- [ ] **Step 4: Ejecutar el test y verificar que pasa**

Run: `node --test test/select.test.js`
Expected: PASS (4 tests).

- [ ] **Step 5: Ejecutar TODA la suite**

Run: `node --test test/`
Expected: PASS (todos los tests de las tasks 1–5).

- [ ] **Step 6: Commit**

```bash
git add logic.js test/select.test.js
git commit -m "$(printf 'feat: applySelection (seleccion, reemplazo y toggle por celda)\n\nCo-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>')"
```

---

## Task 6: Datos de ejemplo (`data.js`)

Datos representativos que el usuario reemplazará por los reales. Incluye 3 días, 2 franjas y al menos un taller `lleno`.

**Files:**
- Create: `data.js`

- [ ] **Step 1: Crear `data.js`**

```js
// data.js — origen unico de verdad de los talleres.
// Reemplaza este contenido por los datos reales del congreso.
// Campos: id (unico, estable), titulo, dia (ISO), franja, ponente, descripcion, sala, cupo, lleno.
const WORKSHOPS = [
  // Lunes 15
  { id: 'landing-cc', titulo: 'Crea tu landing page con Claude Code', dia: '2026-06-15', franja: '09:00-10:30', ponente: 'Enrique Ramírez', descripcion: 'Construye y despliega una landing en una sesión.', sala: 'Salón 101', cupo: 15, lleno: false },
  { id: 'intro-python', titulo: 'Introducción a Python', dia: '2026-06-15', franja: '09:00-10:30', ponente: 'Ana López', descripcion: 'Primeros pasos con Python.', sala: 'Sala 102', cupo: 20, lleno: false },
  { id: 'diseno-ux', titulo: 'Diseño UX', dia: '2026-06-15', franja: '11:00-12:30', ponente: 'Marta Ruiz', descripcion: 'Fundamentos de experiencia de usuario.', sala: 'Sala 103', cupo: 25, lleno: false },
  { id: 'git-github', titulo: 'Git & GitHub', dia: '2026-06-15', franja: '11:00-12:30', ponente: 'Carlos Díaz', descripcion: 'Control de versiones en equipo.', sala: 'Sala 102', cupo: 18, lleno: true },

  // Martes 16
  { id: 'sql-basico', titulo: 'SQL básico', dia: '2026-06-16', franja: '09:00-10:30', ponente: 'Luis Gómez', descripcion: 'Consultas esenciales.', sala: 'Sala 103', cupo: 15, lleno: true },
  { id: 'apis-rest', titulo: 'APIs REST', dia: '2026-06-16', franja: '09:00-10:30', ponente: 'Sofía Pérez', descripcion: 'Diseña y consume APIs.', sala: 'Sala 101', cupo: 15, lleno: false },
  { id: 'ia-gen', titulo: 'IA generativa', dia: '2026-06-16', franja: '11:00-12:30', ponente: 'Pablo Sanz', descripcion: 'Modelos generativos en la práctica.', sala: 'Salón 101', cupo: 30, lleno: false },
  { id: 'cloud-101', titulo: 'Cloud 101', dia: '2026-06-16', franja: '11:00-12:30', ponente: 'Elena Mora', descripcion: 'Introducción a la nube.', sala: 'Sala 102', cupo: 22, lleno: false },

  // Miércoles 17
  { id: 'testing', titulo: 'Testing automatizado', dia: '2026-06-17', franja: '09:00-10:30', ponente: 'Jorge Vidal', descripcion: 'Escribe tests que importan.', sala: 'Sala 103', cupo: 16, lleno: false },
  { id: 'docker', titulo: 'Docker desde cero', dia: '2026-06-17', franja: '09:00-10:30', ponente: 'Nuria Cano', descripcion: 'Contenedores en tu flujo.', sala: 'Sala 102', cupo: 18, lleno: false },
  { id: 'carrera-tech', titulo: 'Tu carrera tech', dia: '2026-06-17', franja: '11:00-12:30', ponente: 'David Roca', descripcion: 'Cómo crecer profesionalmente.', sala: 'Salón 101', cupo: 40, lleno: false },
  { id: 'networking', titulo: 'Networking efectivo', dia: '2026-06-17', franja: '11:00-12:30', ponente: 'Laura Gil', descripcion: 'Conecta con la comunidad.', sala: 'Sala 103', cupo: 30, lleno: false },
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { WORKSHOPS };
}
```

- [ ] **Step 2: Verificar sintácticamente**

Run: `node -e "require('./data.js'); console.log('ok', require('./data.js').WORKSHOPS.length)"`
Expected: `ok 12`

- [ ] **Step 3: Commit**

```bash
git add data.js
git commit -m "$(printf 'feat: datos de ejemplo de talleres (data.js)\n\nCo-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>')"
```

---

## Task 7: `index.html` + CSS funcional de la rejilla

HTML mínimo que carga los scripts y un CSS que ya posiciona la rejilla (sin pulido visual todavía).

**Files:**
- Create: `index.html`
- Create: `styles.css`

- [ ] **Step 1: Crear `index.html`**

```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Talleres del congreso</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <header class="topbar">
    <h1>Elige tus talleres</h1>
    <p>Selecciona un taller por franja en cada uno de los 3 días. Tu elección se guarda en este navegador.</p>
  </header>
  <main id="grid-container"></main>

  <script src="data.js"></script>
  <script src="logic.js"></script>
  <script src="app.js"></script>
</body>
</html>
```

- [ ] **Step 2: Crear `styles.css` con el layout funcional de la rejilla**

```css
:root {
  --accent: #ea580c;
  --accent-soft: #ffedd5;
  --lleno: #b91c1c;
  --border: #ddd;
  --text: #1f2937;
  --muted: #6b7280;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--text);
  background: #fafafa;
}

.topbar { padding: 20px 24px; }
.topbar h1 { margin: 0 0 6px; }
.topbar p { margin: 0; color: var(--muted); }

#grid-container { padding: 0 24px 40px; }

.grid {
  display: grid;
  gap: 10px;
  align-items: start;
  /* grid-template-columns se fija en JS segun el numero de dias */
}

.corner { /* esquina superior izquierda vacia */ }

.day-header {
  text-align: center;
  font-weight: 700;
}

.franja-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
  padding-top: 8px;
}

.slot { display: flex; flex-direction: column; gap: 8px; }

.slot-franja { font-size: 12px; font-weight: 600; color: var(--muted); }

.card {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px;
  background: #fff;
  cursor: pointer;
}

.card-title { font-weight: 600; font-size: 14px; }
.card-meta { font-size: 12px; color: var(--muted); margin-top: 4px; }
```

- [ ] **Step 3: Verificación e2e (MCP de Playwright)**

`browser_navigate` a la URL de la app. Luego `browser_evaluate`:
```js
() => ({
  titulo: document.querySelector('.topbar h1')?.textContent,
  mainVacio: document.getElementById('grid-container').children.length === 0,
})
```
Expected: `{ titulo: 'Elige tus talleres', mainVacio: true }`. El `<main>` está vacío porque `app.js` aún no existe (lo creamos en la Task 8); en `browser_console_messages` puede aparecer un error de carga de `app.js` (esperado en esta task), pero `data.js` y `logic.js` deben cargar sin error.

- [ ] **Step 4: Commit**

```bash
git add index.html styles.css
git commit -m "$(printf 'feat: index.html y CSS funcional de la rejilla\n\nCo-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>')"
```

---

## Task 8: Render de la rejilla (`app.js`)

Construye el DOM en orden día-mayor (para apilar por día en móvil) con colocación explícita en la rejilla (para alinear filas en escritorio). Maneja el estado vacío.

**Files:**
- Create: `app.js`

- [ ] **Step 1: Crear `app.js` con render y estado vacío**

```js
// app.js — DOM, eventos y acceso a localStorage. Usa las funciones puras de logic.js.

function getStorage() {
  try {
    const s = window.localStorage;
    const probe = '__probe__';
    s.setItem(probe, probe);
    s.removeItem(probe);
    return s;
  } catch (e) {
    return null; // modo privado estricto u otro fallo
  }
}

function buildCard(w, dia, franja, selected) {
  const card = document.createElement('div');
  card.className = 'card' + (selected ? ' selected' : '') + (w.lleno ? ' lleno' : '');
  card.dataset.id = w.id;
  card.dataset.dia = dia;
  card.dataset.franja = franja;

  const title = document.createElement('div');
  title.className = 'card-title';
  title.textContent = (selected ? '✓ ' : '') + w.titulo;
  if (w.lleno) {
    const badge = document.createElement('span');
    badge.className = 'badge-lleno';
    badge.textContent = 'LLENO';
    title.appendChild(document.createTextNode(' '));
    title.appendChild(badge);
  }
  card.appendChild(title);

  const meta = document.createElement('div');
  meta.className = 'card-meta';
  meta.textContent = `${w.ponente} · ${w.sala} · ${w.cupo} plazas`;
  card.appendChild(meta);

  return card;
}

function buildGrid(grouped, state) {
  const grid = document.createElement('div');
  grid.className = 'grid';
  grid.style.gridTemplateColumns = `auto repeat(${grouped.dias.length}, 1fr)`;

  const corner = document.createElement('div');
  corner.className = 'corner';
  corner.style.gridRow = '1';
  corner.style.gridColumn = '1';
  grid.appendChild(corner);

  // Orden DOM dia-mayor: cabecera de dia seguida de sus celdas (clave para el apilado movil).
  grouped.dias.forEach((dia, di) => {
    const dh = document.createElement('div');
    dh.className = 'day-header';
    dh.style.gridRow = '1';
    dh.style.gridColumn = String(di + 2);
    dh.textContent = formatDia(dia);
    grid.appendChild(dh);

    grouped.franjas.forEach((franja, fi) => {
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.style.gridRow = String(fi + 2);
      slot.style.gridColumn = String(di + 2);

      const flabel = document.createElement('div');
      flabel.className = 'slot-franja';
      flabel.textContent = franja; // visible solo en movil (CSS)
      slot.appendChild(flabel);

      const key = `${dia}|${franja}`;
      (grouped.cells[key] || []).forEach((w) => {
        slot.appendChild(buildCard(w, dia, franja, state[key] === w.id));
      });
      grid.appendChild(slot);
    });
  });

  // Columna izquierda de etiquetas de franja (visible solo en escritorio, colocada por grid-row).
  grouped.franjas.forEach((franja, fi) => {
    const fl = document.createElement('div');
    fl.className = 'franja-label';
    fl.style.gridRow = String(fi + 2);
    fl.style.gridColumn = '1';
    fl.textContent = franja;
    grid.appendChild(fl);
  });

  return grid;
}

function init() {
  const container = document.getElementById('grid-container');
  if (typeof WORKSHOPS === 'undefined' || !Array.isArray(WORKSHOPS) || WORKSHOPS.length === 0) {
    container.innerHTML = '<p class="empty">No hay talleres disponibles.</p>';
    return;
  }

  const grouped = groupWorkshops(WORKSHOPS);
  const storage = getStorage();
  let state = pruneState(loadState(storage), WORKSHOPS);
  saveState(storage, state); // persiste el estado ya saneado

  function render() {
    container.innerHTML = '';
    container.appendChild(buildGrid(grouped, state));
  }

  render();
}

document.addEventListener('DOMContentLoaded', init);
```

- [ ] **Step 2: Verificación e2e del render (MCP de Playwright)**

`browser_navigate` a la URL. Luego `browser_evaluate`:
```js
() => ({
  dayHeaders: [...document.querySelectorAll('.day-header')].map((e) => e.textContent),
  franjaLabels: [...document.querySelectorAll('.franja-label')].map((e) => e.textContent),
  cards: document.querySelectorAll('.card').length,
  llenos: document.querySelectorAll('.card.lleno .badge-lleno').length,
})
```
Expected: `dayHeaders` = `['Lun 15','Mar 16','Mié 17']`, `franjaLabels` = `['09:00-10:30','11:00-12:30']`, `cards` = `12`, `llenos` = `2`. Comprueba con `browser_console_messages` que no hay errores. Opcional: `browser_take_screenshot` para revisión visual.

- [ ] **Step 3: Verificación e2e del estado vacío (MCP de Playwright)**

En `data.js` cambia temporalmente a `const WORKSHOPS = [];`. `browser_navigate` a la URL y `browser_evaluate`:
```js
() => document.querySelector('#grid-container .empty')?.textContent
```
Expected: `'No hay talleres disponibles.'`. Después **revierte** `data.js` a los datos completos, vuelve a navegar y confirma con el `browser_evaluate` del Step 2 que la rejilla reaparece (`cards` = `12`).

- [ ] **Step 4: Commit**

```bash
git add app.js
git commit -m "$(printf 'feat: render de la rejilla y estado vacio\n\nCo-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>')"
```

---

## Task 9: Interacción de selección + persistencia

Clic en una tarjeta no llena → aplica la selección y la guarda; vuelve a renderizar para reflejar el estado.

**Files:**
- Modify: `app.js:init` (añade el manejador de clic dentro de `init`, tras definir `render`)

- [ ] **Step 1: Añadir el manejador de clic en `init`**

Dentro de `init`, justo después de `render();` (la última línea antes del cierre de la función), añade:

```js
  container.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (!card || card.classList.contains('lleno')) return;
    const { id, dia, franja } = card.dataset;
    state = applySelection(state, dia, franja, id);
    saveState(storage, state);
    render();
  });
```

`init` queda así al final:

```js
  function render() {
    container.innerHTML = '';
    container.appendChild(buildGrid(grouped, state));
  }

  render();

  container.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (!card || card.classList.contains('lleno')) return;
    const { id, dia, franja } = card.dataset;
    state = applySelection(state, dia, franja, id);
    saveState(storage, state);
    render();
  });
}
```

- [ ] **Step 2: Verificación e2e de la selección (MCP de Playwright)**

`browser_navigate` a la URL. Limpia estado: `browser_evaluate` → `() => { localStorage.clear(); return true; }` y vuelve a `browser_navigate`. Luego ejecuta y comprueba cada `browser_evaluate`:

```js
// a) Seleccionar un taller no lleno (landing-cc)
() => { document.querySelector('[data-id="landing-cc"]').click();
        return document.querySelector('[data-id="landing-cc"]').classList.contains('selected'); }
// Expected: true
```
```js
// b) Seleccionar otro de la MISMA celda (intro-python) -> el anterior se desmarca
() => { document.querySelector('[data-id="intro-python"]').click();
        return { landing: document.querySelector('[data-id="landing-cc"]').classList.contains('selected'),
                 intro: document.querySelector('[data-id="intro-python"]').classList.contains('selected') }; }
// Expected: { landing: false, intro: true }
```
```js
// c) Clic de nuevo en el ya marcado -> se desmarca (celda vacia)
() => { document.querySelector('[data-id="intro-python"]').click();
        return document.querySelector('[data-id="intro-python"]').classList.contains('selected'); }
// Expected: false
```
```js
// d) Clic en un taller LLENO (git-github) -> no se selecciona
() => { document.querySelector('[data-id="git-github"]').click();
        return document.querySelector('[data-id="git-github"]').classList.contains('selected'); }
// Expected: false
```

- [ ] **Step 3: Verificación e2e de la persistencia (MCP de Playwright)**

`browser_evaluate` para limpiar y seleccionar, luego recargar y comprobar:
```js
// 1) limpiar + seleccionar landing-cc
() => { localStorage.clear(); return true; }
```
Tras `browser_navigate` (recarga), selecciona y vuelve a navegar:
```js
() => { document.querySelector('[data-id="landing-cc"]').click(); return true; }
```
`browser_navigate` (recarga) y comprueba:
```js
() => ({
  marcado: document.querySelector('[data-id="landing-cc"]').classList.contains('selected'),
  storage: JSON.parse(localStorage.getItem('congreso-seleccion') || '{}'),
})
```
Expected: `marcado` = `true` y `storage` = `{ "2026-06-15|09:00-10:30": "landing-cc" }` (la selección persiste tras recargar).

- [ ] **Step 4: Commit**

```bash
git add app.js
git commit -m "$(printf 'feat: seleccion por clic con persistencia en localStorage\n\nCo-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>')"
```

---

## Task 10: Pulido visual (paleta coral) + responsive

Estilos de seleccionado/lleno con la paleta coral y la media query que apila por día en móvil.

**Files:**
- Modify: `styles.css` (añadir estados visuales y la media query al final)

- [ ] **Step 1: Añadir estados visuales y responsive al final de `styles.css`**

```css
/* --- Estados de tarjeta --- */
.card.selected {
  border: 2px solid var(--accent);
  background: var(--accent-soft);
}

.card.lleno {
  border-style: dashed;
  background: #f7f7f7;
  color: #9ca3af;
  cursor: not-allowed;
}

.badge-lleno {
  background: var(--lleno);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 4px;
  vertical-align: middle;
}

.day-header {
  background: var(--accent);
  color: #fff;
  border-radius: 8px;
  padding: 8px 0;
}

.empty { color: var(--muted); font-size: 16px; }

/* La etiqueta de franja dentro de cada celda solo se usa en movil */
.slot-franja { display: none; }

/* --- Movil: se abandona la rejilla y se apila por dia --- */
@media (max-width: 720px) {
  .grid { display: block; }            /* el orden DOM (dia-mayor) toma el control */
  .corner, .franja-label { display: none; }
  .slot-franja { display: block; }     /* mostramos la franja dentro de cada celda */
  .day-header {
    margin: 18px 0 8px;
    padding: 10px;
  }
  .slot { margin-bottom: 12px; }
}
```

- [ ] **Step 2: Verificación e2e en escritorio (MCP de Playwright)**

`browser_resize` a 1200×800 y `browser_navigate` a la URL. Comprueba estilos computados con `browser_evaluate`:
```js
() => {
  const cs = (sel) => getComputedStyle(document.querySelector(sel));
  document.querySelector('[data-id="ia-gen"]').click(); // marcar uno para ver el estado selected
  return {
    gridDisplay: cs('.grid').display,                              // 'grid'
    franjaLabelVisible: cs('.franja-label').display !== 'none',    // true
    slotFranjaOculta: cs('.slot-franja').display === 'none',       // true
    dayHeaderBg: cs('.day-header').backgroundColor,                // rgb(234, 88, 12)
    selectedBorder: cs('.card.selected').borderTopWidth,           // '2px'
  };
}
```
Expected: `gridDisplay: 'grid'`, `franjaLabelVisible: true`, `slotFranjaOculta: true`, `dayHeaderBg: 'rgb(234, 88, 12)'`, `selectedBorder: '2px'`. Opcional: `browser_take_screenshot` para confirmar visualmente el coral y el badge "LLENO".

- [ ] **Step 3: Verificación e2e en móvil (MCP de Playwright)**

`browser_resize` a 390×800 y `browser_navigate` (recarga). `browser_evaluate`:
```js
() => {
  const cs = (sel) => getComputedStyle(document.querySelector(sel));
  return {
    gridDisplay: cs('.grid').display,                          // 'block' (se apila por dia)
    franjaLabelOculta: cs('.franja-label').display === 'none', // true
    slotFranjaVisible: cs('.slot-franja').display !== 'none',  // true
    cornerOculto: cs('.corner').display === 'none',            // true
  };
}
```
Expected: `gridDisplay: 'block'`, `franjaLabelOculta: true`, `slotFranjaVisible: true`, `cornerOculto: true`. Opcional: `browser_take_screenshot` para confirmar el apilado por día (Lun 15 → Mar 16 → Mié 17).

- [ ] **Step 4: Ejecutar la suite completa de tests (regresión)**

Run: `node --test test/`
Expected: PASS (todos los tests siguen verdes).

- [ ] **Step 5: Commit**

```bash
git add styles.css
git commit -m "$(printf 'feat: paleta coral, estados visuales y layout responsive\n\nCo-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>')"
```

---

## Verificación final (e2e con MCP de Playwright)

Recorrido completo conduciendo el navegador con el MCP (ver "Convención de verificación e2e"). Limpia estado al inicio: `browser_evaluate` → `localStorage.clear()` + recarga.

- [ ] `browser_navigate` a la URL (sin servidor, `file://`); `browser_evaluate` confirma `.card` = 12 y 3 `.day-header`.
- [ ] Seleccionar 1 taller por franja en los 3 días (clic por `data-id`); `browser_evaluate` confirma que cada celda `dia|franja` tiene como máximo 1 `.card.selected`.
- [ ] `browser_navigate` (recarga); las selecciones persisten (`localStorage` y clases `selected` intactas).
- [ ] Clic en un taller `LLENO` (p. ej. `git-github`) no añade `selected`.
- [ ] `browser_resize` a 390×800: `getComputedStyle('.grid').display` = `'block'` (apilado por día).
- [ ] `node --test test/`: toda la suite unitaria en verde.
- [ ] Reemplazar `data.js` por los datos reales del congreso cuando estén disponibles.
