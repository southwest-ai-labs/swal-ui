<script>
  /**
   * TimelineStrip — Días como una mesa de montaje: una pista por tema y un cabezal que se mueve
   * con ratón, dedo o flechas. Debajo se lee lo que pasa el día donde está el cabezal.
   *
   * days:   [{ key, weekday, day, long }]
   * tracks: [{ id, label, tone, kind?: 'clip' | 'count', items: [{ id, day, title, meta?, state?: 'alert' | 'done' }] }]
   * detail: snippet (indiceDelDia) => contenido de la lectura
   */
  import { tick } from 'svelte';
  let { days = [], tracks = [], today = 0, now = 0.5, selected = $bindable(0), label = 'Línea de tiempo', detail } = $props();

  let ruler = $state();
  let reel = $state();
  const at = $derived(Math.min(days.length - 1, Math.max(0, selected)));
  const head = $derived(((at === today ? at + now : at + 0.5) / Math.max(1, days.length)));

  function reveal(i) {
    const b = ruler?.children[i];
    if (!b || reel.scrollWidth <= reel.clientWidth) return;
    reel.scrollTo({ left: b.offsetLeft - reel.clientWidth * 0.3, behavior: 'instant' });
  }
  $effect(() => {
    // Al abrir en una pantalla estrecha, el cabezal queda a la vista.
    if (ruler && reel) void tick().then(() => reveal(selected));
  });

  function pick(x) {
    const i = [...ruler.children].findIndex((b) => {
      const r = b.getBoundingClientRect();
      return x >= r.left && x < r.right;
    });
    if (i >= 0 && i !== selected) go(i);
  }
  /** Mueve el cabezal; si el día queda fuera de la vista, la tira avanza con él. */
  function go(i) {
    selected = i;
    const day = ruler.children[i].getBoundingClientRect();
    const view = reel.getBoundingClientRect();
    const out = day.right > view.right ? day.right - view.right : day.left < view.left ? day.left - view.left : 0;
    if (out) reel.scrollBy({ left: out + Math.sign(out) * day.width });
  }
  function onpointerdown(e) {
    if (e.button !== 0 || e.pointerType !== 'mouse') return;
    pick(e.clientX);
    const move = (ev) => pick(ev.clientX);
    const stop = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); };
    addEventListener('pointermove', move);
    addEventListener('pointerup', stop);
    addEventListener('pointercancel', stop);
  }
  function onkeydown(e) {
    const back = getComputedStyle(ruler).direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    const to = { [back]: at - 1, [back === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft']: at + 1, Home: 0, End: days.length - 1 }[e.key];
    if (to === undefined || to < 0 || to >= days.length) return;
    e.preventDefault();
    go(to);
    ruler.children[to].focus({ preventScroll: true });
  }
  const byDay = (track) => {
    const out = new Map();
    for (const i of track.items) out.set(i.day, [...(out.get(i.day) ?? []), i]);
    return [...out];
  };
</script>

<div class="tl" style:--n={days.length}>
  <div class="reel" data-scroll-x bind:this={reel}>
    <div class="film">
      <!-- svelte-ignore a11y_interactive_supports_focus -- el foco va en los días, no en la regla -->
      <div class="ruler" role="toolbar" aria-label={label} tabindex="-1" bind:this={ruler} {onpointerdown} {onkeydown}>
        {#each days as d, i (d.key)}
          <button type="button" class:today={i === today} class:past={i < today} aria-pressed={i === at} aria-label={d.long} aria-current={i === today ? 'date' : undefined} tabindex={i === at ? 0 : -1} onclick={() => go(i)}>
            <span>{d.weekday}</span><b>{d.day}</b>
          </button>
        {/each}
      </div>
      {#each tracks as t (t.id)}
        <div class="track" style:--c="var(--studio-{t.tone}-field, var(--swal-text))" style:--m="var(--studio-{t.tone}, var(--swal-text))" style:--k={t.tone ? 'var(--studio-field-ink)' : 'var(--swal-bg)'}>
          <span class="tag"><i aria-hidden="true"></i>{t.label}</span>
          <div class="lane">
            {#if t.kind === 'count'}
              {#each byDay(t) as [day, list] (day)}
                <span class="count" class:alert={list.some((x) => x.state === 'alert')} style:grid-column={day + 1} title={list.map((x) => x.title).join('\n')}>{list.length}</span>
              {/each}
            {:else}
              {#each t.items as c (c.id)}
                <button type="button" class="clip" class:past={c.day < today} class:on={c.day === at} tabindex="-1" style:grid-column={c.day + 1} title="{c.title}{c.meta ? ` · ${c.meta}` : ''}" onclick={() => go(c.day)}><b>{c.title}</b>{#if c.meta}<span>{c.meta}</span>{/if}</button>
              {/each}
            {/if}
          </div>
        </div>
      {/each}
      <span class="head" style:--at={head} aria-hidden="true"></span>
    </div>
  </div>
  <div class="readout" aria-live="polite">{@render detail?.(at)}</div>
</div>

<style>
  .tl { --tag: 104px; flex: 1; display: flex; flex-direction: column; gap: 14px; min-width: 0; }
  .reel { overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: none; }
  @media (hover: hover) { .reel { scrollbar-width: thin; scrollbar-color: var(--swal-border-strong) transparent; } }
  .film { position: relative; min-width: calc(var(--tag) + var(--n) * 60px); }
  .ruler { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); margin-inline-start: var(--tag); cursor: ew-resize; }
  .ruler button { display: grid; justify-items: center; gap: 0; min-height: 46px; padding: 2px 0 6px; border: 0; background: none; color: var(--swal-text-secondary); font: inherit; font-size: .76rem; line-height: 1.25; cursor: inherit; }
  .ruler b { display: grid; place-items: center; min-width: 26px; height: 24px; padding-inline: 5px; border-radius: 7px; font-size: .92rem; font-weight: 650; font-variant-numeric: tabular-nums; color: var(--swal-text); }
  .ruler .past b { color: var(--swal-text-muted); font-weight: 500; }
  .ruler .today b { background: var(--swal-text); color: var(--swal-bg); }
  .ruler button:hover b { box-shadow: inset 0 0 0 1px var(--swal-border-strong); }
  .track { display: grid; grid-template-columns: var(--tag) minmax(0, 1fr); align-items: stretch; border-block-start: 1px solid var(--swal-border); }
  .tag { position: sticky; inset-inline-start: 0; display: flex; align-items: center; gap: 8px; font-size: .82rem; color: var(--swal-text-secondary); }
  .tag i { width: 8px; height: 8px; border-radius: 2.5px; background: var(--m); }
  .lane { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); grid-auto-rows: min-content; align-content: center; gap: 3px 0; min-height: 40px; padding-block: 5px;
    background: repeating-linear-gradient(90deg, var(--swal-border) 0 1px, transparent 1px calc(100% / var(--n))); }
  /* El cabezal pasa por detrás de los clips: nunca tapa su texto */
  .clip, .count { position: relative; z-index: 1; }
  .clip { min-width: 0; margin-inline: 2px; padding: 6px 7px 9px; border: 0; border-radius: 7px; overflow: hidden; background: var(--c); color: var(--k); font: inherit; font-size: .8rem; line-height: 1.22; text-align: start; cursor: pointer; }
  /* La onda de audio del clip, como en la portada */
  .clip::after { content: ''; position: absolute; inset: auto 0 0; height: 7px; opacity: .3; background: repeating-linear-gradient(90deg, currentColor 0 1.5px, transparent 1.5px 4px); mask: radial-gradient(40% 130% at 22% 100%, #000 55%, transparent), radial-gradient(34% 100% at 74% 100%, #000 50%, transparent); }
  .clip :is(b, span) { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .clip b { font-weight: 700; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; white-space: normal; }
  .clip span { font-size: .74rem; }
  .clip.past { background: color-mix(in srgb, var(--c) 26%, var(--swal-bg)); color: var(--swal-text-secondary); }
  .clip.on { box-shadow: 0 0 0 1.5px var(--swal-text); }
  .count { justify-self: center; display: grid; place-items: center; min-width: 26px; height: 24px; padding-inline: 6px; border-radius: 7px; background: color-mix(in srgb, var(--c) 22%, transparent); color: var(--swal-text); font-size: .82rem; font-weight: 650; font-variant-numeric: tabular-nums; }
  .count.alert { background: var(--c); color: var(--k); }
  .head { position: absolute; inset-block: 42px 0; inset-inline-start: calc(var(--tag) + (100% - var(--tag)) * var(--at)); width: 2px; margin-inline-start: -1px; background: var(--studio-head, var(--swal-danger)); pointer-events: none; transition: inset-inline-start .22s var(--studio-ease, ease); }
  .head::before { content: ''; position: absolute; top: -3px; left: 50%; width: 13px; height: 11px; translate: -50%; background: inherit; clip-path: polygon(0 0, 100% 0, 100% 50%, 50% 100%, 0 50%); }
  .readout { flex: 1; min-width: 0; }

  @container swal-widget (max-width: 640px) {
    .tl { --tag: 0px; }
    .reel { margin-inline: calc(var(--pad, 14px) * -1); padding-inline: var(--pad, 14px); }
    .film { min-width: calc(var(--n) * 62px); }
    .track { grid-template-columns: minmax(0, 1fr); padding-block-start: 5px; }
    .tag { width: max-content; font-size: .76rem; }
    .lane { min-height: 34px; padding-block: 4px 6px; }
  }
  @media (prefers-reduced-motion: reduce) { .head { transition: none; } }
</style>
