<script>
  /**
   * CalendarBoard — Mes o semana con eventos que se arrastran de un día a otro.
   * En pantallas estrechas se lee como una agenda. Con teclado, Alt + flechas mueve el evento enfocado.
   *
   * events: [{ id, date: 'YYYY-MM-DD', time?: 'HH:MM', title, meta?, tone?: 1-6, state?: 'done' | 'late', movable?, href? }]
   * Un elemento ajeno se puede soltar en un día si su `dragstart` guarda el id con el tipo CALENDAR_DRAG ('text/x-swal-event').
   */
  import { addDays, groupByDate, monthDays, shiftPeriod, weekDays } from '../lib/calendar.js';

  const DRAG = 'text/x-swal-event';
  const TEXT = {
    month: 'Mes', week: 'Semana', today: 'Hoy', previous: 'Anterior', next: 'Siguiente', add: 'Añadir el', more: 'más',
    empty: 'Nada en estas fechas.', free: 'Libre', done: 'hecho', late: 'atrasado', moved: 'pasa al', hint: 'Alt y flechas para mover de día',
  };
  let {
    events = [], view = $bindable('month'), anchor = $bindable(), today, weekStart = 1, locale = 'es', label = 'Calendario',
    max = 3, labels = {}, onselect, onmove, onadd,
  } = $props();

  const uid = $props.id();
  const t = $derived({ ...TEXT, ...labels });
  const date = $derived(anchor ?? today);
  const days = $derived(view === 'week' ? weekDays(date, weekStart) : monthDays(date, weekStart));
  const byDay = $derived(groupByDate(events));
  const any = $derived(days.some((d) => byDay.has(d)));
  const format = (options) => new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
  const long = $derived(format({ weekday: 'long', day: 'numeric', month: 'long' }));
  const short = $derived(format({ weekday: 'short' }));
  const at = (d) => new Date(`${d}T00:00:00Z`);
  const title = $derived.by(() => {
    if (view === 'month') return format({ month: 'long', year: 'numeric' }).format(at(date));
    return format({ day: 'numeric', month: 'long', year: 'numeric' }).formatRange(at(days[0]), at(days[6]));
  });

  let over = $state('');
  let opened = $state('');
  let said = $state('');

  function move(id, to) {
    const event = events.find((e) => e.id === id);
    if (event && (!event.movable || event.date === to)) return;
    onmove?.(id, to);
    if (event) said = `${event.title} ${t.moved} ${long.format(at(to))}`;
  }
  function drop(e, to) {
    over = '';
    const id = e.dataTransfer?.getData(DRAG);
    if (!id) return;
    e.preventDefault();
    move(id, to);
  }
  function onkeydown(e, event) {
    if (!e.altKey || !event.movable) return;
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl' ? -1 : 1;
    const step = { ArrowLeft: -rtl, ArrowRight: rtl, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step) return;
    e.preventDefault();
    const to = addDays(event.date, step);
    if (!days.includes(to)) anchor = to;
    move(event.id, to);
    // El evento cambia de celda: el foco va con él.
    const id = `${uid}-${event.id}`;
    setTimeout(() => document.getElementById(id)?.focus());
  }
</script>

