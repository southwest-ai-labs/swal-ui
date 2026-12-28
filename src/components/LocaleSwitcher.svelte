<script>
  /**
   * LocaleSwitcher — Selector de idioma Top 20 con soporte RTL (ar, ur) y búsqueda rápida.
   * Zero-dependency Svelte 5 component. Al seleccionar un idioma actualiza opcionalmente
   * `<html lang dir>` y emite el evento `swal:localechange` en `document`.
   */

  const DEFAULT_LOCALES = [
    { code: 'en', englishName: 'English', nativeName: 'English', dir: 'ltr' },
    { code: 'zh-Hans', englishName: 'Mandarin Chinese', nativeName: '简体中文', dir: 'ltr' },
    { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr' },
    { code: 'es', englishName: 'Spanish', nativeName: 'Español', dir: 'ltr' },
    { code: 'fr', englishName: 'French', nativeName: 'Français', dir: 'ltr' },
    { code: 'ar', englishName: 'Arabic', nativeName: 'العربية', dir: 'rtl' },
    { code: 'bn', englishName: 'Bengali', nativeName: 'বাংলা', dir: 'ltr' },
    { code: 'pt', englishName: 'Portuguese', nativeName: 'Português', dir: 'ltr' },
    { code: 'ru', englishName: 'Russian', nativeName: 'Русский', dir: 'ltr' },
    { code: 'ur', englishName: 'Urdu', nativeName: 'اردو', dir: 'rtl' },
    { code: 'id', englishName: 'Indonesian', nativeName: 'Bahasa Indonesia', dir: 'ltr' },
    { code: 'de', englishName: 'German', nativeName: 'Deutsch', dir: 'ltr' },
    { code: 'ja', englishName: 'Japanese', nativeName: '日本語', dir: 'ltr' },
    { code: 'sw', englishName: 'Swahili', nativeName: 'Kiswahili', dir: 'ltr' },
    { code: 'mr', englishName: 'Marathi', nativeName: 'मराठी', dir: 'ltr' },
    { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', dir: 'ltr' },
    { code: 'tr', englishName: 'Turkish', nativeName: 'Türkçe', dir: 'ltr' },
    { code: 'ko', englishName: 'Korean', nativeName: '한국어', dir: 'ltr' },
    { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', dir: 'ltr' },
    { code: 'vi', englishName: 'Vietnamese', nativeName: 'Tiếng Việt', dir: 'ltr' },
  ];

  let {
    value = 'es',
    locales = DEFAULT_LOCALES,
    label = 'Idioma',
    searchPlaceholder = 'Buscar idioma...',
    compact = false,
    applyToDocument = true,
    onchange = undefined,
  } = $props();

  let open = $state(false);
  let query = $state('');
  /** @type {HTMLDivElement | null} */
  let rootEl = $state(null);

  const selectedLocale = $derived(
    locales.find((item) => item.code.toLowerCase() === String(value).toLowerCase()) ?? locales[0],
  );

  const filteredLocales = $derived.by(() => {
    const q = query.trim().toLowerCase();
    if (!q) return locales;
    return locales.filter(
      (item) =>
        item.nativeName.toLowerCase().includes(q) ||
        item.englishName.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q),
    );
  });

  $effect(() => {
    if (!open) return;
    /** @param {MouseEvent} event */
    const onOutsideClick = (event) => {
      if (rootEl && event.target instanceof Node && !rootEl.contains(event.target)) {
        open = false;
      }
    };
    /** @param {KeyboardEvent} event */
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        open = false;
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  });

  /**
   * @param {{ code: string; dir: string }} item
   */
  function selectLocale(item) {
    const dir = item.dir === 'rtl' ? 'rtl' : 'ltr';
    value = item.code;
    open = false;
    query = '';

    if (applyToDocument && typeof document !== 'undefined') {
      document.documentElement.setAttribute('lang', item.code);
      document.documentElement.setAttribute('dir', dir);
      document.dispatchEvent(
        new CustomEvent('swal:localechange', {
          detail: { locale: item.code, dir },
        }),
      );
    }

    if (typeof onchange === 'function') {
      onchange(item.code, dir);
    }
  }
</script>

<div class="swal-locale-switcher" bind:this={rootEl} data-testid="locale-switcher">
  <button
    type="button"
    class="locale-trigger swal-chamfer-sm"
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-label={label}
    data-testid="locale-switcher-trigger"
    onclick={() => {
      open = !open;
    }}
  >
    <span class="locale-globe" aria-hidden="true">🌐</span>
    {#if !compact}
      <span class="locale-current">{selectedLocale?.nativeName ?? value}</span>
    {/if}
    <span class="locale-code swal-ltr-isolate">{selectedLocale?.code ?? value}</span>
    {#if selectedLocale?.dir === 'rtl'}
      <span class="locale-rtl-tag" title="Right-to-Left">RTL</span>
    {/if}
    <span class="locale-caret" aria-hidden="true">{open ? '▴' : '▾'}</span>
  </button>

  {#if open}
    <div
      class="locale-popover swal-chamfer-sm"
      role="dialog"
      aria-label={label}
      data-testid="locale-switcher-popover"
    >
      <input
        type="search"
        class="locale-search"
        bind:value={query}
        placeholder={searchPlaceholder}
        aria-label={searchPlaceholder}
        data-testid="locale-switcher-search"
      />

      <ul class="locale-list" role="listbox" aria-label={label}>
        {#each filteredLocales as item (item.code)}
          <li role="presentation">
            <button
              type="button"
              role="option"
              class="locale-option"
              class:active={item.code === selectedLocale?.code}
              aria-selected={item.code === selectedLocale?.code}
              data-locale={item.code}
              data-dir={item.dir}
              data-testid="locale-option-{item.code}"
              onclick={() => selectLocale(item)}
            >
              <span class="locale-names">
                <span class="locale-native" dir={item.dir}>{item.nativeName}</span>
                <span class="locale-english">{item.englishName}</span>
              </span>
              <span class="locale-meta">
                {#if item.dir === 'rtl'}
                  <span class="locale-rtl-tag">RTL</span>
                {/if}
                <span class="locale-code-pill swal-ltr-isolate">{item.code}</span>
              </span>
            </button>
          </li>
        {:else}
          <li class="locale-empty">—</li>
        {/each}
      </ul>
    </div>
  {/if}
</div>

<style>
  .swal-locale-switcher {
    position: relative;
    display: inline-block;
  }

  .locale-trigger {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px;
    background: var(--swal-bg-surface);
    color: var(--swal-text);
    border: 1px solid var(--swal-border);
    cursor: pointer;
    font-size: 0.85rem;
    line-height: 1.2;
    transition: background-color 150ms ease, border-color 150ms ease;
  }

  .locale-trigger:hover {
    background: var(--swal-hover-bg);
  }

  .locale-trigger:focus-visible {
    outline: 2px solid var(--swal-accent);
    outline-offset: 2px;
  }

  .locale-code {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.72rem;
    color: var(--swal-text-muted);
    text-transform: uppercase;
  }

  .locale-rtl-tag {
    font-size: 0.65rem;
    font-weight: 600;
    padding: 1px 4px;
    border: 1px solid var(--swal-border);
    color: var(--swal-accent);
  }

  .locale-caret {
    font-size: 0.7rem;
    color: var(--swal-text-muted);
  }

  .locale-popover {
    position: absolute;
    inset-block-start: calc(100% + 6px);
    inset-inline-end: 0;
    z-index: 60;
    width: 260px;
    max-width: calc(100vw - 24px);
    background: var(--swal-bg-surface);
    border: 1px solid var(--swal-border);
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.25);
    padding: 6px;
  }

  .locale-search {
    width: 100%;
    box-sizing: border-box;
    padding: 6px 8px;
    margin-block-end: 6px;
    background: transparent;
    color: var(--swal-text);
    border: 1px solid var(--swal-border);
    font-size: 0.82rem;
    text-align: start;
  }

  .locale-search:focus-visible {
    outline: 2px solid var(--swal-accent);
    outline-offset: 1px;
  }

  .locale-list {
    list-style: none;
    margin: 0;
    padding: 0;
    max-height: 260px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .locale-option {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 8px;
    background: transparent;
    color: var(--swal-text);
    border: none;
    cursor: pointer;
    text-align: start;
    transition: background-color 120ms ease;
  }

  .locale-option:hover {
    background: var(--swal-hover-bg);
  }

  .locale-option.active {
    background: var(--swal-accent);
    color: var(--swal-accent-contrast);
  }

  .locale-option.active .locale-english,
  .locale-option.active .locale-code-pill,
  .locale-option.active .locale-rtl-tag {
    color: var(--swal-accent-contrast);
    border-color: currentColor;
  }

  .locale-names {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .locale-native {
    font-size: 0.86rem;
    font-weight: 500;
  }

  .locale-english {
    font-size: 0.72rem;
    color: var(--swal-text-muted);
  }

  .locale-meta {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  .locale-code-pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.7rem;
    color: var(--swal-text-muted);
  }

  .locale-empty {
    padding: 10px;
    text-align: center;
    color: var(--swal-text-muted);
    font-size: 0.82rem;
  }
</style>
