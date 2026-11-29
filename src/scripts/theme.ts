export type Theme = 'light' | 'dark';

const KEY = 'theme';
// Browser bar colour per theme; matches --bg in global.css.
export const THEME_COLOR: Record<Theme, string> = { light: '#f3eee5', dark: '#0b0f12' };

export const currentTheme = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

/** Applies a theme, remembers it on this device and tells listeners (the globe recolours its map). */
export function setTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'dark') root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* storage unavailable: the choice lasts until the page is left */
  }
  window.dispatchEvent(new CustomEvent<Theme>('themechange', { detail: theme }));
}
