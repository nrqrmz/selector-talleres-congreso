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
  if (!container) return;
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

  container.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (!card || card.classList.contains('lleno')) return;
    const { id, dia, franja } = card.dataset;
    state = applySelection(state, dia, franja, id);
    saveState(storage, state);
    render();
  });
}

document.addEventListener('DOMContentLoaded', init);
