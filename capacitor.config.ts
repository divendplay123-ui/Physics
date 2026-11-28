import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ru.fizkollok.app',
  appName: 'ФизКоллок',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#F6F8FB',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
