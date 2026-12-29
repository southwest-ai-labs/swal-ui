<script>
  /**
   * FocusQueue — Lo que espera a la persona, por orden de urgencia. Se lee una cosa cada vez:
   * la lista a un lado y el detalle al otro; en estrecho, el detalle se abre bajo su fila.
   *
   * items: [{ id, badge, tone, source, title, time?, urgent?, body?, facts?: [{ label, value }], action?: { href, label } }]
   */
  let { items = [], label = 'Pendientes', emptyTitle = 'Nada te espera', emptyText = '', selected = $bindable('') } = $props();
  let list = $state();
  const at = $derived(Math.max(0, items.findIndex((i) => i.id === selected)));

  function onkeydown(e) {
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[e.key];
    if (to === undefined || !e.target.matches('[data-row]') || !items[to]) return;
    e.preventDefault();
    selected = items[to].id;
    list.querySelectorAll('[data-row]')[to]?.focus();
  }
</script>

{#if items.length === 0}
  <div class="calm">
    <svg viewBox="0 0 120 44" aria-hidden="true"><path d="M4 34h112" /><rect x="10" y="14" width="34" height="14" rx="4" /><rect x="48" y="14" width="22" height="14" rx="4" /><rect x="74" y="14" width="36" height="14" rx="4" /><path class="h" d="M110 4v34" /></svg>
    <strong>{emptyTitle}</strong>
    {#if emptyText}<p>{emptyText}</p>{/if}
  </div>
{:else}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -- las flechas mueven el foco entre los botones de la lista -->
  <ul class="queue" aria-label={label} bind:this={list} {onkeydown} style:--n={items.length}>
    {#each items as item, i (item.id)}
      {@const open = i === at}
      <li style:--c="var(--studio-{item.tone}-field, var(--swal-text))">
        <button type="button" class="item" class:open data-row aria-expanded={open} tabindex={open ? 0 : -1} style:--r={i + 1} onclick={() => (selected = item.id)}>
          <span class="badge" aria-hidden="true">{item.badge}</span>
          <span class="source">{item.source}{#if item.urgent}<i class="dot" aria-hidden="true"></i>{/if}</span>
          {#if item.time}<time>{item.time}</time>{/if}
          <b>{item.title}</b>
        </button>
        {#if open}
          <section class="detail" aria-label={item.title}>
            <h3>{item.title}</h3>
            {#if item.body}<p>{item.body}</p>{/if}
            {#if item.facts?.length}<dl>{#each item.facts as f (f.label)}<div><dt>{f.label}</dt><dd>{f.value}</dd></div>{/each}</dl>{/if}
            {#if item.action}<a class="act" href={item.action.href}>{item.action.label}</a>{/if}
          </section>
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  .queue { flex: 1; list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 2px 0; }
  li { display: contents; }
  .item { display: grid; grid-template-columns: 24px minmax(0, 1fr) auto; align-items: center; gap: 3px 9px; width: 100%; min-height: 58px; padding: 9px 10px; border: 0; border-radius: 10px; background: none; color: var(--swal-text); font: inherit; text-align: start; cursor: pointer; }
  .item:hover { background: var(--swal-hover); }
  .item.open { background: var(--swal-accent-muted); }
  .badge { display: grid; place-items: center; width: 24px; height: 20px; border-radius: 6px; background: var(--c); color: var(--studio-field-ink, #171612); font-size: .68rem; font-weight: 800; letter-spacing: -.01em; }
  .source { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .8rem; color: var(--swal-text-secondary); }
  .dot { display: inline-block; width: 7px; height: 7px; margin-inline-start: 7px; border-radius: 50%; background: var(--studio-head, var(--swal-danger)); vertical-align: 1px; }
  time { font-size: .78rem; color: var(--swal-text-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .item b { grid-column: 1 / -1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .93rem; font-weight: 550; }
  .item.open b { font-weight: 650; }
  .detail { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; min-width: 0; padding: 6px 10px 16px; }
  .detail > * { margin: 0; }
  h3 { font-size: clamp(1.15rem, 3.4cqi, 1.7rem); font-weight: 700; line-height: 1.16; letter-spacing: -.02em; text-wrap: balance; overflow-wrap: anywhere; }
  .detail p { max-width: 58ch; color: var(--swal-text-secondary); font-size: .94rem; line-height: 1.5; }
  dl { display: grid; width: 100%; font-size: .88rem; }
  dl div { display: flex; justify-content: space-between; gap: 16px; padding: 8px 0; border-block-start: 1px solid var(--swal-border); }
  dt { color: var(--swal-text-secondary); }
  dd { margin: 0; text-align: end; font-weight: 600; overflow-wrap: anywhere; }
  .act { display: inline-flex; align-items: center; min-height: 44px; padding: 0 18px; border-radius: 11px; background: var(--swal-accent); color: var(--swal-on-accent); font-size: .9rem; font-weight: 650; text-decoration: none; }
  .act:hover { background: var(--swal-accent-hover); }
  .calm { flex: 1; display: grid; place-content: center; justify-items: center; gap: 6px; padding: 24px 12px; text-align: center; }
  .calm strong { font-size: 1.2rem; font-weight: 700; letter-spacing: -.02em; }
  .calm p { margin: 0; max-width: 38ch; color: var(--swal-text-secondary); font-size: .92rem; }
  svg { width: 150px; margin-block-end: 6px; fill: var(--swal-accent-muted); stroke: var(--swal-border-strong); stroke-width: 1; }
  .h { stroke: var(--studio-head, var(--swal-danger)); stroke-width: 2.5; }

  @container swal-widget (max-width: 619px) { h3 { display: none; } .item.open { border-end-start-radius: 0; border-end-end-radius: 0; } .item.open b { white-space: normal; } .detail { background: var(--swal-accent-muted); border-radius: 0 0 10px 10px; margin-block-start: -2px; } }
  @container swal-widget (min-width: 620px) {
    .queue { grid-template-columns: minmax(0, 11fr) minmax(0, 13fr); grid-template-rows: repeat(var(--n), auto) 1fr; column-gap: 20px; align-content: stretch; }
    .item { grid-column: 1; grid-row: var(--r); }
    .detail { grid-column: 2; grid-row: 1 / span calc(var(--n) + 1); padding: 8px 4px 4px 22px; border-inline-start: 1px solid var(--swal-border); }
  }
</style>
