<script>
  /**
   * Tabs — Pestañas con teclado (flechas, Inicio, Fin) y foco único. Si no caben, la tira se desplaza.
   *
   * tabs:  [{ id, label, count?, controls? }]  `controls` es el id del panel; ponle a ese panel
   *        role="tabpanel" y aria-labelledby={`${id}-${tab.id}`}.
   * hash:  la pestaña abierta se lee de la dirección (#tareas) y se escribe en ella, para poder enlazarla.
   */
  import { onMount, tick } from 'svelte';
  const uid = $props.id();
  let { tabs = [], active = $bindable(''), label, id = uid, hash = false, onchange, children } = $props();
  let list = $state();
  // Sin ninguna activa, la primera sigue siendo alcanzable con el tabulador
  const at = $derived(Math.max(0, tabs.findIndex((t) => t.id === active)));

  function choose(next, write = true) {
    if (next === active) return;
    active = next;
    onchange?.(next);
    if (hash && write) history.replaceState(history.state, '', `#${encodeURIComponent(next)}`);
    void tick().then(() => list?.children[tabs.findIndex((t) => t.id === next)]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }));
  }
  function onkeydown(e) {
    const rtl = getComputedStyle(list).direction === 'rtl';
    const n = tabs.length;
    const to = { [rtl ? 'ArrowLeft' : 'ArrowRight']: (at + 1) % n, [rtl ? 'ArrowRight' : 'ArrowLeft']: (at - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    choose(tabs[to].id);
    list.children[to].focus();
  }
  onMount(() => {
    if (!hash) return;
    const read = () => {
      let target = location.hash.slice(1);
      try { target = decodeURIComponent(target); } catch { /* una dirección mal escrita se compara tal cual */ }
      if (tabs.some((t) => t.id === target)) choose(target, false);
    };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  });
</script>

<!-- svelte-ignore a11y_interactive_supports_focus -- el foco va en cada pestaña -->
<div class="swal-tabs" role="tablist" aria-label={label} data-scroll-x bind:this={list} {onkeydown}>
  {#each tabs as tab, i (tab.id)}
    <button
      type="button"
      role="tab"
      id={`${id}-${tab.id}`}
      aria-selected={tab.id === active}
      aria-controls={tab.controls}
      tabindex={i === at ? 0 : -1}
      class="tab"
      class:active={tab.id === active}
      onclick={() => choose(tab.id)}
    >
      {tab.label}{#if tab.count !== undefined}<span class="count">{tab.count}</span>{/if}
      {#if tab.id === active}
        <span class="indicator" aria-hidden="true"></span>
      {/if}
    </button>
  {/each}
</div>

{@render children?.()}

<style>
  .swal-tabs {
    display: flex;
    border-block-end: 1px solid var(--swal-border);
    font-family: var(--swal-font);
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }
  .tab {
    position: relative;
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: var(--swal-space-2, 8px) var(--swal-space-4, 16px);
    font-family: inherit;
    font-size: var(--swal-font-size-sm, .9rem);
    font-weight: 500;
    color: var(--swal-text-muted);
    background: transparent;
    border: none;
    cursor: pointer;
    white-space: nowrap;
    transition: color var(--swal-transition-fast, 120ms);
  }
  .tab:hover { color: var(--swal-text-secondary); }
  .tab.active { color: var(--swal-accent); }
  /* El recorte de la tira se comería un anillo exterior */
  .tab:focus-visible { outline: 2px solid var(--studio-focus, currentColor); outline-offset: -3px; border-radius: 8px; }
  .count { min-width: 20px; padding: 1px 6px; border-radius: 6px; background: var(--swal-accent-muted); font-size: .85em; text-align: center; font-variant-numeric: tabular-nums; }
  .indicator {
    position: absolute;
    inset: auto 0 0;
    height: 2px;
    background: var(--swal-accent);
  }
  @media (pointer: coarse), (max-width: 640px) { .tab { min-height: 44px; } }
  @media (prefers-reduced-motion: reduce) { .tab { transition: none; } }
</style>
