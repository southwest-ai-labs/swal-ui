<script>
  /**
   * ColumnChart — Columnas apiladas en el tiempo, con lectura al pasar el puntero y tabla equivalente.
   * columns: [{ key, label, values }]; series: [{ label, tone }], de abajo arriba.
   */
  let { columns = [], series = [], label, format = String, tableLabel = 'Ver como tabla', dateLabel = 'Fecha' } = $props();

  const sum = (values) => values.reduce((a, b) => a + b, 0);
  /** Tope redondo del eje, cerca del dato para no dejar media gráfica vacía. */
  function ceiling(value) {
    const power = 10 ** Math.floor(Math.log10(value));
    return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * power).find((c) => c >= value) ?? value;
  }
  const max = $derived(ceiling(Math.max(1, ...columns.map((c) => sum(c.values)))));
  /** Con muchas columnas solo se rotulan algunas, siempre incluida la última. */
  const every = $derived(Math.max(1, Math.ceil(columns.length / 5)));
  let active = $state(null);
</script>

<figure class="chart" aria-label={label}>
  {#if series.length > 1}
    <ul class="legend">
      {#each series as s (s.label)}<li><i class="tone-{s.tone}" aria-hidden="true"></i>{s.label}</li>{/each}
    </ul>
  {/if}
  <div class="plot" aria-hidden="true">
    <span class="tick top">{format(max)}</span>
    <div class="columns">
      {#each columns as c, i (c.key)}
        <!-- svelte-ignore a11y_no_static_element_interactions -- la tabla de abajo da los mismos datos con teclado y lector -->
        <div class="slot" class:active={active === i} onpointerenter={() => (active = i)} onpointerleave={() => (active = null)}>
          <div class="stack">
            <!-- Con proporciones y no con porcentajes, la columna llena cualquier alto que le dé el widget -->
            <i style:flex-grow={max - sum(c.values)}></i>
            {#each [...series.keys()].reverse() as s (s)}
              {#if c.values[s] > 0}<span class="tone-{series[s].tone}" style:flex-grow={c.values[s]}></span>{/if}
            {/each}
          </div>
          <span class="x">{(columns.length - 1 - i) % every === 0 ? c.label : ''}</span>
          {#if active === i}
            <div class="tip" class:left={i > columns.length / 2}>
              <span>{c.label}</span>
              {#each series as s, n (s.label)}<div><strong>{format(c.values[n])}</strong> {s.label}</div>{/each}
            </div>
          {/if}
        </div>
      {/each}
    </div>
  </div>
  <details>
    <summary>{tableLabel}</summary>
    <div class="scroll">
      <table>
        <thead><tr><th scope="col">{dateLabel}</th>{#each series as s (s.label)}<th scope="col">{s.label}</th>{/each}</tr></thead>
        <tbody>
          {#each columns as c (c.key)}<tr><th scope="row">{c.label}</th>{#each c.values as v, i (i)}<td>{format(v)}</td>{/each}</tr>{/each}
        </tbody>
      </table>
    </div>
  </details>
</figure>

<style>
  .chart { flex: 1; display: flex; flex-direction: column; margin: 0; }
  .legend { list-style: none; margin: 0 0 .7rem; padding: 0; display: flex; flex-wrap: wrap; gap: .25rem 1rem; font-size: .84rem; color: var(--swal-text-secondary); }
  .legend li { display: inline-flex; align-items: center; gap: .4rem; }
  .legend i { width: 10px; height: 10px; border-radius: 3px; }
  .plot { position: relative; flex: 1; display: flex; flex-direction: column; padding-top: 1.1rem; }
  .tick { position: absolute; top: 0; left: 0; font-size: .74rem; color: var(--swal-text-secondary); font-variant-numeric: tabular-nums; }
  .columns { flex: 1; display: flex; border-top: 1px solid var(--swal-border-light); }
  .slot { position: relative; flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; }
  .stack { flex: 1; min-height: 104px; padding: 0 2px; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 2px; border-bottom: 1px solid var(--swal-border-strong); }
  .stack > * { flex: 0 0 0px; }
  .stack span { width: 100%; max-width: 24px; min-height: 3px; }
  .stack i + span { border-radius: 4px 4px 0 0; }
  .slot.active .stack { background: var(--swal-hover); }
  .x { display: block; height: 1.3rem; margin-top: .3rem; font-size: .74rem; color: var(--swal-text-secondary); white-space: nowrap; display: flex; justify-content: center; }
  .slot:last-child .x { justify-content: flex-end; }
  .tip { position: absolute; bottom: 60%; left: 50%; z-index: 5; min-width: 9rem; padding: .5rem .7rem; border-radius: 9px; background: var(--swal-text); color: var(--swal-bg); font-size: .8rem; pointer-events: none; }
  .tip.left { left: auto; right: 50%; }
  .tip strong { font-variant-numeric: tabular-nums; }
  details { margin-top: .35rem; font-size: .84rem; }
  summary { width: fit-content; min-height: 32px; padding: .4rem 0; cursor: pointer; color: var(--swal-text-secondary); }
  .scroll { overflow-x: auto; margin-top: .4rem; }
  .tone-strong { background: var(--w-mark, var(--swal-text)); }
  .tone-mid { background: color-mix(in srgb, var(--w-mark, var(--swal-text)) 58%, var(--swal-bg)); }
  .tone-light { background: color-mix(in srgb, var(--w-mark, var(--swal-text)) 28%, var(--swal-bg)); }
  .tone-alert { background: var(--swal-warning); }
  .tone-good { background: var(--swal-success); }
  table { width: 100%; border-collapse: collapse; }
  :is(th, td) { padding: .4rem .6rem .4rem 0; border-bottom: 1px solid var(--swal-border); text-align: start; font-variant-numeric: tabular-nums; }
  @media (pointer: coarse) { summary { min-height: 44px; padding: .75rem 0; } }
</style>
