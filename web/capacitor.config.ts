import type { CapacitorConfig } from '@capacitor/cli'

// Die App lädt die Live-Website. So ist jede Änderung an der Website sofort
// auch in der App, ohne neue APK. Ohne Internet erscheint offline.html.
const config: CapacitorConfig = {
  appId: 'io.github.rtnasenbaer.gameon',
  appName: 'Game On!',
  webDir: 'dist',
  server: {
    url: 'https://rtnasenbaer.github.io/game-on/',
    errorPath: 'offline.html',
    androidScheme: 'https',
  },
  backgroundColor: '#0A2A20',
  plugins: {
    SplashScreen: { launchShowDuration: 900, backgroundColor: '#0A2A20', showSpinner: false },
    StatusBar: { style: 'DARK', backgroundColor: '#0A2A20', overlaysWebView: false },
  },
}

export default config
