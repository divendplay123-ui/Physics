import { Capacitor, registerPlugin } from '@capacitor/core';

interface AppThemeBarsPlugin {
  setBarTheme(options: { dark: boolean; color: string }): Promise<void>;
}

const AppThemeBars = registerPlugin<AppThemeBarsPlugin>('AppThemeBars');

export const BAR_COLORS = {
  light: '#FFFFFF',
  dark: '#0F172A',
} as const;

export function syncSystemBars(darkMode: boolean): void {
  if (typeof document === 'undefined') return;

  const color = darkMode ? BAR_COLORS.dark : BAR_COLORS.light;

  // Keep browser / PWA theme-color and native color-scheme in sync
  document.documentElement.style.colorScheme = darkMode ? 'dark' : 'light';
  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', color);
  }

  // Sync native Android status bar, navigation bar, and edge-to-edge decorView background
  if (Capacitor.isNativePlatform()) {
    void AppThemeBars.setBarTheme({ dark: darkMode, color }).catch(() => {
      // Ignore if running in a build without the native plugin
    });
  }
}
