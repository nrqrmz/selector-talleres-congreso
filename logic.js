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
function formatDia() {}
function loadState() {}
function saveState() {}
function pruneState() {}
function applySelection() {}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { groupWorkshops, formatDia, loadState, saveState, pruneState, applySelection };
}
