import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('Unscoped @swal/ui/components.css contract', () => {
  const pkgPath = path.resolve('package.json');
  const cssPath = path.resolve('src/styles/components.css');

  it('declares ./components.css export in package.json', () => {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    expect(pkg.exports['./components.css']).toEqual({
      types: './src/tokens/css.d.ts',
      default: './src/styles/components.css',
    });
  });

  it('ships unscoped primitive selectors without Svelte scope hashes', () => {
    const css = fs.readFileSync(cssPath, 'utf8');
    expect(css).toContain('.swal-btn');
    expect(css).toContain('.swal-input');
    expect(css).toContain('.swal-label');
    expect(css).toContain('.swal-error');
    expect(css).toContain('.swal-modal-root');
    expect(css).toContain('@keyframes swal-spin');
    expect(css).not.toMatch(/\.svelte-[a-z0-9]+/i);
  });
});
