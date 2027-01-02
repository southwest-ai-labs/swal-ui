<script>
  /**
   * SettingsShell — Menú de ajustes de dos columnas inspirado en T3 Code.
   * Incluye barra lateral con buscador (atajo "/"), categorías agrupadas,
   * breadcrumb superior, etiqueta de alcance opcional (Dispositivo / Estudio / Proyecto),
   * presets de silenciado de notificaciones (1 h, 8 h, 24 h),
   * botón de restauración y tarjetas de filas con toggles/selects/acciones.
   * 100% basado en propiedades lógicas CSS (RTL-ready), áreas táctiles >= 44px
   * y respeto a prefers-reduced-motion.
   */
  import { onMount } from 'svelte';

  const SCOPE_LABELS = {
    device: 'Dispositivo',
    studio: 'Estudio',
    project: 'Proyecto',
  };

  const DEFAULT_SNOOZE_PRESETS = [
    { label: '1 h', hours: 1 },
    { label: '8 h', hours: 8 },
    { label: '24 h', hours: 24 },
  ];

  let {
    title = 'Ajustes',
    sections = [],
    activeId = $bindable(''),
    scope = undefined,
    scopeLabel = undefined,
    searchPlaceholder = 'Buscar',
    resetLabel = 'Restaurar los valores predeterminados del dispositivo',
    onreset = undefined,
    onitemreset = undefined,
    onclose = undefined,
    onchange = undefined,
    onaction = undefined,
  } = $props();

  let query = $state('');
  let searchEl = $state(null);

  const normalizedQuery = $derived(query.trim().toLowerCase());

  const resolvedHeaderScope = $derived(
    scopeLabel ?? (scope ? (SCOPE_LABELS[scope] ?? scope) : ''),
  );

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

  function resolveItemScope(item) {
    if (item.scopeLabel) return item.scopeLabel;
    if (item.scope) return SCOPE_LABELS[item.scope] ?? item.scope;
    return '';
  }

  function toggleItem(item) {
    const next = !Boolean(item.value);
    onchange?.(item.id, next);
  }

  function selectItem(item, event) {
    onchange?.(item.id, event.currentTarget.value);
  }

  function applySnooze(item, hours) {
    if (hours === null) {
      onchange?.(item.id, null);
      return;
    }
    const until = new Date(Date.now() + hours * 3600_000).toISOString();
    onchange?.(item.id, until);
  }

  function isSnoozeActive(value) {
    if (!value || typeof value !== 'string') return false;
    const ms = Date.parse(value);
    return Number.isFinite(ms) && ms > Date.now();
  }

  function formatSnoozeUntil(value) {
    const ms = Date.parse(value);
    if (!Number.isFinite(ms)) return '';
    try {
      return new Intl.DateTimeFormat('es', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: 'short',
      }).format(new Date(ms));
    } catch {
      return value;
    }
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
      <div class="swal-settings-crumb-wrap">
        <p class="swal-settings-crumb">
          <span class="muted">{title}</span>
          <span class="muted" aria-hidden="true">/</span>
          <strong>{currentSection?.label ?? ''}</strong>
        </p>
        {#if resolvedHeaderScope}
          <span class="swal-settings-scope" data-testid="swal-settings-scope">
            {resolvedHeaderScope}
          </span>
        {/if}
      </div>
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
                {@const itemScope = resolveItemScope(item)}
                <div class="swal-settings-row" data-setting-id={item.id}>
                  <div class="swal-settings-copy">
                    <div class="swal-settings-label-row">
                      <span class="swal-settings-label">{item.label}</span>
                      {#if itemScope}
                        <span class="swal-settings-scope-pill" data-scope={item.scope ?? 'custom'}>
                          {itemScope}
                        </span>
                      {/if}
                      {#if item.inherited}
                        <span class="swal-settings-inherited">Heredado</span>
                      {/if}
                    </div>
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
                        class="swal-switch-hit"
                        onclick={() => toggleItem(item)}
                      >
                        <span class="swal-switch" class:on={Boolean(item.value)}>
                          <span class="swal-switch-thumb"></span>
                        </span>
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
                    {:else if item.kind === 'snooze'}
                      <div class="swal-snooze-group" role="group" aria-label={item.label}>
                        {#each item.presets ?? DEFAULT_SNOOZE_PRESETS as preset (preset.hours)}
                          <button
                            type="button"
                            class="swal-snooze-btn"
                            onclick={() => applySnooze(item, preset.hours)}
                          >
                            {preset.label}
                          </button>
                        {/each}
                        {#if isSnoozeActive(item.value)}
                          <button
                            type="button"
                            class="swal-snooze-btn active"
                            title="Silenciado hasta {formatSnoozeUntil(item.value)}"
                            onclick={() => applySnooze(item, null)}
                          >
                            Reactivar ({formatSnoozeUntil(item.value)})
                          </button>
                        {/if}
                      </div>
                    {:else if item.kind === 'link'}
                      <a class="swal-settings-btn" href={item.href}>{item.actionLabel ?? 'Abrir'}</a>
                    {:else if item.kind === 'action'}
                      <button type="button" class="swal-settings-btn" onclick={() => onaction?.(item.id)}>
                        {item.actionLabel ?? 'Ejecutar'}
                      </button>
                    {:else if item.badge}
                      <span class="swal-settings-badge">{item.badge}</span>
                    {/if}
                    {#if item.canReset && onitemreset}
                      <button
                        type="button"
                        class="swal-settings-item-reset"
                        aria-label="Restaurar {item.label}"
                        onclick={() => onitemreset?.(item.id)}
                      >
                        Restaurar
                      </button>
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
    padding-block: 0.1rem;
    padding-inline: 0.35rem;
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
    margin-block-start: 0.75rem;
    margin-block-end: 0.2rem;
    margin-inline: 0;
    padding-inline: 0.65rem;
    font-size: 0.74rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: var(--swal-text-muted, rgba(128, 128, 128, 0.8));
    text-align: start;
  }

  .swal-settings-tab {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    width: 100%;
    min-height: 44px;
    padding-block: 0.4rem;
    padding-inline: 0.65rem;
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
    padding-block: 0.85rem;
    padding-inline: 1.25rem;
    border-block-end: 1px solid var(--swal-border, rgba(128, 128, 128, 0.2));
  }

  .swal-settings-crumb-wrap {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.55rem;
  }

  .swal-settings-crumb {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    margin: 0;
    font-size: 0.9rem;
  }

  .swal-settings-scope,
  .swal-settings-scope-pill,
  .swal-settings-inherited {
    display: inline-flex;
    align-items: center;
    padding-block: 0.12rem;
    padding-inline: 0.5rem;
    border-radius: 999px;
    border: 1px solid var(--swal-border, rgba(128, 128, 128, 0.3));
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--swal-text-muted, inherit);
  }

  .swal-settings-scope {
    background: var(--swal-surface-elevated, rgba(128, 128, 128, 0.12));
    color: var(--swal-text, inherit);
  }

  .swal-settings-head-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .swal-settings-ghost,
  .swal-settings-close {
    min-height: 44px;
    padding-block: 0.4rem;
    padding-inline: 0.75rem;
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
    padding-block: 1.4rem;
    padding-inline: 1.6rem;
    max-width: 780px;
    width: 100%;
    box-sizing: border-box;
  }

  .swal-settings-group h3 {
    margin-block-start: 0;
    margin-block-end: 0.65rem;
    margin-inline: 0;
    font-size: 0.95rem;
    font-weight: 650;
    text-align: start;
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
    padding-block: 0.95rem;
    padding-inline: 1.1rem;
    border-block-end: 1px solid var(--swal-border, rgba(128, 128, 128, 0.16));
  }

  .swal-settings-row:last-child {
    border-block-end: 0;
  }

  .swal-settings-copy {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    min-width: 0;
    text-align: start;
  }

  .swal-settings-label-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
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
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 0.45rem;
    flex-shrink: 0;
  }

  .swal-settings-ctrl select {
    min-height: 44px;
    min-width: 150px;
    padding-block: 0.35rem;
    padding-inline: 0.7rem;
    border-radius: 8px;
    border: 1px solid var(--swal-border, rgba(128, 128, 128, 0.3));
    background: var(--swal-bg, transparent);
    color: inherit;
    font: inherit;
    font-size: 0.86rem;
  }

  .swal-settings-btn,
  .swal-snooze-btn,
  .swal-settings-item-reset {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    padding-block: 0.4rem;
    padding-inline: 0.85rem;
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

  .swal-settings-btn:hover,
  .swal-snooze-btn:hover,
  .swal-settings-item-reset:hover {
    background: var(--swal-hover, rgba(128, 128, 128, 0.12));
  }

  .swal-snooze-group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
  }

  .swal-snooze-btn.active {
    border-color: var(--swal-accent, #f2efe6);
    background: var(--swal-accent, #f2efe6);
    color: var(--swal-on-accent, #171612);
    font-weight: 600;
  }

  .swal-settings-badge {
    display: inline-flex;
    align-items: center;
    padding-block: 0.2rem;
    padding-inline: 0.6rem;
    border-radius: 999px;
    border: 1px solid var(--swal-border, rgba(128, 128, 128, 0.3));
    font-size: 0.78rem;
    font-weight: 600;
  }

  .swal-switch-hit {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 46px;
    min-height: 44px;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
  }

  .swal-switch {
    position: relative;
    display: inline-flex;
    align-items: center;
    width: 46px;
    height: 26px;
    padding: 2px;
    border-radius: 999px;
    background: rgba(128, 128, 128, 0.35);
    transition: background 0.15s ease;
  }

  .swal-switch.on {
    background: var(--swal-accent, #f2efe6);
  }

  .swal-switch-thumb {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: var(--swal-text, #f2efe6);
    transition: transform 0.15s ease, background 0.15s ease;
  }

  .swal-switch.on .swal-switch-thumb {
    background: var(--swal-on-accent, #171612);
    transform: translateX(20px);
  }

  :global([dir='rtl']) .swal-switch.on .swal-switch-thumb {
    transform: translateX(-20px);
  }

  .swal-settings-empty {
    color: var(--swal-text-muted, inherit);
    margin: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .swal-switch,
    .swal-switch-thumb {
      transition: none;
    }
  }

  @media (max-width: 760px) {
    .swal-settings {
      grid-template-columns: minmax(0, 1fr);
    }
    .swal-settings-side {
      border-inline-end: 0;
      border-block-end: 1px solid var(--swal-border, rgba(128, 128, 128, 0.2));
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
