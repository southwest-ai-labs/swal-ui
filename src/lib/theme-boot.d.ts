/**
 * Devuelve el codigo JS (IIFE) del script de arranque.
 * @param {{ themeKey?: string, fontKey?: string, themes?: string[], system?: { light: string, dark: string } }} [opts]
 *   `themes`: valores guardados que se aceptan como data-theme.
 *   `system`: temas que se aplican, segun el sistema, cuando no hay eleccion guardada.
 */
export function themeBootScript(opts?: {
    themeKey?: string;
    fontKey?: string;
    themes?: string[];
    system?: { light: string; dark: string };
}): string;
/**
 * Fija el tema en runtime y lo persiste. 'system' borra la eleccion y deja que
 * el CSS siga al sistema.
 * @param {string} theme 'system' o un valor de data-theme
 */
export function setTheme(theme: string, opts?: { themeKey?: string }): void;
export const THEME_STORAGE_KEY: "swal-theme";
export const FONT_STORAGE_KEY: "swal-font";
export const DEFAULT_THEMES: string[];
/**
 * Script minimo que marca <html class="js"> antes de pintar (lo necesita
 * MobileNav para plegar el menu sin salto de layout). `themeBootScript` ya lo
 * incluye; usalo solo si no usas el de tema.
 */
export const NAV_BOOT_SCRIPT: "(function(){document.documentElement.classList.add(\"js\");})();";
/** Script listo para insertar tal cual (valores por defecto). */
export const THEME_BOOT_SCRIPT: string;
