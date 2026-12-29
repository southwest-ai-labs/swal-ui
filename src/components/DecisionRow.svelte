<script>
  /**
   * DecisionRow — Una petición que alguien debe aceptar o rechazar. Primero qué cambia; quién y cuándo, debajo;
   * lo demás, plegado. Se usa suelta o en una lista de filas.
   *
   * items: [{ id, label, note?, status?, checked?, disabled? }]. Con más de uno se puede elegir qué se acepta.
   * actions / details / children: snippets con los botones, lo plegado y los avisos siempre visibles.
   */
  import Disclosure from './Disclosure.svelte';
  let { title = '', source = '', time = '', timeTitle, badge = '', tone = 0, urgent = false, done = false, items = [], ontoggle, detailsLabel = 'Detalles', actions, details, children, ...rest } = $props();
  const single = $derived(items.length === 1 ? items[0] : null);
</script>

<article class="decision" class:done style:--c="var(--studio-{tone}, var(--swal-border-strong))" {...rest}>
  <div class="what">
    <h3>{title || single?.label}</h3>
    <p class="meta">
      {#if source}<span class="source">{source}</span>{/if}
      {#if time}<span class:urgent title={timeTitle}>{time}</span>{/if}
      {#if single?.status}<span>{single.status}</span>{/if}
      {#if badge}<span class="badge">{badge}</span>{/if}
    </p>
    {#if single?.note}<p class="note">{single.note}</p>{/if}
    {#if items.length > 1}
      <ul>
        {#each items as item (item.id)}
          <li>
            <label>
              <input type="checkbox" checked={item.checked !== false} disabled={item.disabled} onchange={(e) => ontoggle?.(item.id, e.currentTarget.checked)} />
              <span>{item.label}</span>
              {#if item.status}<small>{item.status}</small>{/if}
            </label>
            {#if item.note}<p class="note">{item.note}</p>{/if}
          </li>
        {/each}
      </ul>
    {/if}
    {@render children?.()}
  </div>
  {#if actions}<div class="actions">{@render actions()}</div>{/if}
  {#if details}<div class="more"><Disclosure variant="plain" label={detailsLabel}>{@render details()}</Disclosure></div>{/if}
</article>

<style>
  .decision { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 20px; padding: 16px 0 10px 18px; border-block-start: 1px solid var(--swal-border); color: var(--swal-text); }
  .decision::before { content: ''; position: absolute; inset-block: 19px auto; inset-inline-start: 0; width: 4px; height: 34px; border-radius: 2px; background: var(--c); }
  .what { min-width: 0; }
  h3, p { margin: 0; }
  h3 { font-size: 1.02rem; font-weight: 650; line-height: 1.3; letter-spacing: -.01em; overflow-wrap: anywhere; }
  .meta { display: flex; flex-wrap: wrap; gap: 2px 12px; margin-block-start: 3px; color: var(--swal-text-secondary); font-size: .86rem; }
  .urgent { color: var(--swal-danger); font-weight: 600; }
  .badge { color: var(--swal-text); font-weight: 600; font-variant-numeric: tabular-nums; }
  .note { margin-block-start: 6px; color: var(--swal-warning); font-size: .88rem; }
  ul { list-style: none; margin: 10px 0 0; padding: 0; }
  label { display: flex; align-items: flex-start; gap: 10px; min-height: 34px; padding-block: 6px; font-size: .92rem; cursor: pointer; }
  input { flex: none; width: 17px; height: 17px; margin: 2px 0 0; accent-color: var(--swal-accent); }
  label span { min-width: 0; overflow-wrap: anywhere; }
  small { flex: none; margin-inline-start: auto; color: var(--swal-text-muted); font-size: .82rem; }
  .actions { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: flex-end; gap: 8px; }
  .more { grid-column: 1 / -1; min-width: 0; font-size: .88rem; }
  .done h3 { font-weight: 550; }
  .done::before { opacity: .35; }
  @media (pointer: coarse), (max-width: 640px) { label { min-height: 44px; align-items: center; } input { margin: 0; } }
  @media (max-width: 640px) { .decision { grid-template-columns: minmax(0, 1fr); } .actions { justify-content: flex-start; margin-block-start: 8px; } }
</style>
