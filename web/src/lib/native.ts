import { Capacitor } from '@capacitor/core'

export const isNative = Capacitor.isNativePlatform()

// Zurück-Taste: offene Dialoge zuerst schließen, dann im Verlauf zurück, sonst App beenden.
const backHandlers: (() => void)[] = []
export function pushBackHandler(fn: () => void) {
  backHandlers.push(fn)
  return () => { const i = backHandlers.lastIndexOf(fn); if (i > -1) backHandlers.splice(i, 1) }
}

export async function initNative() {
  if (!isNative) return
  const [{ App }, { StatusBar, Style }, { SplashScreen }] = await Promise.all([
    import('@capacitor/app'), import('@capacitor/status-bar'), import('@capacitor/splash-screen'),
  ])
  document.documentElement.classList.add('native')
  StatusBar.setStyle({ style: Style.Dark }).catch(() => {})
  StatusBar.setBackgroundColor({ color: '#0A2A20' }).catch(() => {})
  App.addListener('backButton', ({ canGoBack }) => {
    const top = backHandlers.at(-1)
    if (top) top()
    else if (canGoBack && location.hash && location.hash !== '#/') history.back()
    else App.exitApp()
  })
  SplashScreen.hide().catch(() => {})
}

/** PDF in der App speichern und über das Teilen-Menü anbieten (Drucken, Drive, WhatsApp …). */
export async function sharePdf(blob: Blob, filename: string, title: string) {
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')])
  const data = await new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1])
    r.onerror = reject
    r.readAsDataURL(blob)
  })
  const { uri } = await Filesystem.writeFile({ path: filename, data, directory: Directory.Cache })
  await Share.share({ title, url: uri, dialogTitle: title })
}
