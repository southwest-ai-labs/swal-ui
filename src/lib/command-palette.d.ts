export interface CommandItem {
  id: string;
  label: string;
  hint?: string;
  group?: string;
  description?: string;
  keywords?: string[];
  action: () => void;
}

export type CommandSource =
  | CommandItem[]
  | ((query: string) => CommandItem[] | Promise<CommandItem[]>);

export interface CommandPaletteState {
  open: boolean;
  query: string;
  version: number;
}

export function registerCommandSource(id: string, source: CommandSource): () => void;
export function unregisterCommandSource(id: string): void;
export function openCommandPalette(initialQuery?: string): void;
export function closeCommandPalette(): void;
export function toggleCommandPalette(): void;
export function isCommandPaletteOpen(): boolean;
export function subscribeCommandPalette(listener: (state: CommandPaletteState) => void): () => void;
export function filterCommands(items: CommandItem[], query?: string): CommandItem[];
export function resolveCommandItems(query?: string): Promise<CommandItem[]>;
export function getCommandItems(query?: string): CommandItem[];
export function bindCommandPaletteShortcut(targetWindow?: Window): () => void;
export function resetCommandPaletteBus(): void;
