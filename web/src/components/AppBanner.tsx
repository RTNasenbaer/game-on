import { useState } from 'react'
import { useI18n } from '../lib/i18n'
import { isNative } from '../lib/native'

export const APK_URL = 'https://github.com/RTNasenbaer/game-on/releases/latest/download/game-on.apk'

/** Hinweis auf die Android-App, nur im Browser auf Android-Geräten. */
export function AppBanner() {
  const { t } = useI18n()
  const [hidden, setHidden] = useState(() => localStorage.getItem('appBannerHidden') === '1')
  if (isNative || hidden || !/android/i.test(navigator.userAgent)) return null
  return (
    <div className="mb-5 flex items-start gap-3 rounded-2xl border border-bull/40 bg-board p-4">
      <div className="flex-1 text-sm">
        <p className="font-semibold">{t('app.getApp')}</p>
        <p className="mt-1 text-wire">{t('app.getAppHint')}</p>
        <a href={APK_URL} className="mt-3 inline-block rounded-xl bg-treble px-4 py-2 font-bold text-white">{t('app.download')}</a>
      </div>
      <button onClick={() => { localStorage.setItem('appBannerHidden', '1'); setHidden(true) }} aria-label={t('app.dismiss')}
        className="grid size-8 shrink-0 place-items-center rounded-full text-lg text-wire">×</button>
    </div>
  )
}
