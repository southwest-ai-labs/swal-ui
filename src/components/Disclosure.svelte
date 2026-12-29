<script>
  /**
   * Disclosure — Lo que no se usa siempre se abre al pedirlo: un formulario, unos filtros, los detalles.
   * variant 'action' añade algo (botón con +); 'plain' solo enseña más.
   * Usa <details>, así funciona sin JavaScript y el navegador encuentra el texto plegado al buscar.
   */
  let { label, open = $bindable(false), variant = 'action', children, ...rest } = $props();
</script>

<details class="swal-disclosure" class:plain={variant === 'plain'} bind:open {...rest}>
  <summary><i aria-hidden="true"></i>{label}</summary>
  <div class="body">{@render children?.()}</div>
</details>

<style>
  details { min-width: 0; }
  summary { display: inline-flex; align-items: center; gap: 8px; max-width: 100%; min-height: 38px; padding: 0 14px 0 11px; border-radius: 10px; background: var(--swal-accent-muted); color: var(--swal-text); font-size: .9rem; font-weight: 600; list-style: none; cursor: pointer; }
  summary::-webkit-details-marker { display: none; }
  summary:hover { background: var(--swal-surface-active, var(--swal-hover)); }
  i { position: relative; flex: none; width: 11px; height: 11px; }
  i::before, i::after { content: ''; position: absolute; inset: 5px 0 auto; height: 1.5px; background: currentColor; transition: rotate .18s ease; }
  i::after { rotate: 90deg; }
  [open] > summary i::after { rotate: 0deg; }
  .body { padding-block: 14px 4px; }
  .plain > summary { padding-inline: 0; background: none; color: var(--swal-text-secondary); font-weight: 500; }
  .plain > summary:hover { color: var(--swal-text); }
  .plain > summary i { width: 7px; height: 7px; border: solid currentColor; border-width: 0 1.5px 1.5px 0; rotate: -45deg; transition: rotate .18s ease; }
  .plain > summary i::before, .plain > summary i::after { content: none; }
  .plain[open] > summary i { rotate: 45deg; }
  .plain > .body { padding-block-start: 4px; }
  @media (pointer: coarse), (max-width: 640px) { summary { min-height: 44px; } }
  @media (prefers-reduced-motion: reduce) { i, i::before, i::after { transition: none !important; } }
</style>
