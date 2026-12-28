<script>
  /**
   * SettingsShell — Menú de ajustes de dos columnas inspirado en T3 Code.
   * Incluye barra lateral con buscador (atajo "/"), categorías agrupadas,
   * breadcrumb superior, botón de restauración y tarjetas de filas con toggles/selects/acciones.
   * 100% basado en propiedades lógicas CSS (RTL-ready) y áreas táctiles >= 44px.
   */
  import { onMount } from 'svelte';

  let {
    title = 'Ajustes',
    sections = [],
    activeId = $bindable(''),
    searchPlaceholder = 'Buscar',
    resetLabel = 'Restaurar los valores predeterminados del dispositivo',
    onreset = undefined,
    onclose = undefined,
    onchange = undefined,
    onaction = undefined,
  } = $props();

  let query = $state('');
  let searchEl = $state(null);

  const normalizedQuery = $derived(query.trim().toLowerCase());

  const filteredSections = $derived.by(() => {
    if (!normalizedQuery) return sections;
    return sections
      .map((section) => {
        const sectionMatches =
          section.label.toLowerCase().includes(normalizedQuery) ||
          (section.category ?? '').toLowerCase().includes(normalizedQuery);
        if (sectionMatches) return section;
        const groups = (section.groups ?? [])
          .map((group) => ({
            ...group,
            items: (group.items ?? []).filter(
              (item) =>
                item.label.toLowerCase().includes(normalizedQuery) ||
                (item.description ?? '').toLowerCase().includes(normalizedQuery),
            ),
          }))
          .filter((group) => group.items.length > 0);
        return groups.length > 0 ? { ...section, groups } : null;
      })
      .filter(Boolean);
  });

  const groupedNav = $derived.by(() => {
    const map = new Map();
    for (const s of filteredSections) {
      const cat = s.category ?? '';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(s);
    }
    return [...map.entries()];
  });

  const currentSection = $derived(
    filteredSections.find((s) => s.id === activeId) ?? filteredSections[0] ?? null,
  );

  $effect(() => {
    if (!activeId && sections.length > 0) {
      activeId = sections[0].id;
    }
  });

  onMount(() => {
    const onKey = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      if (target && target.closest && target.closest('input, textarea, select, [contenteditable]')) return;
      e.preventDefault();
      searchEl?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function toggleItem(item) {
    const next = !Boolean(item.value);
    onchange?.(item.id, next);
  }

  function selectItem(item, event) {
    onchange?.(item.id, event.currentTarget.value);
  }
</script>

<div class="swal-settings" data-testid="swal-settings-shell">
  <aside class="swal-settings-side" aria-label={title}>
    <div class="swal-settings-search">
      <input
        bind:this={searchEl}
        type="search"
        placeholder={searchPlaceholder}
        aria-label={searchPlaceholder}
        bind:value={query}
      />
      <kbd aria-hidden="true">/</kbd>
    </div>

    <nav class="swal-settings-nav">
      {#each groupedNav as [category, items] (category)}
        {#if category}
          <p class="swal-settings-cat">{category}</p>
        {/if}
        {#each items as sec (sec.id)}
          <button
            type="button"
            class="swal-settings-tab"
            class:active={currentSection?.id === sec.id}
            aria-current={currentSection?.id === sec.id ? 'page' : undefined}
            onclick={() => (activeId = sec.id)}
          >
            {#if sec.icon}<span class="swal-settings-ico" aria-hidden="true">{sec.icon}</span>{/if}
            <span>{sec.label}</span>
          </button>
        {/each}
      {/each}
    </nav>
  </aside>

  <section class="swal-settings-main">
    <header class="swal-settings-head">
      <p class="swal-settings-crumb">
        <span class="muted">{title}</span>
        <span class="muted" aria-hidden="true">/</span>
        <strong>{currentSection?.label ?? ''}</strong>
      </p>
      <div class="swal-settings-head-actions">
        {#if onreset}
          <button type="button" class="swal-settings-ghost" onclick={onreset}>
            ↺ {resetLabel}
          </button>
        {/if}
        {#if onclose}
          <button type="button" class="swal-settings-close" aria-label="Cerrar ajustes" onclick={onclose}>
            ✕
          </button>
        {/if}
      </div>
    </header>

    <div class="swal-settings-body">
      {#if !currentSection}
        <p class="swal-settings-empty">No hay ajustes que coincidan con «{query}».</p>
      {:else}
        {#each currentSection.groups ?? [] as group (group.title)}
          <div class="swal-settings-group">
            <h3>{group.title}</h3>
            <div class="swal-settings-card">
              {#each group.items ?? [] as item (item.id)}
                <div class="swal-settings-row" data-setting-id={item.id}>
                  <div class="swal-settings-copy">
                    <span class="swal-settings-label">{item.label}</span>
                    {#if item.description}
                      <span class="swal-settings-desc">{item.description}</span>
                    {/if}
                  </div>
                  <div class="swal-settings-ctrl">
                    {#if item.kind === 'toggle'}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(item.value)}
                        aria-label={item.label}
                        class="swal-switch"
                        class:on={Boolean(item.value)}
                        onclick={() => toggleItem(item)}
                      >
                        <span class="swal-switch-thumb"></span>
                      </button>
                    {:else if item.kind === 'select'}
                      <select
                        aria-label={item.label}
                        value={String(item.value ?? '')}
                        onchange={(e) => selectItem(item, e)}
                      >
                        {#each item.options ?? [] as opt (opt.value)}
                          <option value={opt.value}>{opt.label}</option>
                        {/each}
                      </select>
                    {:else if item.kind === 'link'}
                      <a class="swal-settings-btn" href={item.href}>{item.actionLabel ?? 'Abrir'}</a>
                    {:else if item.kind === 'action'}
                      <button type="button" class="swal-settings-btn" onclick={() => onaction?.(item.id)}>
                        {item.actionLabel ?? 'Ejecutar'}
                      </button>
                    {:else if item.badge}
                      <span class="swal-settings-badge">{item.badge}</span>
                    {/if}
                  </div>
                </div>
              {/each}
            </div>
          </div>
        {/each}
      {/if}
    </div>
  </section>
</div>

<style>
  .swal-settings {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
    min-height: 540px;
    border: 1px solid var(--swal-border, rgba(128, 128, 128, 0.2));
    border-radius: 14px;
    background: var(--swal-bg, #111110);
    color: var(--swal-text, #f2efe6);
    overflow: hidden;
  }

  .swal-settings-side {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.85rem;
    border-inline-end: 1px solid var(--swal-border, rgba(128, 128, 128, 0.2));
    background: var(--swal-surface, rgba(255, 255, 255, 0.02));
  }

  .swal-settings-search {
    position: relative;
    display: flex;
    align-items: center;
  }

  .swal-settings-search input {
    width: 100%;
    min-height: 44px;
    padding-block: 0.45rem;
    padding-inline-start: 0.75rem;
    padding-inline-end: 2rem;
    border-radius: 9px;
    border: 1px solid var(--swal-border, rgba(128, 128, 128, 0.25));
    background: var(--swal-bg, transparent);
    color: inherit;
    font: inherit;
    font-size: 0.88rem;
  }

  .swal-settings-search kbd {
    position: absolute;
    inset-inline-end: 0.55rem;
    font-size: 0.75rem;
    padding: 0.1rem 0.35rem;
    border-radius: 5px;
    border: 1px solid var(--swal-border, rgba(128, 128, 128, 0.3));
    opacity: 0.7;
    pointer-events: none;
  }

  .swal-settings-nav {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }

  .swal-settings-cat {
    margin: 0.75rem 0 0.2rem;
    padding-inline: 0.65rem;
    font-size: 0.74rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: var(--swal-text-muted, rgba(128, 128, 128, 0.8));
  }

  .swal-settings-tab {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    width: 100%;
    min-height: 44px;
    padding: 0.4rem 0.65rem;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 0.9rem;
    text-align: start;
    cursor: pointer;
  }

  .swal-settings-tab:hover {
    background: var(--swal-hover, rgba(128, 128, 128, 0.1));
  }

  .swal-settings-tab.active {
    background: var(--swal-surface-elevated, rgba(128, 128, 128, 0.18));
    font-weight: 650;
  }

  .swal-settings-ico {
    width: 1.2rem;
    text-align: center;
    opacity: 0.85;
  }

  .swal-settings-main {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .swal-settings-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.85rem 1.25rem;
    border-bottom: 1px solid var(--swal-border, rgba(128, 128, 128, 0.2));
  }

  .swal-settings-crumb {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    margin: 0;
    font-size: 0.9rem;
  }

  .swal-settings-head-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .swal-settings-ghost,
  .swal-settings-close {
    min-height: 44px;
    padding: 0.4rem 0.75rem;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--swal-text-muted, inherit);
    font: inherit;
    font-size: 0.84rem;
    cursor: pointer;
  }

  .swal-settings-ghost:hover,
  .swal-settings-close:hover {
    background: var(--swal-hover, rgba(128, 128, 128, 0.12));
    color: var(--swal-text, inherit);
  }

  .swal-settings-body {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    padding: 1.4rem 1.6rem;
    max-width: 780px;
    width: 100%;
    box-sizing: border-box;
  }

  .swal-settings-group h3 {
    margin: 0 0 0.65rem;
    font-size: 0.95rem;
    font-weight: 650;
  }

  .swal-settings-card {
    border: 1px solid var(--swal-border, rgba(128, 128, 128, 0.22));
    border-radius: 12px;
    background: var(--swal-surface, rgba(255, 255, 255, 0.02));
    overflow: hidden;
  }

  .swal-settings-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.95rem 1.1rem;
    border-bottom: 1px solid var(--swal-border, rgba(128, 128, 128, 0.16));
  }

  .swal-settings-row:last-child {
    border-bottom: 0;
  }

  .swal-settings-copy {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    min-width: 0;
  }

  .swal-settings-label {
    font-size: 0.92rem;
    font-weight: 600;
  }

  .swal-settings-desc {
    font-size: 0.82rem;
    line-height: 1.4;
    color: var(--swal-text-muted, rgba(128, 128, 128, 0.85));
  }

  .swal-settings-ctrl {
    flex-shrink: 0;
  }

  .swal-settings-ctrl select {
    min-height: 44px;
    min-width: 150px;
    padding: 0.35rem 0.7rem;
    border-radius: 8px;
    border: 1px solid var(--swal-border, rgba(128, 128, 128, 0.3));
    background: var(--swal-bg, transparent);
    color: inherit;
    font: inherit;
    font-size: 0.86rem;
  }

  .swal-settings-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    padding: 0.4rem 0.9rem;
    border-radius: 8px;
    border: 1px solid var(--swal-border-strong, rgba(128, 128, 128, 0.35));
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 0.85rem;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
  }

  .swal-settings-btn:hover {
    background: var(--swal-hover, rgba(128, 128, 128, 0.12));
  }

  .swal-settings-badge {
    display: inline-flex;
    align-items: center;
    padding: 0.2rem 0.6rem;
    border-radius: 999px;
    border: 1px solid var(--swal-border, rgba(128, 128, 128, 0.3));
    font-size: 0.78rem;
    font-weight: 600;
  }

  .swal-switch {
    position: relative;
    display: inline-flex;
    align-items: center;
    width: 46px;
    height: 26px;
    padding: 2px;
    border: 0;
    border-radius: 999px;
    background: rgba(128, 128, 128, 0.35);
    cursor: pointer;
    transition: background 0.15s ease;
  }

  .swal-switch.on {
    background: var(--swal-accent, #2563eb);
  }

  .swal-switch-thumb {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: #ffffff;
    transition: transform 0.15s ease;
  }

  .swal-switch.on .swal-switch-thumb {
    transform: translateX(20px);
  }

  :global([dir='rtl']) .swal-switch.on .swal-switch-thumb {
    transform: translateX(-20px);
  }

  .swal-settings-empty {
    color: var(--swal-text-muted, inherit);
    margin: 0;
  }

  @media (max-width: 760px) {
    .swal-settings {
      grid-template-columns: minmax(0, 1fr);
    }
    .swal-settings-side {
      border-inline-end: 0;
      border-bottom: 1px solid var(--swal-border, rgba(128, 128, 128, 0.2));
    }
    .swal-settings-row {
      flex-direction: column;
      align-items: flex-start;
    }
    .swal-settings-body {
      padding: 1rem;
    }
  }
</style>
