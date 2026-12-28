// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import SettingsShell from '../src/components/SettingsShell.svelte';

describe('SettingsShell — alcance y presets de silenciado', () => {
  it('muestra etiqueta de alcance y dispara presets de silenciado 1 h / 8 h / 24 h', async () => {
    const onchange = vi.fn();
    const { getByTestId, getByText } = render(SettingsShell, {
      props: {
        title: 'Ajustes',
        scope: 'studio',
        sections: [
          {
            id: 'notificaciones',
            label: 'Notificaciones',
            groups: [
              {
                title: 'Silenciar avisos',
                items: [
                  {
                    id: 'snooze',
                    label: 'Silenciar notificaciones',
                    description: 'Pausa avisos temporales del estudio.',
                    kind: 'snooze',
                    scope: 'device',
                    inherited: true,
                    value: null,
                  },
                ],
              },
            ],
          },
        ],
        onchange,
      },
    });

    expect(getByTestId('swal-settings-scope').textContent?.trim()).toBe('Estudio');
    expect(getByText('Dispositivo')).toBeTruthy();
    expect(getByText('Heredado')).toBeTruthy();

    await fireEvent.click(getByText('8 h'));
    expect(onchange).toHaveBeenCalledTimes(1);
    const [id, untilIso] = onchange.mock.calls[0];
    expect(id).toBe('snooze');
    expect(typeof untilIso).toBe('string');
    expect(Date.parse(untilIso)).toBeGreaterThan(Date.now() + 7 * 3600_000);
  });
});