{#snippet body(event)}
  {#if event.time}<time>{event.time}</time>{/if}
  <span class="name">{event.title}</span>
  {#if event.meta}<span class="meta">{event.meta}</span>{/if}
  {#if event.state}<span class="sr">, {t[event.state]}</span>{/if}
{/snippet}

<section class="cal" aria-label={label}>
  <header>
    <h2 aria-live="polite">{title}</h2>
    <div class="nav">
      <button type="button" aria-label={t.previous} onclick={() => (anchor = shiftPeriod(date, view, -1))}><span class="arrow" aria-hidden="true">‹</span></button>
      <button type="button" class="wide" onclick={() => (anchor = today)}>{t.today}</button>
      <button type="button" aria-label={t.next} onclick={() => (anchor = shiftPeriod(date, view, 1))}><span class="arrow" aria-hidden="true">›</span></button>
    </div>
    <div class="views" role="group" aria-label={label}>
      {#each ['month', 'week'] as v (v)}
        <button type="button" class="wide" aria-pressed={view === v} onclick={() => { view = v; opened = ''; }}>{t[v]}</button>
      {/each}
    </div>
  </header>

  <div class="names" aria-hidden="true">{#each days.slice(0, 7) as d (d)}<span>{short.format(at(d))}</span>{/each}</div>
  <ol class="grid" class:week={view === 'week'}>
    {#each days as d (d)}
      {@const list = byDay.get(d) ?? []}
      {@const shown = view === 'week' || opened === d ? list : list.slice(0, list.length > max ? max - 1 : max)}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <li
        class:out={view === 'month' && d.slice(0, 7) !== date.slice(0, 7)} class:today={d === today} class:over={over === d} class:bare={!list.length}
        data-date={d}
        ondragover={(e) => { if (onmove && e.dataTransfer?.types.includes(DRAG)) { e.preventDefault(); over = d; } }}
        ondragleave={(e) => { if (over === d && !e.currentTarget.contains(e.relatedTarget)) over = ''; }}
        ondrop={(e) => drop(e, d)}
      >
        <div class="day">
          <h3 aria-current={d === today ? 'date' : undefined}><span class="num" aria-hidden="true">{Number(d.slice(8))}</span><span class="full">{long.format(at(d))}</span></h3>
          {#if onadd}<button type="button" class="add" aria-label={`${t.add} ${long.format(at(d))}`} onclick={() => onadd(d)}>+</button>{/if}
        </div>
        {#if shown.length}
          <ul>
            {#each shown as event (event.id)}
              <li>
                <svelte:element
                  this={event.href ? 'a' : 'button'} id={`${uid}-${event.id}`} href={event.href} type={event.href ? undefined : 'button'} role={event.href ? undefined : 'button'}
                  class="event" class:done={event.state === 'done'} class:late={event.state === 'late'} style:--tone={`var(--studio-${event.tone ?? 3}, var(--swal-accent))`}
                  title={event.movable ? `${event.title}. ${t.hint}` : event.title}
                  draggable={event.movable && onmove ? 'true' : 'false'}
                  ondragstart={(e) => { e.dataTransfer?.setData(DRAG, event.id); }}
                  ondragend={() => (over = '')}
                  onkeydown={(e) => onkeydown(e, event)}
                  onclick={() => { if (!event.href) onselect?.(event.id); }}
                >{@render body(event)}</svelte:element>
              </li>
            {/each}
          </ul>
        {:else}<p class="free">{t.free}</p>{/if}
        {#if shown.length < list.length}<button type="button" class="more" onclick={() => (opened = d)}>+{list.length - shown.length} {t.more}</button>{/if}
      </li>
    {/each}
  </ol>
  {#if !any}<p class="empty">{t.empty}</p>{/if}
  <p class="sr" role="status">{said}</p>
</section>

<style>
  .cal { container-type: inline-size; min-width: 0; color: var(--swal-text); }
  header { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; margin-block-end: 0.75rem; }
  h2 { flex: 1 1 12rem; margin: 0; font-size: 1.15rem; }
  h2::first-letter { text-transform: uppercase; }
  button { font: inherit; color: inherit; cursor: pointer; }
  .nav, .views { display: flex; gap: 2px; padding: 2px; border-radius: 10px; background: var(--swal-surface); box-shadow: inset 0 0 0 1px var(--swal-border); }
  .nav button, .views button { min-inline-size: 2.25rem; min-block-size: 2.25rem; padding: 0 0.5rem; border: 0; border-radius: 8px; background: none; font-size: 0.875rem; }
  .wide { padding-inline: 0.8rem !important; }
  .nav button:hover, .views button:hover { background: var(--swal-hover); }
  .views [aria-pressed='true'] { background: var(--swal-surface-active); font-weight: 600; }
  .arrow { display: inline-block; font-size: 1.2rem; line-height: 1; }
  :global([dir='rtl']) .arrow { transform: scaleX(-1); }
  button:focus-visible, .event:focus-visible { outline: 2px solid var(--studio-focus, var(--swal-accent)); outline-offset: 1px; }

  ol, ul { list-style: none; margin: 0; padding: 0; }
  .names { display: none; }
  /* Algunas apps tienen un `.grid` global con separación. */
  .grid { display: grid; gap: 0; }
  .grid > li { display: grid; align-content: start; gap: 0.35rem; min-width: 0; padding-block: 0.7rem; border-block-start: 1px solid var(--swal-border); }
  .grid:not(.week) > li.bare, .grid > li.out { display: none; }
  .day { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  h3 { margin: 0; font-size: 0.875rem; font-weight: 600; }
  .num { display: none; }
  .full::first-letter { text-transform: uppercase; }
  .full { display: inline-block; }
  .today .full { text-decoration: underline 2px var(--studio-head, var(--swal-accent)); text-underline-offset: 0.3em; }
  .add { display: grid; place-items: center; inline-size: 2.75rem; block-size: 2.75rem; border: 0; border-radius: 8px; background: none; color: var(--swal-text-secondary); font-size: 1.15rem; }
  .add:hover { background: var(--swal-hover); color: inherit; }
  ul { display: grid; gap: 0.3rem; min-width: 0; }
  ul li { min-width: 0; }
  .event {
    display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.4rem; box-sizing: border-box; inline-size: 100%; min-block-size: 2.75rem; padding: 0.6rem 0.65rem; align-content: center;
    border: 0; border-inline-start: 3px solid var(--tone); border-radius: 4px 8px 8px 4px; background: color-mix(in srgb, var(--tone) 13%, var(--swal-surface)); color: var(--swal-text);
    font-size: 0.875rem; line-height: 1.3; text-align: start; text-decoration: none; cursor: pointer;
  }
  .event:hover { background: color-mix(in srgb, var(--tone) 22%, var(--swal-surface)); }
  .event[draggable='true'] { cursor: grab; }
  .event time { color: var(--swal-text-secondary); font-variant-numeric: tabular-nums; }
  .name { min-width: 0; font-weight: 600; overflow-wrap: anywhere; }
  .meta { flex-basis: 100%; color: var(--swal-text-secondary); font-size: 0.8rem; overflow-wrap: anywhere; }
  .done .name { font-weight: 400; color: var(--swal-text-secondary); text-decoration: line-through; }
  .late { box-shadow: inset 0 0 0 1px var(--swal-danger); }
  .free, .empty { margin: 0; color: var(--swal-text-muted); font-size: 0.875rem; }
  .more { justify-self: start; min-block-size: 2.75rem; padding: 0 0.5rem; border: 0; border-radius: 6px; background: none; color: var(--swal-text-secondary); font-size: 0.8rem; }
  .more:hover { background: var(--swal-hover); }
  .sr { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .over { background: var(--swal-hover); box-shadow: inset 0 0 0 2px var(--studio-focus, var(--swal-accent)); }

  @container (min-width: 46rem) {
    .names, .grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
    .names { padding-block-end: 0.4rem; color: var(--swal-text-secondary); font-size: 0.8rem; }
    .names span { padding-inline: 0.5rem; }
    .grid { border: 1px solid var(--swal-border); border-radius: var(--swal-radius, 12px); overflow: clip; }
    .grid > li, .grid:not(.week) > li.bare, .grid > li.out { display: grid; min-block-size: 7.25rem; padding: 0.35rem; border: 0; box-shadow: 0 0 0 0.5px var(--swal-border); }
    .grid.week > li { min-block-size: 20rem; }
    .grid > li.over { box-shadow: inset 0 0 0 2px var(--studio-focus, var(--swal-accent)); }
    .out { background: var(--swal-surface); }
    .out .num { color: var(--swal-text-muted); }
    .num { display: grid; place-items: center; min-inline-size: 1.6rem; block-size: 1.6rem; padding-inline: 0.25rem; box-sizing: border-box; border-radius: 99px; font-variant-numeric: tabular-nums; }
    .today .num { background: var(--swal-accent); color: var(--swal-on-accent); }
    .full { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
    .add { inline-size: 1.75rem; block-size: 1.75rem; opacity: 0; }
    li:hover > .day .add, .add:focus-visible { opacity: 1; }
    .free { display: none; }
    .event { min-block-size: 1.75rem; padding: 0.25rem 0.4rem; font-size: 0.8rem; }
    .grid:not(.week) .name { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; hyphens: auto; }
    .grid:not(.week) .meta { display: none; }
    .more { min-block-size: 1.6rem; }
    .empty { margin-block-start: 0.6rem; }
  }
  @media (pointer: coarse) {
    .nav button, .views button { min-block-size: 2.75rem; min-inline-size: 2.75rem; }
    .add { opacity: 1; }
    @container (min-width: 46rem) { .add { inline-size: 2.75rem; block-size: 2.75rem; } .event, .more { min-block-size: 2.75rem; } }
  }
</style>
