<script>
  /**
   * RowList — Filas compactas: qué es, un dato secundario y algo a la derecha.
   * items: [{ id, title, meta?, lead?, trail?, href?, state?: 'now' | 'alert' }]
   */
  let { items = [], label = undefined, more = 0, moreLabel = (n) => `y ${n} más` } = $props();
</script>

{#snippet row(i)}
  {#if i.lead}<span class="lead" class:now={i.state === 'now'}>{i.lead}</span>{/if}
  <span class="main"><b>{i.title}</b>{#if i.meta}<small>{i.meta}</small>{/if}</span>
  {#if i.trail}<span class="trail">{#if i.state === 'alert'}<i aria-hidden="true"></i>{/if}{i.trail}</span>{/if}
{/snippet}

<ul class="rows" aria-label={label}>
  {#each items as i (i.id)}
    <li class:alert={i.state === 'alert'}>
      {#if i.href}<a class="row" href={i.href}>{@render row(i)}</a>{:else}<div class="row">{@render row(i)}</div>{/if}
    </li>
  {/each}
</ul>
{#if more > 0}<p class="more">{moreLabel(more)}</p>{/if}

<style>
  .rows { list-style: none; margin: 0; padding: 0; font-size: .92rem; line-height: 1.35; }
  li { border-block-start: 1px solid var(--swal-border); }
  .row { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 7px 0; color: inherit; text-decoration: none; }
  li:first-child { border-block-start-color: transparent; }
  .lead { flex: none; min-width: 64px; padding: 5px 7px; border-radius: 7px; background: var(--swal-accent-muted); text-align: center; font-size: .8rem; font-weight: 650; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .lead.now { background: var(--studio-head, var(--swal-accent)); color: var(--studio-field-ink, var(--swal-on-accent)); }
  :global([data-theme='studio-light']) .lead.now { color: #fff; }
  .main { flex: 1; min-width: 0; display: grid; }
  b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; color: var(--swal-text); }
  .row:hover:is(a) b { text-decoration: underline; text-underline-offset: 3px; }
  small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .82rem; color: var(--swal-text-muted); }
  .trail { flex: none; display: inline-flex; align-items: center; gap: 6px; max-width: 45%; color: var(--swal-text-secondary); font-size: .82rem; text-align: end; font-variant-numeric: tabular-nums; }
  .trail i { width: 7px; height: 7px; border-radius: 50%; background: var(--swal-warning); }
  .alert .trail { color: var(--swal-text); font-weight: 600; }
  .more { margin: 6px 0 0; color: var(--swal-text-muted); font-size: .82rem; }
  @container swal-widget (max-width: 300px) { .row { gap: 9px; } .lead { min-width: 50px; padding-inline: 5px; } }
</style>
