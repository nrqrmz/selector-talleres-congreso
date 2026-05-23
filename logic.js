// logic.js — funciones puras, sin DOM ni window.
function groupWorkshops(workshops = []) {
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
function formatDia(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return `${dias[dt.getUTCDay()]} ${d}`;
}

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
function pruneState(state, workshops) {
  const valid = {};
  const known = new Set(workshops.map((w) => `${w.dia}|${w.franja}|${w.id}`));
  for (const key of Object.keys(state)) {
    if (known.has(`${key}|${state[key]}`)) valid[key] = state[key];
  }
  return valid;
}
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

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { groupWorkshops, formatDia, loadState, saveState, pruneState, applySelection };
}
