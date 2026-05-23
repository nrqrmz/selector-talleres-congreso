# Selector de talleres del congreso — Diseño

**Fecha:** 2026-05-23
**Estado:** Aprobado el diseño; pendiente revisión del spec por el usuario.

## Resumen

Aplicación web **100% estática** (HTML + CSS + vanilla JS, sin backend ni build) que
permite a un asistente de un congreso de 3 días elegir a qué talleres quiere asistir.
Cada día tiene franjas horarias fijas; en cada franja compiten varios talleres y el
usuario elige **máximo uno por franja y día**. La selección se guarda en `localStorage`
y se restaura al recargar.

## Alcance

### Incluido
- Vista en **rejilla tipo calendario** (columnas = días, filas = franjas).
- Selección de **1 taller por celda** (día + franja), con deselección automática del
  anterior al elegir otro en la misma celda.
- Persistencia de la selección del usuario en `localStorage`.
- Estados visuales: normal, seleccionado, **lleno** (no clicable).
- Diseño responsive: rejilla en escritorio, columnas apiladas por día en móvil.

### Excluido (YAGNI)
- Sin backend, sin base de datos, sin conteo real de inscripciones compartido entre
  usuarios. (`localStorage` es privado de cada navegador/dispositivo.)
- Sin vista resumen "Mi agenda" aparte.
- Sin exportación (PDF, impresión, `.ics`).
- Sin librerías ni frameworks (vanilla JS puro).

## Enfoque técnico

Vanilla JS con archivos separados, sin paso de build ni dependencias. Se abre con
doble clic en `index.html` (funciona vía `file://`).

```
index.html     → estructura base + contenedor de la rejilla
styles.css     → estilos, tema (paleta coral), responsive
data.js        → const WORKSHOPS = [...]  (datos del congreso)
app.js         → render de la rejilla, lógica de selección, persistencia
```

**Por qué `data.js` y no `workshops.json`:** un `fetch()` de JSON está bloqueado por el
navegador cuando la página se abre vía `file://`. Definir los datos como `const WORKSHOPS`
en un `.js` cargado con `<script>` permite abrir la app sin servidor.

## Modelo de datos

Origen único de verdad: array `WORKSHOPS` en `data.js`. Cada taller:

```js
{
  id: "landing-cc",          // string único, estable
  titulo: "Crea tu landing page con Claude Code",
  dia: "2026-06-15",         // ISO; el congreso abarca 15, 16 y 17 de junio de 2026
  franja: "09:00-10:30",     // etiqueta de franja, consistente entre días
  ponente: "Enrique Ramírez",
  descripcion: "Descripción corta del taller.",
  sala: "Salón 101",
  cupo: 15,                  // informativo
  lleno: false               // si true → atenuado y no seleccionable
}
```

> Los datos reales los proporcionará el usuario; aquí solo se fija la **forma**.

### Estado de selección (localStorage)

Clave `congreso-seleccion`, valor JSON con forma:

```js
{ "2026-06-15|09:00-10:30": "landing-cc", "2026-06-16|11:00-12:30": "ia-generativa" }
```

La clave de cada entrada es `"dia|franja"`, garantizando **máximo 1 taller por celda**.

## Lógica de selección

1. Al cargar: leer `WORKSHOPS`, agrupar por `franja` (filas) y `dia` (columnas);
   cada celda contiene los talleres que comparten ese día y franja.
2. Restaurar selección previa desde `localStorage` y marcar los talleres elegidos.
3. Clic en un taller no lleno:
   - Si ya había otro taller seleccionado en la misma celda (`dia|franja`), se
     deselecciona automáticamente.
   - Se marca el nuevo como seleccionado (borde coral + ✓).
   - Se persiste el estado en `localStorage`.
   - Clic sobre el taller ya seleccionado → lo deselecciona (vacía esa celda).
4. Talleres con `lleno: true`: atenuados, sin manejador de clic.

## Diseño visual

- **Paleta: Coral cálido**
  - Acento principal: `#ea580c`
  - Fondo de selección: `#ffedd5`
  - Badge "LLENO": `#b91c1c`
  - Texto principal oscuro sobre fondo claro; bordes neutros `#ddd` para tarjetas no
    seleccionadas.
- **Cabeceras de día**: barra con fondo acento y texto blanco.
- **Tarjeta de taller**: título en negrita + línea secundaria (ponente · sala · cupo).
- **Seleccionado**: borde `#ea580c` (2px) + fondo `#ffedd5` + ✓.

## Responsive

- **Escritorio**: rejilla CSS (`grid`), columna estrecha de etiquetas de franja +
  una columna por día.
- **Móvil** (breakpoint ~720px): se abandona la rejilla de columnas; el contenido se
  reorganiza en una **columna por día apiladas** verticalmente (Día 1, luego Día 2,
  luego Día 3), con sus franjas y talleres, para que las tarjetas no queden diminutas.

## Manejo de errores

- `WORKSHOPS` vacío o ausente → mensaje claro en pantalla ("No hay talleres
  disponibles") en lugar de página en blanco.
- Entrada en `localStorage` que referencia un `id` inexistente en `WORKSHOPS` → se
  ignora silenciosamente al restaurar (no rompe el render).
- `localStorage` no disponible (modo privado estricto) → la app funciona igual sin
  persistencia; los cambios solo viven en memoria durante la sesión.

## Criterios de éxito

- Un usuario puede ver los talleres de los 3 días organizados por franja.
- Puede seleccionar como máximo un taller por franja y día; al elegir otro en la misma
  franja, el anterior se deselecciona solo.
- No puede seleccionar talleres marcados como llenos.
- Al recargar la página, su selección se mantiene.
- Funciona abriendo `index.html` directamente, sin servidor.
- Es usable tanto en escritorio (rejilla) como en móvil (apilado por día).
