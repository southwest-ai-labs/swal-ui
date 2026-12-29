<script>
  /**
   * ExpandList — Lista compacta en la que cada fila se abre para leerla o actuar. Una abierta cada vez.
   *
   * items:  [{ id, title, meta?, trail?, tone? }]
   * detail: snippet (item) => lo que se ve al abrirla
   * open:   id de la fila abierta ('' si ninguna)
   */
  const uid = $props.id();
  let { items = [], open = $bindable(''), label, detail, empty = '', ...rest } = $props();
</script>

{#if items.length === 0}
  {#if empty}<p class="empty" {...rest}>{empty}</p>{/if}
{:else}
  <ul class="expand" aria-label={label} {...rest}>
    {#each items as item, i (item.id)}
      {@const on = item.id === open}
      <li>
        <article class:on>
          <div class="row">
            {#if item.tone}<i class="tone" style:background="var(--studio-{item.tone}, var(--swal-text-muted))" aria-hidden="true"></i>{/if}
            <div class="main">
              <h3><button type="button" aria-expanded={on} aria-controls={on ? `${uid}-${i}` : undefined} onclick={() => (open = on ? '' : item.id)}>{item.title}</button></h3>
              {#if item.meta}<p>{item.meta}</p>{/if}
            </div>
            {#if item.trail}<span class="trail">{item.trail}</span>{/if}
            <i class="arrow" aria-hidden="true"></i>
          </div>
          {#if on}<div class="detail" id={`${uid}-${i}`}>{@render detail?.(item)}</div>{/if}
        </article>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .expand { list-style: none; margin: 0; padding: 0; }
  li { border-block-start: 1px solid var(--swal-border); }
  li:last-child { border-block-end: 1px solid var(--swal-border); }
  .row { position: relative; display: flex; align-items: center; gap: 14px; min-height: 52px; padding: 9px 4px; }
  .row:hover { background: var(--swal-hover); }
  .tone { flex: none; width: 4px; height: 26px; border-radius: 2px; }
  .main { flex: 1; min-width: 0; }
  h3, p { margin: 0; }
  h3 { font-size: .98rem; line-height: 1.35; }
  h3 button { display: block; width: 100%; padding: 0; border: 0; background: none; color: var(--swal-text); font: inherit; font-weight: 600; text-align: start; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
  /* Toda la fila responde, no solo el título */
  h3 button::after { content: ''; position: absolute; inset: 0; }
  h3 button:focus-visible { outline: none; }
  .row:has(button:focus-visible) { outline: 2px solid var(--studio-focus, currentColor); outline-offset: -2px; border-radius: 8px; }
  .on h3 button { overflow: visible; white-space: normal; overflow-wrap: anywhere; }
  p { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--swal-text-secondary); font-size: .86rem; }
  .trail { flex: none; max-width: 40%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--swal-text-secondary); font-size: .86rem; font-variant-numeric: tabular-nums; }
  .arrow { flex: none; width: 7px; height: 7px; margin-inline-end: 6px; border: solid var(--swal-text-muted); border-width: 0 1.5px 1.5px 0; rotate: 45deg; translate: 0 -2px; transition: rotate .18s ease; }
  .on .arrow { rotate: 225deg; translate: 0 2px; }
  .detail { min-width: 0; padding: 4px 4px 20px; overflow-wrap: anywhere; }
  .empty { max-width: 46ch; color: var(--swal-text-secondary); white-space: normal; font-size: .95rem; }
  @media (prefers-reduced-motion: reduce) { .arrow { transition: none; } }
</style>
