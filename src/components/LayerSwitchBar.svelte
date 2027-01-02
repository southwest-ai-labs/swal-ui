<script>
  /**
   * LayerSwitchBar — Conmutador de capas técnicas (MEP, estructura, mantenimiento).
   * Pensado para el tema COTA de @swal/ui; accesible con aria-pressed.
   */
  let {
    layers = [],
    activeIds = [],
    ontoggle = () => {},
  } = $props();

  function isOn(id) {
    return activeIds.includes(id);
  }
</script>

<div class="cota-layers" role="group" aria-label="Capas técnicas del plano">
  {#each layers as layer (layer.id)}
    {@const active = isOn(layer.id)}
    <button
      type="button"
      class="cota-layer-chip"
      class:is-active={active}
      aria-pressed={active}
      style={layer.color ? `--layer-dot: ${layer.color}` : undefined}
      onclick={() => ontoggle(layer.id)}
    >
      <span class="cota-layer-dot" aria-hidden="true"></span>
      <span>{layer.label}</span>
    </button>
  {/each}
</div>

<style>
  .cota-layers {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .cota-layer-chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    border-radius: 999px;
    border: 1px solid var(--swal-border);
    background: var(--swal-surface);
    color: var(--swal-text-secondary);
    font-family: var(--swal-font-mono, monospace);
    font-size: 12px;
    cursor: pointer;
    transition: border-color 0.2s ease, background-color 0.2s ease, color 0.2s ease;
  }

  .cota-layer-chip:hover {
    background: var(--swal-surface-hover, var(--swal-hover));
    color: var(--swal-text);
  }

  .cota-layer-chip.is-active {
    border-color: var(--layer-dot, var(--swal-accent));
    background: color-mix(in srgb, var(--layer-dot, var(--swal-accent)) 14%, var(--swal-surface));
    color: var(--swal-text);
  }

  .cota-layer-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--layer-dot, var(--swal-accent));
    opacity: 0.45;
  }

  .cota-layer-chip.is-active .cota-layer-dot {
    opacity: 1;
  }
</style>
