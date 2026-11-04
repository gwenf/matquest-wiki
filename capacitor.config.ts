import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.matnotes.bjj',
  appName: 'MatQuest Wiki',
  webDir: 'dist',
  ios: { contentInset: 'always' },
  server: { androidScheme: 'https' },
}

export default config
