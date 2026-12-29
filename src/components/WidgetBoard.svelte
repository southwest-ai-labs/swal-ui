<script>
  /**
   * WidgetBoard — Tablero de widgets con varias vistas, que cada persona ordena a su gusto.
   *
   * - Arrastrar con ratón, dedo o teclado (flechas sobre el tirador), y botones «antes / después».
   * - Ancho, alto, color y opciones propias por widget; densidad y estilo por vista.
   * - Se guarda en el navegador (`storageKey`) y se puede deshacer o restaurar.
   *
   * La app pone los datos con el snippet `widget(id, { options, item, editing })`.
   */
  import { onMount, tick } from 'svelte';
  import {
    BOARD_COLUMNS,
    BOARD_HEIGHTS,
    BOARD_WIDTHS,
    loadBoard,
    moveWidget,
    nearestWidth,
    packBoard,
    resolveItems,
    resolveOptions,
    saveBoard,
  } from '../lib/board.js';
  import Icon from './Icon.svelte';

  const LABELS = {
    views: 'Vista del panel',
    organize: 'Organizar',
    done: 'Listo',
    hint: 'Arrastra para ordenar. También puedes enfocar el tirador y usar las flechas.',
    add: 'Añadir',
    allShown: 'Ya están todos los widgets en esta vista.',
    undo: 'Deshacer',
    reset: 'Restaurar vista',
    density: 'Densidad',
    comfortable: 'Amplia',
    compact: 'Compacta',
    surface: 'Estilo',
    cards: 'Tarjetas',
    lines: 'Líneas',
    move: 'Mover',
    configure: 'Configurar',
    width: 'Ancho',
    height: 'Alto',
    color: 'Color',
    neutral: 'Neutro',
    track: 'Color',
    fill: 'Rellenar con el color',
    before: 'Mover antes',
    after: 'Mover después',
    remove: 'Quitar de la vista',
    close: 'Cerrar',
    resize: 'Cambiar tamaño',
    empty: 'Esta vista está vacía. Añade un widget de la lista.',
    notSaved: 'El navegador no dejó guardar los cambios: se perderán al cerrar.',
    position: (title, at, total) => `${title}: posición ${at} de ${total}`,
    removed: (title) => `${title} ya no está en esta vista`,
    added: (title) => `${title} añadido al final`,
  };
  const WIDTH_NAMES = { 3: '¼', 4: '⅓', 6: '½', 8: '⅔', 12: '1' };
  const GRIP = ['M9 6h.01', 'M15 6h.01', 'M9 12h.01', 'M15 12h.01', 'M9 18h.01', 'M15 18h.01'];
  const TUNE = ['M4 7h9', 'M17 7h3', 'M15 5v4', 'M4 17h3', 'M11 17h9', 'M9 15v4'];
  const ARROW = ['M7 17L17 7', 'M9 7h8v8'];

  let {
    widgets = [],
    views = [],
    storageKey = 'swal-board',
    view = $bindable(''),
    editing = $bindable(false),
    widget,
    lead = undefined,
    testid = 'widget',
    gridTestid = 'widget-board',
    labels = {},
    onviewchange = undefined,
    onremove = undefined,
  } = $props();

  const uid = $props.id();
  const t = $derived({ ...LABELS, ...labels });

  let saved = $state.raw({ boards: {}, removed: {}, surfaces: {}, density: 'comfortable' });
  let history = $state.raw([]);
  let menuFor = $state('');
  let menuAt = $state.raw({ top: 0, left: 0 });
  let dragging = $state('');
  let status = $state('');
  let failed = $state(false);
  let root;
  let grid = $state();
  let menu = $state();

  const current = $derived(views.find((v) => v.id === view) ?? views[0]);
  const defs = $derived(new Map(widgets.map((w) => [w.id, w])));
  const items = $derived(current ? resolveItems(saved.boards[current.id] ?? current.items, widgets, saved.removed[current.id]) : []);
  const surface = $derived(saved.surfaces[current?.id] ?? current?.surface ?? 'cards');
  const missing = $derived(widgets.filter((w) => !items.some((i) => i.id === w.id)));
  const places = $derived.by(() => {
    const out = new Map(items.map((i) => [i.id, '']));
    for (const [size, cols] of Object.entries(BOARD_COLUMNS)) {
      const s = size[0];
      for (const p of packBoard(items, cols)) {
        out.set(p.id, `${out.get(p.id)}--${s}c:${p.x + 1}/span ${p.w};--${s}r:${p.y + 1}/span ${p.h};`);
      }
    }
    return out;
  });
  const menuItem = $derived(items.find((i) => i.id === menuFor));

  onMount(() => {
    const stored = loadBoard(storageKey);
    if (!stored) return;
    saved = {
      boards: stored.boards,
      removed: stored.removed ?? {},
      surfaces: stored.surfaces ?? {},
      density: stored.density === 'compact' ? 'compact' : 'comfortable',
    };
    if (views.some((v) => v.id === stored.view)) view = stored.view;
  });

  const calm = () => matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
  const cells = () => (grid ? [...grid.querySelectorAll(':scope > [data-widget]')] : []);

  /** Cambia el tablero y desliza cada widget desde donde se veía hasta su sitio nuevo. */
  async function glide(change) {
    const before = new Map(cells().map((el) => [el.dataset.widget, el.getBoundingClientRect()]));
    change();
    await tick();
    const now = cells();
    for (const el of now) for (const a of el.getAnimations?.() ?? []) if (a.id === 'glide') a.cancel();
    if (calm()) return;
    const after = now.map((el) => el.getBoundingClientRect());
    now.forEach((el, i) => {
      const from = before.get(el.dataset.widget);
      const to = after[i];
      const frames = from
        ? [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: 'none' }]
        : [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }];
      if (from && from.left === to.left && from.top === to.top) return;
      el.animate?.(frames, { id: 'glide', duration: 320, easing: 'cubic-bezier(.32,.72,0,1)' });
    });
  }

  function store(next) {
    saved = next;
    failed = !saveBoard(storageKey, { ...next, view: current.id });
  }

  function write(nextItems, extra = {}) {
    // Un widget que ahora no está disponible (otro permiso, otro dato) conserva su sitio guardado.
    const lost = (saved.boards[current.id] ?? []).filter((i) => !defs.has(i.id));
    store({ ...saved, ...extra, boards: { ...saved.boards, [current.id]: [...nextItems, ...lost] } });
  }

  function remember() {
    history = [...history.slice(-19), { view: current.id, saved }];
  }

  function update(id, patch) {
    remember();
    void glide(() => write(items.map((i) => (i.id === id ? { ...i, ...patch } : i))));
  }

  function setOption(id, key, value) {
    const item = items.find((i) => i.id === id);
    update(id, { options: { ...item.options, [key]: value } });
  }

  function step(id, to) {
    const next = moveWidget(items, id, to);
    if (next !== items) {
      remember();
      void glide(() => write(next));
    }
    status = t.position(defs.get(id).title, next.findIndex((i) => i.id === id) + 1, next.length);
  }

  async function remove(id) {
    const title = defs.get(id).title;
    menuFor = '';
    remember();
    await glide(() => {
      write(items.filter((i) => i.id !== id), {
        removed: { ...saved.removed, [current.id]: [...new Set([...(saved.removed[current.id] ?? []), id])] },
      });
      // Se queda en modo organizar: ahí están «Deshacer» y la lista para volver a ponerlo.
      editing = true;
    });
    status = t.removed(title);
    onremove?.(id);
    root?.querySelector('[data-undo]')?.focus();
  }

  function add(id) {
    const def = defs.get(id);
    remember();
    void glide(() =>
      write([...items, ...resolveItems([{ id }], [def])], {
        removed: { ...saved.removed, [current.id]: (saved.removed[current.id] ?? []).filter((x) => x !== id) },
      }),
    );
    status = t.added(def.title);
  }

  async function undo() {
    const last = history.at(-1);
    if (!last) return;
    history = history.slice(0, -1);
    await glide(() => {
      view = last.view;
      store(last.saved);
    });
  }

  function reset() {
    remember();
    const drop = (map) => Object.fromEntries(Object.entries(map).filter(([k]) => k !== current.id));
    void glide(() => store({ ...saved, boards: drop(saved.boards), removed: drop(saved.removed), surfaces: drop(saved.surfaces) }));
  }

  export function show(id) {
    if (id === current.id || !views.some((v) => v.id === id)) return;
    menuFor = '';
    void glide(() => {
      view = id;
      failed = !saveBoard(storageKey, { ...saved, view: id });
    });
    onviewchange?.(id);
  }

  // ── Menú de un widget ──────────────────────────────────────────────────────
  async function openMenu(id, button) {
    if (menuFor === id) return closeMenu();
    const b = button.getBoundingClientRect();
    const r = root.getBoundingClientRect();
    const width = 300;
    menuAt = { top: b.bottom - r.top + 6, left: Math.max(0, Math.min(b.right - r.left - width, r.width - width)) };
    menuFor = id;
    await tick();
    // Si no cabe debajo, sube lo justo para verse entero.
    const spare = innerHeight - 12 - (b.bottom + 6 + (menu?.offsetHeight ?? 0));
    if (spare < 0) menuAt = { ...menuAt, top: menuAt.top + Math.max(spare, 12 - b.bottom - 6) };
    menu?.querySelector('button')?.focus({ preventScroll: true });
  }

  function closeMenu() {
    const id = menuFor;
    menuFor = '';
    if (id) grid?.querySelector(`[data-widget="${CSS.escape(id)}"] [data-tune]`)?.focus({ preventScroll: true });
  }

  function onwindowpointerdown(e) {
    if (menuFor && !menu?.contains(e.target) && !e.target.closest?.('[data-tune]')) menuFor = '';
  }

  function onkeydown(e) {
    if (e.key !== 'Escape') return;
    if (cancelDrag) {
      e.preventDefault();
      cancelDrag();
    } else if (menuFor) {
      e.preventDefault();
      closeMenu();
    } else if (editing && root.contains(document.activeElement)) editing = false;
  }

  function ongripkey(e, id) {
    const at = items.findIndex((i) => i.id === id);
    const rtl = getComputedStyle(grid).direction === 'rtl';
    const to = {
      ArrowUp: at - 1,
      ArrowDown: at + 1,
      ArrowLeft: rtl ? at + 1 : at - 1,
      ArrowRight: rtl ? at - 1 : at + 1,
      Home: 0,
      End: items.length - 1,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    step(id, to);
  }

  // ── Arrastre ───────────────────────────────────────────────────────────────
  let cancelDrag = null;

  /** Copia del widget que sigue al puntero mientras el original marca el hueco. */
  function lift(cell) {
    const box = cell.getBoundingClientRect();
    const ghost = cell.cloneNode(true);
    ghost.removeAttribute('data-widget');
    ghost.removeAttribute('data-testid');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    for (const el of ghost.querySelectorAll('[id]')) el.removeAttribute('id');
    ghost.classList.add('ghost');
    ghost.style.width = `${box.width}px`;
    ghost.style.height = `${box.height}px`;
    root.append(ghost);
    return { ghost, box };
  }

  function startDrag(e, id) {
    if (e.button !== 0 || cancelDrag) return;
    const onGrip = e.target.closest('[data-grip]');
    if (!onGrip && (!editing || e.pointerType !== 'mouse' || e.target.closest('button, a, input, select'))) return;
    e.preventDefault();
    menuFor = '';
    const cell = e.currentTarget;
    const { ghost, box } = lift(cell);
    const grab = { x: e.clientX - box.left, y: e.clientY - box.top };
    const start = saved;
    let pointer = { x: e.clientX, y: e.clientY };
    let last = '';
    let frame = 0;
    dragging = id;
    remember();

    const follow = () => {
      const r = root.getBoundingClientRect();
      ghost.style.translate = `${pointer.x - grab.x - r.left}px ${pointer.y - grab.y - r.top}px`;
    };
    const aim = () => {
      const g = grid.getBoundingClientRect();
      const x = pointer.x - g.left;
      const y = pointer.y - g.top;
      // offsetLeft ignora la animación en curso: se apunta al sitio final, no a lo que se está moviendo.
      const over = cells().find((el) => x >= el.offsetLeft && x < el.offsetLeft + el.offsetWidth && y >= el.offsetTop && y < el.offsetTop + el.offsetHeight);
      const target = over?.dataset.widget ?? '';
      if (target === last) return;
      last = target;
      if (!target || target === id) return;
      const next = moveWidget(items, id, items.findIndex((i) => i.id === target));
      void glide(() => write(next));
    };
    const scroll = () => {
      const edge = 72;
      const speed = pointer.y < edge ? pointer.y - edge : pointer.y > innerHeight - edge ? pointer.y - innerHeight + edge : 0;
      if (speed) {
        scrollBy(0, speed / 5);
        follow();
        aim();
      }
      frame = requestAnimationFrame(scroll);
    };
    const onmove = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      pointer = { x: ev.clientX, y: ev.clientY };
      follow();
      aim();
    };
    const finish = async (keep) => {
      cancelAnimationFrame(frame);
      removeEventListener('pointermove', onmove);
      removeEventListener('pointerup', onup);
      removeEventListener('pointercancel', oncancel);
      cancelDrag = null;
      if (!keep) void glide(() => store(start));
      if (!keep || saved === start) history = history.slice(0, -1);
      else status = t.position(defs.get(id).title, items.findIndex((i) => i.id === id) + 1, items.length);
      await tick();
      const slot = grid?.querySelector(`[data-widget="${CSS.escape(id)}"]`);
      if (slot && !calm() && ghost.animate) {
        const r = root.getBoundingClientRect();
        const g = grid.getBoundingClientRect();
        await ghost
          .animate({ translate: `${g.left - r.left + slot.offsetLeft}px ${g.top - r.top + slot.offsetTop}px`, rotate: '0deg', scale: 1 }, { duration: 220, easing: 'cubic-bezier(.32,.72,0,1)' })
          .finished.catch(() => {});
      }
      ghost.remove();
      dragging = '';
    };
    const onup = (ev) => ev.pointerId === e.pointerId && void finish(true);
    const oncancel = (ev) => ev.pointerId === e.pointerId && void finish(false);
    cancelDrag = () => void finish(false);
    addEventListener('pointermove', onmove);
    addEventListener('pointerup', onup);
    addEventListener('pointercancel', oncancel);
    follow();
    frame = requestAnimationFrame(scroll);
  }

  function startResize(e, id) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const cell = e.currentTarget.closest('[data-widget]');
    const box = cell.getBoundingClientRect();
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const col = grid.getBoundingClientRect().width / cols;
    const row = parseFloat(getComputedStyle(grid).getPropertyValue('--row-px')) || 150;
    const dir = getComputedStyle(grid).direction === 'rtl' ? -1 : 1;
    remember();
    const start = saved;
    const onmove = (ev) => {
      const w = nearestWidth(Math.round((box.width + dir * (ev.clientX - e.clientX)) / col) * (12 / cols), defs.get(id).minWidth);
      const h = Math.min(4, Math.max(1, Math.round((box.height + ev.clientY - e.clientY) / row)));
      const item = items.find((i) => i.id === id);
      if (item.w !== w || item.h !== h) void glide(() => write(items.map((i) => (i.id === id ? { ...i, w, h } : i))));
    };
    const stop = () => {
      removeEventListener('pointermove', onmove);
      removeEventListener('pointerup', stop);
      removeEventListener('pointercancel', stop);
      if (saved === start) history = history.slice(0, -1);
    };
    addEventListener('pointermove', onmove);
    addEventListener('pointerup', stop);
    addEventListener('pointercancel', stop);
  }
