<script>
  /**
   * SegmentBar — Reparto de un total. La leyenda lleva siempre el número: el color nunca es la única pista.
   * segments: [{ label, value, tone: 'strong' | 'mid' | 'light' | 'alert' | 'good' }]
   */
  let { segments = [], label } = $props();
  const total = $derived(segments.reduce((sum, s) => sum + s.value, 0));
</script>

<figure class="segments" aria-label={label}>
  <div class="bar" aria-hidden="true">
    {#each segments.filter((s) => s.value > 0) as s (s.label)}
      <span class="tone-{s.tone}" style:flex-grow={s.value} title={`${s.label}: ${s.value} de ${total}`}></span>
    {/each}
  </div>
  <ul>
    {#each segments as s (s.label)}
      <li class:zero={s.value === 0}><i class="tone-{s.tone}" aria-hidden="true"></i>{s.label} <strong>{s.value}</strong></li>
    {/each}
  </ul>
</figure>

<style>
  .segments { margin: 0; }
  .bar { display: flex; gap: 2px; height: 12px; border-radius: 4px; overflow: hidden; background: var(--swal-accent-muted); }
  .bar span { min-width: 4px; }
  ul { list-style: none; margin: .6rem 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: .25rem 1rem; font-size: .84rem; color: var(--swal-text-secondary); }
  li { display: inline-flex; align-items: center; gap: .4rem; }
  li strong { color: var(--swal-text); font-variant-numeric: tabular-nums; }
  .zero { opacity: .75; }
  i { width: 10px; height: 10px; border-radius: 3px; }
  .tone-strong { background: var(--w-mark, var(--swal-text)); }
  .tone-mid { background: color-mix(in srgb, var(--w-mark, var(--swal-text)) 58%, var(--swal-bg)); }
  .tone-light { background: color-mix(in srgb, var(--w-mark, var(--swal-text)) 28%, var(--swal-bg)); }
  .tone-alert { background: var(--swal-warning); }
  .tone-good { background: var(--swal-success); }
</style>
