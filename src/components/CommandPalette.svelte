<script>
  /**
   * CommandPalette — Paleta de comandos global accesible (RTL-ready, >= 44px, teclado completo).
   * Soporta ítems pasados por props o registrados dinámicamente en el bus de `@swal/ui/command-palette`.
   */
  import { onMount } from 'svelte';
  import {
    bindCommandPaletteShortcut,
    closeCommandPalette,
    filterCommands,
    resolveCommandItems,
    subscribeCommandPalette,
  } from '../lib/command-palette.js';

  let {
    open = $bindable(false),
    items = [],
    useBus = false,
    bindShortcut = false,
    placeholder = 'Escribe un comando o busca...',
    footer = 'SWAL Command',
    resultsLabel = 'Resultados',
    emptyLabel = 'Sin resultados para',
    navigateLabel = '↑↓ para navegar',
    selectLabel = '↵ para abrir',
    dialogLabel = 'Paleta de comandos',
    onclose = undefined,
  } = $props();

  let query = $state('');
  let selectedIndex = $state(0);
  let inputEl = $state(null);
  let busItems = $state([]);
  let busVersion = $state(0);
  let loadingBus = $state(false);

  const combinedItems = $derived(useBus ? [...items, ...busItems] : items);
  const filtered = $derived(filterCommands(combinedItems, query));

  const grouped = $derived.by(() => {
    const groups = new Map();
    filtered.forEach((item, flatIndex) => {
      const name = item.group || resultsLabel;
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push({ item, flatIndex });
    });
    return [...groups.entries()];
  });

  onMount(() => {
    const cleanups = [];
    if (useBus) {
      cleanups.push(
        subscribeCommandPalette((state) => {
          open = state.open;
          if (state.open && state.query) {
            query = state.query;
          }
          busVersion = state.version;
        }),
      );
    }
    if (bindShortcut) {
      cleanups.push(bindCommandPaletteShortcut(window));
    }
    return () => {
      for (const fn of cleanups) fn();
    };
  });

  $effect(() => {
    if (!useBus || !open) return;
    const currentQuery = query;
    const _v = busVersion;
    void _v;
    let cancelled = false;
    loadingBus = true;
    resolveCommandItems(currentQuery).then((resolved) => {
      if (!cancelled) {
        busItems = resolved;
        loadingBus = false;
      }
    });
    return () => {
      cancelled = true;
    };
  });

  $effect(() => {
    if (open) {
      if (!useBus) query = '';
      selectedIndex = 0;
      setTimeout(() => inputEl?.focus(), 20);
    }
  });

  $effect(() => {
    query;
    selectedIndex = 0;
  });

  function close() {
    open = false;
    query = '';
    if (useBus) {
      closeCommandPalette();
    }
    onclose?.();
  }

  function run(item) {
    close();
    item.action?.();
  }

  function handleKeydown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length > 0) {
        selectedIndex = (selectedIndex + 1) % filtered.length;
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length > 0) {
        selectedIndex = (selectedIndex - 1 + filtered.length) % filtered.length;
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = filtered[selectedIndex];
      if (selected) run(selected);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  }
</script>