</script>

<svelte:window onpointerdown={onwindowpointerdown} {onkeydown} />

{#snippet choice(label, options, value, pick)}
  <div class="row">
    <span id="{uid}-{label}">{label}</span>
    <div class="seg" role="group" aria-labelledby="{uid}-{label}">
      {#each options as o (o.value)}
        <button type="button" aria-pressed={value === o.value} onclick={() => pick(o.value)}>{o.label}</button>
      {/each}
    </div>
  </div>
{/snippet}

<div class="swal-board" bind:this={root} data-density={saved.density} data-surface={surface} class:editing class:lifting={dragging !== ''}>
  <div class="head">
  <div class="top">
    <div class="lead">{@render lead?.()}</div>
    <div class="tools">
      {#if views.length > 1}
        <div class="seg views" role="group" aria-label={t.views}>
          {#each views as v (v.id)}
            <button type="button" aria-pressed={v.id === current?.id} title={v.description} data-testid="board-view-{v.id}" onclick={() => show(v.id)}>{v.label}</button>
          {/each}
        </div>
      {/if}
      <button type="button" class="organize" class:on={editing} aria-pressed={editing} data-testid="board-organize" onclick={() => { editing = !editing; menuFor = ''; }}>
        <Icon paths={TUNE} size={17} /><span>{editing ? t.done : t.organize}</span>
      </button>
    </div>
  </div>

  {#if editing}
    <div class="tray" data-testid="board-tray">
      <p class="hint">{t.hint}</p>
      <div class="set">
        {@render choice(t.surface, [{ value: 'cards', label: t.cards }, { value: 'lines', label: t.lines }], surface, (v) => { remember(); store({ ...saved, surfaces: { ...saved.surfaces, [current.id]: v } }); })}
        {@render choice(t.density, [{ value: 'comfortable', label: t.comfortable }, { value: 'compact', label: t.compact }], saved.density, (v) => { remember(); void glide(() => store({ ...saved, density: v })); })}
        <div class="acts">
          <button type="button" class="plain" data-undo data-testid="board-undo" disabled={history.length === 0} onclick={undo}>{t.undo}</button>
          <button type="button" class="plain" data-testid="board-reset" onclick={reset}>{t.reset}</button>
        </div>
      </div>
      <div class="gallery" data-scroll-x role="group" aria-label={t.add}>
        {#each missing as w (w.id)}
          <button type="button" class="offer" style:--tone="var(--studio-{w.tone || 0}, var(--swal-text-muted))" data-testid="board-add-{w.id}" onclick={() => add(w.id)}>
            <i aria-hidden="true"></i><b><span class="sr">{t.add} </span>{w.title}</b>{#if w.description}<small>{w.description}</small>{/if}
          </button>
        {:else}
          <p class="hint">{t.allShown}</p>
        {/each}
      </div>
    </div>
  {/if}
  {#if failed}<p class="failed" role="alert">{t.notSaved}</p>{/if}
  </div>

  <div class="hold">
    <div class="grid" bind:this={grid} data-testid={gridTestid}>
      {#each items as item (item.id)}
        {@const def = defs.get(item.id)}
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -- con ratón se arrastra toda la pieza; el teclado usa el tirador -->
        <article
          class="cell"
          class:fill={item.fill && item.tone > 0}
          class:slot={dragging === item.id}
          data-widget={item.id}
          data-testid="{testid}-{item.id}"
          aria-labelledby="{uid}-{item.id}"
          style="{places.get(item.id)}--w-mark:var(--studio-{item.tone},var(--swal-text));--w-field:var(--studio-{item.tone}-field,var(--swal-surface))"
          onpointerdown={(e) => startDrag(e, item.id)}
        >
          <header>
            <button type="button" class="grip" data-grip aria-label="{t.move} {def.title}" title={t.move} onkeydown={(e) => ongripkey(e, item.id)}><Icon paths={GRIP} size={16} strokeWidth={2.6} /></button>
            {#if item.tone > 0}<i class="dot" aria-hidden="true"></i>{/if}
            <h2 id="{uid}-{item.id}">{def.title}</h2>
            <button type="button" class="tune" data-tune aria-label="{t.configure} {def.title}" title={t.configure} aria-expanded={menuFor === item.id} data-testid="tune-{item.id}" onclick={(e) => openMenu(item.id, e.currentTarget)}><Icon paths={TUNE} size={16} /></button>
            {#if def.href}<a class="go" href={def.href} title={def.linkLabel}><span>{def.linkLabel ?? def.title}</span><Icon paths={ARROW} size={15} /></a>{/if}
          </header>
          <div class="body" inert={editing}>{@render widget?.(item.id, { options: resolveOptions(def, item.options), item, editing })}</div>
          {#if editing}<span class="corner" title={t.resize} aria-hidden="true" onpointerdown={(e) => startResize(e, item.id)}></span>{/if}
        </article>
      {:else}
        <p class="none">{t.empty}</p>
      {/each}
    </div>
  </div>

  {#if menuItem}
    {@const def = defs.get(menuItem.id)}
    {@const at = items.findIndex((i) => i.id === menuItem.id)}
    {@const values = resolveOptions(def, menuItem.options)}
    <div class="menu" role="dialog" aria-label="{t.configure} {def.title}" bind:this={menu} style:top="{menuAt.top}px" style:left="{menuAt.left}px" data-testid="board-menu">
      <div class="menu-head"><strong>{def.title}</strong><button type="button" class="plain" onclick={closeMenu}>{t.close}</button></div>
      {#each def.options ?? [] as o (o.key)}
        {#if o.type === 'toggle'}
          <label class="row"><span>{o.label}</span><input type="checkbox" role="switch" class="switch" checked={values[o.key]} onchange={(e) => setOption(def.id, o.key, e.currentTarget.checked)} /></label>
        {:else}
          {@render choice(o.label, o.choices, values[o.key], (v) => setOption(def.id, o.key, v))}
        {/if}
      {/each}
      <div class="wide-only">{@render choice(t.width, BOARD_WIDTHS.filter((w) => w >= (def.minWidth ?? 3)).map((w) => ({ value: w, label: WIDTH_NAMES[w] })), nearestWidth(menuItem.w, def.minWidth), (w) => update(def.id, { w }))}</div>
      <div class="wide-only">{@render choice(t.height, BOARD_HEIGHTS.map((h) => ({ value: h, label: String(h) })), menuItem.h, (h) => update(def.id, { h }))}</div>
      <div class="row">
        <span id="{uid}-tone">{t.color}</span>
        <div class="tones" role="group" aria-labelledby="{uid}-tone">
          {#each [0, 1, 2, 3, 4, 5, 6] as n (n)}
            <button type="button" aria-label={n ? `${t.track} ${n}` : t.neutral} aria-pressed={menuItem.tone === n} style:--tone="var(--studio-{n}-field, var(--swal-text-muted))" onclick={() => update(def.id, { tone: n })}></button>
          {/each}
        </div>
      </div>
      <label class="row" class:off={menuItem.tone === 0}><span>{t.fill}</span><input type="checkbox" role="switch" class="switch" disabled={menuItem.tone === 0} checked={menuItem.fill} onchange={(e) => update(def.id, { fill: e.currentTarget.checked })} /></label>
      <div class="foot">
        <button type="button" class="plain" disabled={at === 0} onclick={() => step(def.id, at - 1)}>{t.before}</button>
        <button type="button" class="plain" disabled={at === items.length - 1} onclick={() => step(def.id, at + 1)}>{t.after}</button>
        <button type="button" class="plain bad" data-testid="board-remove" onclick={() => remove(def.id)}>{t.remove}</button>
      </div>
    </div>
  {/if}
  <p class="sr" role="status" aria-live="polite">{status}</p>
</div>

<style>
  .swal-board { --gap: 12px; --pad: 16px; --row-px: 150px; position: relative; min-inline-size: 0; color: var(--swal-text); font-family: var(--swal-font); }
  /* El contenedor no es la raíz: ahí atraparía la hoja inferior, que es `position: fixed` */
  .head { container: swal-board / inline-size; }
  .swal-board[data-density='compact'] { --gap: 8px; --pad: 12px; --row-px: 122px; }
  .swal-board :global(:focus-visible) { outline: 2px solid var(--studio-focus, currentColor); outline-offset: 2px; }
  .sr { position: absolute; inline-size: 1px; block-size: 1px; margin: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  p { margin: 0; }
  button, input { font: inherit; color: inherit; }
  button { cursor: pointer; }
  button:disabled { opacity: .4; cursor: default; }

  /* Cabecera: el titular a un lado, las vistas al otro */
  .top { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 14px 24px; margin-block-end: 18px; }
  .lead { flex: 1 1 320px; min-inline-size: 0; }
  .tools { display: flex; align-items: center; gap: 8px; min-inline-size: 0; }
  .seg { display: flex; min-inline-size: 0; padding: 3px; gap: 2px; border-radius: 10px; background: var(--swal-accent-muted); }
  .seg button { flex: 1 1 auto; min-inline-size: 34px; min-block-size: 30px; padding: 0 12px; border: 0; border-radius: 7px; background: none; color: var(--swal-text-secondary); font-size: .84rem; font-weight: 600; white-space: nowrap; }
  .seg button:hover { color: var(--swal-text); }
  .seg button[aria-pressed='true'] { background: var(--swal-surface-active); color: var(--swal-text); box-shadow: 0 0 0 1px var(--swal-border-light), var(--swal-shadow-sm); }
  :global([data-theme$='light']) .seg button[aria-pressed='true'] { background: var(--swal-surface); }
  .organize { display: inline-flex; align-items: center; gap: 7px; min-block-size: 36px; padding: 0 12px; border: 1px solid var(--swal-border-light); border-radius: 10px; background: none; font-size: .84rem; font-weight: 600; white-space: nowrap; }
  .organize:hover { background: var(--swal-hover); }
  .organize.on { background: var(--swal-accent); border-color: var(--swal-accent); color: var(--swal-on-accent); }

  /* Bandeja de organizar */
  .tray { display: grid; gap: 12px; margin-block-end: 14px; padding: 14px 16px; border: 1px solid var(--swal-border-light); border-radius: 14px; background: var(--swal-surface); }
  .hint { color: var(--swal-text-secondary); font-size: .86rem; }
  .set { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 22px; }
  .set .row { padding: 0; border: 0; gap: 10px; }
  .acts { display: flex; gap: 4px; margin-inline-start: auto; }
  .plain { min-block-size: 32px; padding: 0 10px; border: 0; border-radius: 8px; background: none; color: var(--swal-text); font-size: .84rem; font-weight: 600; }
  .plain:hover:enabled { background: var(--swal-hover); }
  .plain.bad { color: var(--swal-danger); }
  .gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr)); gap: 8px; }
  .offer { display: grid; grid-template-columns: auto minmax(0, 1fr); align-content: start; gap: 1px 9px; padding: 10px 12px; border: 1px dashed var(--swal-border-strong); border-radius: 10px; background: none; text-align: start; font-size: .87rem; }
  .offer:hover { background: var(--swal-hover); border-style: solid; }
  .offer i { align-self: center; inline-size: 9px; block-size: 9px; border-radius: 3px; background: var(--tone); }
  .offer b { font-weight: 650; }
  .offer small { grid-column: 2; color: var(--swal-text-muted); font-size: .8rem; line-height: 1.35; }
  .failed { margin-block-end: 12px; padding: 10px 14px; border-radius: 10px; background: var(--swal-danger-muted); font-size: .88rem; }

  /* Rejilla: 2, 6 o 12 columnas según el ancho del tablero, no el de la ventana */
  .hold { container: swal-board-grid / inline-size; }
  .grid { position: relative; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: minmax(124px, auto); gap: var(--gap); }
  .cell { grid-column: var(--sc); grid-row: var(--sr); }
  @container swal-board-grid (min-width: 620px) {
    .grid { grid-template-columns: repeat(6, minmax(0, 1fr)); grid-auto-rows: minmax(var(--row-px), auto); }
    .cell { grid-column: var(--mc); grid-row: var(--mr); }
  }
  @container swal-board-grid (min-width: 900px) {
    .grid { grid-template-columns: repeat(12, minmax(0, 1fr)); }
    .cell { grid-column: var(--wc); grid-row: var(--wr); }
  }
  .none { grid-column: 1 / -1; display: grid; place-items: center; padding: 24px; border: 1px dashed var(--swal-border-strong); border-radius: 14px; color: var(--swal-text-secondary); text-align: center; }

  .cell { position: relative; display: flex; flex-direction: column; min-inline-size: 0; border-radius: 14px; background: var(--swal-surface); box-shadow: inset 0 0 0 1px var(--swal-border); }
  .cell > header { display: flex; align-items: center; gap: 8px; min-block-size: 44px; padding-inline: var(--pad) 8px; }
  .dot { flex: none; inline-size: 8px; block-size: 8px; border-radius: 2.5px; background: var(--w-mark); }
  .cell h2 { flex: 1; min-inline-size: 0; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .84rem; font-weight: 600; letter-spacing: 0; color: var(--swal-text-secondary); }
  .body { container: swal-widget / inline-size; flex: 1; min-inline-size: 0; display: flex; flex-direction: column; padding: 2px var(--pad) var(--pad); }
  .body > :global(*) { min-inline-size: 0; }
  .go { flex: none; display: inline-flex; align-items: center; gap: 4px; min-block-size: 32px; min-inline-size: 32px; justify-content: center; padding-inline: 7px; border-radius: 8px; color: var(--swal-text-muted); font-size: .8rem; font-weight: 600; text-decoration: none; }
  .go:hover { background: var(--swal-hover); color: var(--swal-text); }
  .go span { white-space: nowrap; }
  :global([dir='rtl']) .go :global(svg) { scale: -1 1; }

  /* Tirador y ajustes: aparecen al acercarse; en pantallas táctiles, solo al organizar */
  .grip, .tune { flex: none; display: grid; place-items: center; inline-size: 26px; block-size: 28px; padding: 0; border: 0; border-radius: 7px; background: none; color: var(--swal-text-muted); }
  .grip { position: absolute; inset-inline-start: calc((var(--pad) - 20px) / 2); inline-size: 20px; cursor: grab; touch-action: none; opacity: 0; transition: opacity .12s; }
  .tune { opacity: 0; inline-size: 0; margin-inline-start: -8px; transition: opacity .12s; }
  :is(.grip, .tune):hover { background: var(--swal-hover); color: var(--swal-text); }
  .cell > header { transition: padding .18s var(--studio-ease, ease); }
  .cell:hover > header, .cell > header:has(:focus-visible), .editing .cell > header { padding-inline-start: calc(var(--pad) + 14px); }
  .cell:hover :is(.grip, .tune), .cell > header:has(:focus-visible) :is(.grip, .tune), .tune[aria-expanded='true'], .editing :is(.grip, .tune) { opacity: 1; }
  .cell:hover .tune, .cell > header:has(:focus-visible) .tune, .tune[aria-expanded='true'], .editing .tune { inline-size: 26px; margin-inline-start: 0; }
  @media (hover: none) {
    .swal-board:not(.editing) :is(.grip, .tune) { display: none; }
    .swal-board:not(.editing) .cell > header { padding-inline-start: var(--pad); }
    .cell .grip { inset-inline-start: 0; inline-size: 44px; block-size: 44px; }
    .editing .cell > header { padding-inline-start: 44px; }
    .editing .cell .tune { inline-size: 44px; block-size: 44px; }
    .go, .seg button, .organize, .plain { min-block-size: 44px; }
    .go { min-inline-size: 44px; }
  }

  .editing .cell { cursor: grab; user-select: none; }
  .editing .cell .body { opacity: .72; }
  .editing .cell .go { display: none; }
  .lifting { user-select: none; cursor: grabbing; }
  .slot { background: none; box-shadow: none; outline: 1.5px dashed var(--swal-border-strong); outline-offset: -1.5px; }
  .slot > * { visibility: hidden; }
  .swal-board > :global(.ghost) { position: absolute; inset-block-start: 0; inset-inline-start: auto; left: 0; z-index: 20; margin: 0; pointer-events: none; rotate: 1.1deg; scale: 1.015; box-shadow: inset 0 0 0 1px var(--swal-border-strong), var(--swal-shadow-lg); }
  .corner { position: absolute; inset-block-end: 0; inset-inline-end: 0; inline-size: 26px; block-size: 26px; cursor: nwse-resize; touch-action: none; }
  .corner::after { content: ''; position: absolute; inset-block-end: 6px; inset-inline-end: 6px; inline-size: 9px; block-size: 9px; border: solid var(--swal-text-muted); border-width: 0 2px 2px 0; border-end-end-radius: 5px; }
  :global([dir='rtl']) .corner { cursor: nesw-resize; }
  :global([dir='rtl']) .corner::after { border-width: 0 0 2px 2px; }

  /* Campo de color: el texto y las marcas pasan a tinta. Si el contenido se declara `data-quiet`, no se rellena */
  .cell.fill:not(.slot, :has(:global([data-quiet]))) {
    --swal-text: var(--studio-field-ink); --swal-text-secondary: color-mix(in srgb, var(--studio-field-ink) 86%, var(--w-field)); --swal-text-muted: color-mix(in srgb, var(--studio-field-ink) 80%, var(--w-field));
    --swal-border: color-mix(in srgb, var(--studio-field-ink) 18%, transparent); --swal-border-light: color-mix(in srgb, var(--studio-field-ink) 24%, transparent); --swal-border-strong: color-mix(in srgb, var(--studio-field-ink) 38%, transparent);
    --swal-hover: color-mix(in srgb, var(--studio-field-ink) 10%, transparent); --swal-accent-muted: color-mix(in srgb, var(--studio-field-ink) 13%, transparent); --swal-surface: var(--w-field); --swal-surface-elevated: var(--w-field);
    --swal-success: var(--studio-field-ink); --swal-warning: var(--studio-field-ink); --swal-danger: var(--studio-field-ink); --studio-focus: var(--studio-field-ink); --w-mark: var(--studio-field-ink) !important;
    background: var(--w-field); color: var(--studio-field-ink); box-shadow: none;
  }
  .cell.fill:not(:has(:global([data-quiet]))) .dot { display: none; }

  /* Estilo «Líneas»: sin cajas, separadas por un filete como las pistas de un montaje */
  [data-surface='lines'] .cell:not(.fill, .slot) { border-radius: 0; background: none; box-shadow: inset 0 1px 0 var(--swal-border-light); }
  [data-surface='lines'] .cell:not(.fill) > header, [data-surface='lines'] .cell:not(.fill) .body { padding-inline: 0; }
  [data-surface='lines'] .grid { column-gap: calc(var(--gap) * 2.4); }
  [data-surface='lines'] .cell:not(.fill):hover > header, [data-surface='lines'] .cell:not(.fill) > header:has(:focus-visible), [data-surface='lines'].editing .cell:not(.fill) > header { padding-inline-start: 24px; }
  [data-surface='lines'] .cell:not(.fill) .grip { inset-inline-start: 0; }

  /* Ajustes de un widget: junto a él, o como hoja inferior en el teléfono */
  .menu { position: absolute; z-index: 30; inline-size: 300px; padding: 6px 14px 8px; border-radius: 14px; background: var(--swal-surface); box-shadow: 0 0 0 1px var(--swal-border-light), var(--swal-shadow-lg); font-size: .86rem; }
  .menu-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-block-size: 42px; }
  .menu-head strong { min-inline-size: 0; overflow-wrap: anywhere; }
  .menu-head .plain { margin-inline-end: -8px; color: var(--swal-text-secondary); }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-block-size: 46px; padding-block: 6px; border-block-start: 1px solid var(--swal-border); }
  .row > span { color: var(--swal-text-secondary); font-size: .84rem; }
  .row.off { opacity: .5; }
  .menu .seg button { padding: 0 8px; min-inline-size: 30px; }
  .tones { display: flex; gap: 2px; }
  .tones button { inline-size: 26px; block-size: 30px; padding: 0; border: 0; border-radius: 8px; background: none; display: grid; place-items: center; }
  .tones button::before { content: ''; inline-size: 16px; block-size: 16px; border-radius: 5px; background: var(--tone); }
  .tones button[aria-pressed='true']::before { box-shadow: 0 0 0 2px var(--swal-surface), 0 0 0 4px var(--swal-text); }
  .switch { flex: none; appearance: none; position: relative; inline-size: 34px !important; block-size: 20px !important; margin: 0; border-radius: 999px; background: var(--swal-border-strong); cursor: pointer; transition: background .15s; }
  .switch::before { content: ''; position: absolute; inset-block-start: 3px; inset-inline-start: 3px; inline-size: 14px; block-size: 14px; border-radius: 50%; background: var(--swal-surface); transition: inset-inline-start .15s var(--studio-ease, ease); }
  .switch:checked { background: var(--studio-focus, var(--swal-accent)); }
  .switch:checked::before { inset-inline-start: 17px; background: #fff; }
  .switch:disabled { cursor: default; }
  .foot { display: flex; flex-wrap: wrap; justify-content: space-between; padding-block-start: 6px; margin-inline: -8px; border-block-start: 1px solid var(--swal-border); }

  @container swal-board (max-width: 619px) {
    .top { margin-block-end: 14px; }
    .tools { flex: 1 1 100%; }
    .views { flex: 1; }
    .organize span { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
    .organize.on span { position: static; inline-size: auto; block-size: auto; clip-path: none; }
    .seg button, .organize, .plain { min-block-size: 44px; }
    .organize { min-inline-size: 44px; justify-content: center; }
    .set .row { flex: 1 1 100%; }
    .acts { margin-inline-start: 0; }
    .gallery { display: flex; margin-inline: -16px; padding-inline: 16px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; scroll-padding-inline: 16px; }
    .offer { flex: 0 0 190px; scroll-snap-align: start; }
  }
  @container swal-widget-head (max-width: 180px) { .dot { display: none; } .cell h2 { font-size: .8rem; } .go { margin-inline-end: -8px; } }
  @container swal-board-grid (max-width: 619px) {
    .go span { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
    .go { min-block-size: 44px; min-inline-size: 44px; }
    .cell { --pad: 14px; }
    .corner { display: none; }
  }
  @media (max-width: 680px) {
    .wide-only { display: none; }
    .menu :is(.seg button, .plain) { min-block-size: 44px; }
    .menu { position: fixed; inset: auto 0 0 !important; inline-size: auto; max-block-size: 78dvh; overflow-y: auto; padding: 8px 18px calc(18px + env(safe-area-inset-bottom)); border-end-start-radius: 0; border-end-end-radius: 0; z-index: 60; }
    .menu .row { min-block-size: 54px; }
    .tones button { inline-size: 34px; block-size: 44px; }
    .tones button::before { inline-size: 20px; block-size: 20px; }
  }
  /* Pieza estrecha: el enlace se queda en flecha */
  .cell > header { container: swal-widget-head / inline-size; }
  @container swal-widget-head (max-width: 330px) { .go span { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); } }
  @media (prefers-reduced-motion: reduce) { .grip, .tune, .cell > header, .switch, .switch::before { transition: none; } }
  @media (forced-colors: active) { .cell { border: 1px solid; } .dot, .offer i, .tones button::before { forced-color-adjust: none; } }
</style>
