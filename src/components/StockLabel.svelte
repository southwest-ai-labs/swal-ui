<script>
  /**
   * StockLabel — Etiqueta de estante: qué es, cuánto vale y cuánto queda.
   * Necesita `@swal/ui/inventory.css`. El estado sale de `stock` y `low`:
   * amarilla cuando quedan `low` o menos y rosada cuando no queda nada.
   */
  let { name, price = '', stock = 0, low = 5, labels = {} } = $props();
  const text = $derived({ left: 'Quedan', low: 'Pedir · quedan', out: 'Agotado', ...labels });
  const state = $derived(stock <= 0 ? 'out' : stock <= low ? 'low' : 'ok');
</script>

<span class="swal-stock-label" data-state={state}>
  <span class="name">{name}</span>
  {#if price}<span class="price">{price}</span>{/if}
  <span class="foot">
    <span class="left">{state === 'out' ? text.out : `${state === 'low' ? text.low : text.left} ${stock}`}</span>
    <span class="bars" aria-hidden="true"></span>
  </span>
</span>
