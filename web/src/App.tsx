import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import { StoreProvider, useStore } from './lib/store'
import { I18nProvider, LangSwitch, useI18n, type Key } from './lib/i18n'
import { Logo } from './components/Logo'
import Matches from './pages/Matches'
import Bracket from './pages/Bracket'
import Leaderboard from './pages/Leaderboard'
import Groups from './pages/Groups'
import Account from './pages/Account'
import Join from './pages/Join'
import Print from './pages/Print'
import Legal, { LegalLinks } from './pages/Legal'
import Help from './pages/Help'
import { GuideProvider, PageHint } from './components/Guide'

const NAV: { to: string; key: Key; icon: string; mobile: boolean }[] = [
  { to: '/', key: 'nav.matches', icon: 'M4 6h16M4 12h16M4 18h10', mobile: true },
  { to: '/baum', key: 'nav.bracket', icon: 'M4 5h5v4H4zM4 15h5v4H4zM9 7h3v10H9M12 12h4M16 10h4v4h-4z', mobile: true },
  { to: '/rangliste', key: 'nav.leaderboard', icon: 'M5 20V11M12 20V5M19 20v-6', mobile: true },
  { to: '/gruppen', key: 'nav.groups', icon: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M16 11a3 3 0 1 0 0-6M18 15c2 .5 4 2 4 5', mobile: true },
  { to: '/druck', key: 'nav.print', icon: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z', mobile: true },
]

function Shell() {
  const { ready, error, session, displayName } = useStore()
  const { t } = useI18n()
  const item = ({ isActive }: { isActive: boolean }) => `rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? 'bg-board text-chalk' : 'text-wire hover:text-chalk'}`
  return (
    <div className="min-h-dvh">
      <header className="pt-safe sticky top-0 z-30 border-b hairline bg-felt/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl 3xl:max-w-[1720px] items-center justify-between gap-2 px-3 py-3 min-[420px]:gap-3 min-[420px]:px-4">
          <NavLink to="/" aria-label={t('app.home')} className="shrink-0"><Logo /></NavLink>
          <nav className="hidden gap-1 md:flex" aria-label={t('nav.main')}>
            {NAV.map((n) => <NavLink key={n.to} to={n.to} end className={item}>{t(n.key)}</NavLink>)}
          </nav>
          <div className="flex min-w-0 items-center gap-1.5 min-[420px]:gap-2">
            <NavLink to="/hilfe" aria-label={t('nav.help')} title={t('nav.help')}
              className={({ isActive }) => `grid size-9 shrink-0 place-items-center rounded-xl font-display min-[420px]:size-10 text-xl font-black ${isActive ? 'bg-chalk text-felt' : 'bg-board'}`}>?</NavLink>
            <LangSwitch />
            <NavLink to="/konto" title={session ? (displayName ?? undefined) : undefined} className="min-w-0 max-w-36 truncate rounded-xl bg-board px-2.5 py-2 text-sm font-semibold min-[420px]:px-3">
              {session ? (displayName ?? t('nav.account')) : t('nav.login')}
            </NavLink>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl 3xl:max-w-[1720px] px-4 pt-6 pb-28 md:pb-12">
        {error && <p role="alert" className="mb-4 rounded-xl bg-treble/20 p-3 text-sm">{t(error)}</p>}
        {ready && <PageHint />}
        {!ready ? <p className="text-wire">{t('app.loading')}</p> : (
          <Routes>
            <Route path="/" element={<Matches />} />
            <Route path="/baum" element={<Bracket />} />
            <Route path="/rangliste" element={<Leaderboard />} />
            <Route path="/gruppen" element={<Groups />} />
            <Route path="/konto" element={<Account />} />
            <Route path="/beitreten/:code" element={<Join />} />
            <Route path="/druck" element={<Print />} />
            <Route path="/rechtliches" element={<Legal />} />
            <Route path="/hilfe" element={<Help />} />
            <Route path="*" element={<Matches />} />
          </Routes>
        )}
        <footer className="no-print mt-16 border-t hairline pt-5">
          <LegalLinks />
        </footer>
      </main>

      <nav className="no-print pb-safe fixed inset-x-0 bottom-0 z-30 border-t hairline bg-felt/95 backdrop-blur md:hidden" aria-label={t('nav.main')}>
        <div className="grid grid-cols-5">
          {NAV.filter((n) => n.mobile).map((n) => (
            <NavLink key={n.to} to={n.to} end
              className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${isActive ? 'text-chalk' : 'text-wire'}`}>
              {({ isActive }) => (
                <>
                  <svg viewBox="0 0 24 24" className={`size-6 ${isActive ? 'text-treble' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={n.icon} /></svg>
                  {t(n.key)}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <I18nProvider>
        <StoreProvider>
          <GuideProvider>
            <Shell />
          </GuideProvider>
        </StoreProvider>
      </I18nProvider>
    </HashRouter>
  )
}
