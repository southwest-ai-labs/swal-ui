<script>
  /**
   * StatTile — Una cifra con su contexto. Pensado para el cuerpo de un `WidgetBoard`,
   * que ya pone el título: aquí solo van el valor, la nota y, si hay, su evolución.
   * `quiet`: no hay nada que mirar; el widget se queda sin su campo de color hasta que lo haya.
   */
  let { value, unit = '', note = '', trend = [], trendLabel = '', quiet = false } = $props();
  const top = $derived(Math.max(1, ...trend));
</script>

<div class="stat" class:quiet data-quiet={quiet || undefined}>
  <p class="value">{#if unit}<small>{unit}</small>{/if}{value}</p>
  <div class="foot">
    {#if note}<p class="note">{note}</p>{/if}
    {#if trend.length > 1}
      <div class="trend" role="img" aria-label={trendLabel || trend.join(', ')}>
        {#each trend as v, i (i)}<i class:last={i === trend.length - 1} style:height="{Math.max(6, (v / top) * 100)}%"></i>{/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .stat { flex: 1; display: flex; flex-direction: column; justify-content: space-between; gap: 8px; }
  p { margin: 0; }
  .value { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 .22em; font-size: clamp(1.7rem, 15cqi, 2.9rem); font-weight: 720; line-height: 1; letter-spacing: -.035em; font-stretch: 104%; color: var(--swal-text); overflow-wrap: anywhere; }
  .value small { font-size: .42em; font-weight: 650; letter-spacing: 0; color: var(--swal-text-secondary); }
  .quiet .value { color: var(--swal-text-muted); }
  .foot { display: flex; align-items: end; justify-content: space-between; gap: 12px; }
  .note { min-width: 0; font-size: .86rem; line-height: 1.35; color: var(--swal-text-secondary); text-wrap: pretty; }
  .trend { flex: none; display: flex; align-items: end; gap: 3px; height: 34px; }
  .trend i { width: 6px; border-radius: 2px 2px 0 0; background: color-mix(in srgb, var(--w-mark, var(--swal-text)) 38%, transparent); }
  .trend .last { background: var(--w-mark, var(--swal-text)); }
  @container swal-widget (max-width: 190px) { .trend { display: none; } .note { font-size: .82rem; } }
</style>
