<script>
  /**
   * StageStrip — Cuántas piezas hay en cada etapa de un proceso, en orden, como los fotogramas de una tira.
   * stages: [{ label, value, href? }]. `highlight` marca la etapa de la que habla el titular.
   */
  let { stages = [], label, highlight = -1 } = $props();
  const top = $derived(Math.max(1, ...stages.map((s) => s.value)));
</script>

<ol class="strip" aria-label={label} style:--n={stages.length}>
  {#each stages as s, i (s.label)}
    <li class:on={i === highlight} class:zero={s.value === 0}>
      <span class="bar" aria-hidden="true" style:--v={s.value / top}><i></i></span>
      <strong>{s.value}</strong>
      <span class="name">{s.label}</span>
    </li>
  {/each}
</ol>

<style>
  .strip { flex: 1; list-style: none; margin: 0; padding: 0; display: grid; gap: 7px; align-content: space-evenly; }
  li { display: grid; grid-template-columns: 6.4rem minmax(0, 1fr) 2.4rem; align-items: center; gap: 10px; font-size: .88rem; }
  .name { grid-column: 1; grid-row: 1; color: var(--swal-text-secondary); }
  strong { grid-column: 3; grid-row: 1; text-align: end; font-weight: 700; font-variant-numeric: tabular-nums; }
  .bar { grid-column: 2; grid-row: 1; height: 12px; border-radius: 0 4px 4px 0; }
  .bar i { display: block; height: 100%; width: calc(var(--v) * 100%); min-width: 2px; border-radius: 0 4px 4px 0; background: color-mix(in srgb, var(--w-mark, var(--swal-text)) 45%, transparent); }
  .on .bar i { background: var(--w-mark, var(--swal-text)); }
  .on .name { color: var(--swal-text); font-weight: 650; }
  .zero strong { color: var(--swal-text-muted); font-weight: 500; }

  @container swal-widget (min-width: 460px) {
    .strip { grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 6px; align-content: stretch; min-height: 150px; }
    li { display: flex; flex-direction: column; align-items: stretch; gap: 0; padding: 10px 10px 9px; border-radius: 9px; background: var(--swal-accent-muted); }
    .bar { flex: 1; order: -1; display: flex; flex-direction: column; height: auto; min-height: 48px; margin-block-end: 9px; }
    .bar::before { content: ''; flex: calc(1 - var(--v)) 0 0px; }
    .bar i { flex: var(--v) 0 0px; width: 100%; max-width: 24px; height: auto; min-height: 2px; border-radius: 4px 4px 0 0; }
    strong { text-align: start; font-size: 1.45rem; line-height: 1.05; letter-spacing: -.02em; font-variant-numeric: proportional-nums; }
    .name { font-size: .79rem; line-height: 1.25; }
  }
</style>
