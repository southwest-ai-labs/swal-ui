export interface KeybindingDef {
  id: string;
  label: string;
  combo: string;
  scope?: string;
  description?: string;
}

export interface KeybindingConflict {
  combo: string;
  ids: string[];
}

export interface KeybindingSetResult {
  ok: boolean;
  conflictWith: string | null;
  reason?: 'unknown_id' | 'conflict';
}

export interface KeybindingsRegistry {
  getAll(): KeybindingDef[];
  get(id: string): KeybindingDef | null;
  set(id: string, combo: string, opts?: { force?: boolean }): KeybindingSetResult;
  reset(id: string): void;
  resetAll(): void;
  isCustomized(id: string): boolean;
  getConflicts(): KeybindingConflict[];
  subscribe(fn: (list: KeybindingDef[]) => void): () => void;
}

export function normalizeCombo(combo: string): string;
export function eventToCombo(event: KeyboardEvent, options?: { useMod?: boolean }): string;
export function matchesCombo(event: KeyboardEvent, combo: string): boolean;
export function formatCombo(combo: string, isMac?: boolean): string;
export function detectKeybindingConflicts(bindings: KeybindingDef[]): KeybindingConflict[];
export function createKeybindingsRegistry(
  defaults: KeybindingDef[],
  options?: { storageKey?: string; storage?: Storage | null },
): KeybindingsRegistry;
