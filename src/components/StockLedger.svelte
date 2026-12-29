<script>
  /**
   * StockLedger — Movimientos de un producto con su saldo corrido.
   * Necesita `@swal/ui/inventory.css`. `rows`: [{ label, note?, change }], del más antiguo al más nuevo;
   * el saldo se calcula aquí a partir de `opening`, así nunca puede contradecir a los movimientos.
   */
  let { title = '', rows = [], opening = 0, locale = undefined, labels = {} } = $props();
  const text = $derived({ movement: 'Movimiento', change: 'Cantidad', balance: 'Saldo', ...labels });
  const number = $derived(new Intl.NumberFormat(locale));
  const signed = $derived(new Intl.NumberFormat(locale, { signDisplay: 'exceptZero' }));
  const lines = $derived.by(() => {
    let balance = opening;
    return rows.map((r) => ({ ...r, balance: (balance += r.change ?? 0) }));
  });
</script>

<table class="swal-ledger">
  {#if title}<caption>{title}</caption>{/if}
  <thead><tr><th scope="col">{text.movement}</th><th scope="col">{text.change}</th><th scope="col">{text.balance}</th></tr></thead>
  <tbody>
    {#each lines as r, i (i)}
      <tr>
        <td>{r.label}{#if r.note}<small>{r.note}</small>{/if}</td>
        <td class:in={r.change > 0} class:out={r.change < 0}>{r.change ? signed.format(r.change) : ''}</td>
        <td class="balance">{number.format(r.balance)}</td>
      </tr>
    {/each}
  </tbody>
</table>