{#if open}
  <div class="swal-palette-root" data-testid="swal-command-palette">
    <button type="button" class="backdrop" onclick={close} aria-label="Cerrar paleta de comandos" tabindex="-1"></button>

    <div class="palette" role="dialog" aria-modal="true" aria-label={dialogLabel}>
      <div class="input-row">
        <svg class="search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          bind:this={inputEl}
          type="text"
          {placeholder}
          aria-label={placeholder}
          bind:value={query}
          onkeydown={handleKeydown}
          role="combobox"
          aria-expanded="true"
          aria-controls="swal-palette-list"
          aria-activedescendant={filtered[selectedIndex] ? `swal-palette-item-${filtered[selectedIndex].id}` : undefined}
        />
        <kbd>ESC</kbd>
      </div>

      <div class="results swal-scrollbar" id="swal-palette-list" role="listbox">
        {#if filtered.length > 0}
          {#each grouped as [groupName, entries] (groupName)}
            <div class="group-label">{groupName}</div>
            {#each entries as { item, flatIndex } (item.id)}
              <button
                type="button"
                id="swal-palette-item-{item.id}"
                role="option"
                aria-selected={flatIndex === selectedIndex}
                class="item"
                class:active={flatIndex === selectedIndex}
                onclick={() => run(item)}
                onmouseenter={() => (selectedIndex = flatIndex)}
              >
                <span class="item-main">
                  <span class="item-label">{item.label}</span>
                  {#if item.description}
                    <span class="item-desc">{item.description}</span>
                  {/if}
                </span>
                {#if item.hint}
                  <span class="item-hint">{item.hint}</span>
                {/if}
                {#if flatIndex === selectedIndex}
                  <svg class="arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                {/if}
              </button>
            {/each}
          {/each}
        {:else if loadingBus}
          <div class="empty">Buscando comandos...</div>
        {:else}
          <div class="empty">{emptyLabel} «{query}»</div>
        {/if}
      </div>

      <div class="footer">
        <div class="footer-hints">
          <span>{navigateLabel}</span>
          <span>{selectLabel}</span>
        </div>
        <div>{footer}</div>
      </div>
    </div>
  </div>
{/if}

<style>
  .swal-palette-root {
    position: fixed;
    inset: 0;
    z-index: 120;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding-block-start: 16vh;
    padding-inline: var(--swal-space-4, 1rem);
    padding-block-end: 0;
  }

  .backdrop {
    position: fixed;
    inset: 0;
    background: var(--swal-overlay, rgba(0, 0, 0, 0.55));
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    border: none;
    cursor: default;
  }

  .palette {
    position: relative;
    width: 100%;
    max-width: 38rem;
    background: var(--swal-elevated, var(--swal-surface, #191917));
    border: 1px solid var(--swal-border-light, var(--swal-border, rgba(128, 128, 128, 0.25)));
    border-radius: var(--swal-radius-lg, 12px);
    box-shadow: var(--swal-shadow-lg, 0 24px 60px rgba(0, 0, 0, 0.45));
    overflow: hidden;
    font-family: var(--swal-font, inherit);
    color: var(--swal-text, inherit);
  }

  .input-row {
    display: flex;
    align-items: center;
    gap: var(--swal-space-3, 0.75rem);
    padding-block: var(--swal-space-2, 0.5rem);
    padding-inline: var(--swal-space-4, 1rem);
    border-block-end: 1px solid var(--swal-border, rgba(128, 128, 128, 0.2));
    background: var(--swal-elevated, var(--swal-surface, #191917));
  }

  .search-icon {
    color: var(--swal-text-muted, inherit);
    flex-shrink: 0;
  }

  input {
    flex: 1;
    min-height: 44px;
    background: transparent;
    border: none;
    outline: none;
    color: var(--swal-text, inherit);
    font-size: var(--swal-font-size-sm, 0.92rem);
    font-weight: 500;
    font-family: var(--swal-font, inherit);
    text-align: start;
  }

  input::placeholder {
    color: var(--swal-text-muted, inherit);
  }

  kbd {
    font-family: var(--swal-font-mono, monospace);
    font-size: 11px;
    color: var(--swal-text-muted, inherit);
    background: var(--swal-hover, rgba(128, 128, 128, 0.12));
    border: 1px solid var(--swal-border, rgba(128, 128, 128, 0.25));
    border-radius: var(--swal-radius-sm, 6px);
    padding-block: 2px;
    padding-inline: 6px;
  }

  .results {
    max-height: 340px;
    overflow-y: auto;
    padding-block: var(--swal-space-2, 0.5rem);
    padding-inline: 0;
  }

  .group-label {
    padding-block: 6px;
    padding-inline: var(--swal-space-4, 1rem);
    font-family: var(--swal-font-mono, monospace);
    font-size: 11px;
    color: var(--swal-text-muted, inherit);
    letter-spacing: 0.04em;
    text-align: start;
  }

  .item {
    width: 100%;
    min-height: 44px;
    display: flex;
    align-items: center;
    gap: var(--swal-space-2, 0.5rem);
    padding-block: var(--swal-space-2, 0.5rem);
    padding-inline: var(--swal-space-4, 1rem);
    font-size: var(--swal-font-size-sm, 0.9rem);
    color: var(--swal-text-secondary, var(--swal-text, inherit));
    background: transparent;
    border: none;
    border-inline-start: 2px solid transparent;
    cursor: pointer;
    transition: background var(--swal-transition-fast, 120ms ease), color var(--swal-transition-fast, 120ms ease);
    font-family: var(--swal-font, inherit);
    text-align: start;
  }

  .item.active {
    background: var(--swal-accent-orange-muted, var(--swal-hover, rgba(128, 128, 128, 0.14)));
    color: var(--swal-text, inherit);
    border-inline-start-color: var(--swal-accent-orange, var(--swal-accent, #ff5140));
  }

  .item-main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .item-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .item-desc {
    font-size: 0.78rem;
    color: var(--swal-text-muted, inherit);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .item-hint {
    font-family: var(--swal-font-mono, monospace);
    font-size: 11px;
    color: var(--swal-text-muted, inherit);
    flex-shrink: 0;
  }

  .arrow {
    color: var(--swal-text-muted, inherit);
    flex-shrink: 0;
  }

  :global([dir='rtl']) .arrow {
    transform: scaleX(-1);
  }

  .empty {
    padding-block: var(--swal-space-8, 2rem);
    padding-inline: var(--swal-space-4, 1rem);
    text-align: center;
    color: var(--swal-text-muted, inherit);
    font-size: var(--swal-font-size-sm, 0.9rem);
  }

  .footer {
    background: var(--swal-surface, rgba(2, 6, 23, 0.35));
    padding-block: var(--swal-space-2, 0.5rem);
    padding-inline: var(--swal-space-4, 1rem);
    border-block-start: 1px solid var(--swal-border, rgba(128, 128, 128, 0.2));
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--swal-space-3, 0.75rem);
    font-family: var(--swal-font-mono, monospace);
    font-size: 11px;
    color: var(--swal-text-muted, inherit);
  }

  .footer-hints {
    display: flex;
    align-items: center;
    gap: var(--swal-space-3, 0.75rem);
  }

  @media (prefers-reduced-motion: reduce) {
    .item {
      transition: none;
    }
  }
</style>
