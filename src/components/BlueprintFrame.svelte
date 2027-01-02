<script>
  /**
   * BlueprintFrame — Marco arquitectónico con cotas, escala y barrido X-Ray opcional.
   * Diseñado para el tema COTA de @swal/ui, compatible con cualquier tema semántico.
   */
  let {
    title = '',
    widthLabel = '10.00 m',
    depthLabel = '25.00 m',
    scaleLabel = 'ESC 1:50',
    xray = false,
    grid = true,
    children,
  } = $props();
</script>

<figure class="cota-bp" class:cota-grid-bg={grid} data-xray={xray ? 'on' : 'off'}>
  <header class="cota-bp-top" aria-hidden="true">
    <span class="cota-bp-tick"></span>
    <span class="cota-bp-measure">{widthLabel}</span>
    <span class="cota-bp-tick"></span>
  </header>

  <div class="cota-bp-stage">
    <aside class="cota-bp-side" aria-hidden="true">
      <span class="cota-bp-measure-v">{depthLabel}</span>
    </aside>

    <div class="cota-bp-canvas">
      {#if xray}
        <div class="cota-bp-scan cota-xray-beam" aria-hidden="true"></div>
      {/if}
      {@render children?.()}
    </div>
  </div>

  {#if title || scaleLabel}
    <figcaption class="cota-bp-foot">
      <span class="cota-bp-title">{title}</span>
      <span class="cota-bp-scale">{scaleLabel}</span>
    </figcaption>
  {/if}
</figure>

<style>
  .cota-bp {
    position: relative;
    margin: 0;
    border: 1px solid var(--swal-border);
    border-radius: var(--swal-radius, 10px);
    background-color: var(--swal-surface);
    color: var(--swal-text);
    overflow: hidden;
  }

  .cota-bp-top {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 14px 6px 34px;
    border-bottom: 1px dashed var(--swal-border);
    font-family: var(--swal-font-mono, monospace);
    font-size: 11px;
    color: var(--swal-text-muted);
  }

  .cota-bp-tick {
    flex: 1;
    height: 1px;
    background: var(--swal-border-strong, var(--swal-border));
  }

  .cota-bp-stage {
    display: grid;
    grid-template-columns: 26px minmax(0, 1fr);
    min-height: 200px;
  }

  .cota-bp-side {
    display: flex;
    align-items: center;
    justify-content: center;
    border-right: 1px dashed var(--swal-border);
    font-family: var(--swal-font-mono, monospace);
    font-size: 11px;
    color: var(--swal-text-muted);
  }

  .cota-bp-measure-v {
    writing-mode: vertical-rl;
    transform: rotate(180deg);
  }

  .cota-bp-canvas {
    position: relative;
    padding: 16px;
    overflow: hidden;
  }

  .cota-bp-scan {
    position: absolute;
    inset-inline: 0;
    top: 0;
    height: 22%;
    pointer-events: none;
    background: linear-gradient(
      to bottom,
      transparent,
      color-mix(in srgb, var(--cota-mep-water, var(--swal-info, #38bdf8)) 22%, transparent),
      transparent
    );
    border-bottom: 1px solid var(--cota-mep-water, var(--swal-info, #38bdf8));
  }

  .cota-bp-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 14px;
    border-top: 1px solid var(--swal-border);
    background: color-mix(in srgb, var(--swal-bg) 55%, var(--swal-surface));
    font-family: var(--swal-font-mono, monospace);
    font-size: 11px;
  }

  .cota-bp-title {
    color: var(--swal-text-secondary);
    font-weight: 600;
  }

  .cota-bp-scale {
    color: var(--swal-accent);
    letter-spacing: 0.06em;
  }
</style>
