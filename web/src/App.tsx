import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import { StoreProvider, useStore } from './lib/store'
import { Logo } from './components/Logo'
import Matches from './pages/Matches'
import Bracket from './pages/Bracket'
import Leaderboard from './pages/Leaderboard'
import Groups from './pages/Groups'
import Account from './pages/Account'
import Join from './pages/Join'
import Print from './pages/Print'

const NAV = [
  { to: '/', label: 'Spiele', icon: 'M4 6h16M4 12h16M4 18h10' },
  { to: '/baum', label: 'Baum', icon: 'M4 5h5v4H4zM4 15h5v4H4zM9 7h3v10H9M12 12h4M16 10h4v4h-4z' },
  { to: '/rangliste', label: 'Rangliste', icon: 'M5 20V11M12 20V5M19 20v-6' },
  { to: '/gruppen', label: 'Gruppen', icon: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M16 11a3 3 0 1 0 0-6M18 15c2 .5 4 2 4 5' },
]

function Shell() {
  const { ready, error, session, displayName } = useStore()
  const item = ({ isActive }: { isActive: boolean }) => `rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? 'bg-board text-chalk' : 'text-wire hover:text-chalk'}`
  return (
    <div className="min-h-dvh">
      <header className="pt-safe sticky top-0 z-30 border-b hairline bg-felt/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <NavLink to="/" aria-label="Game On! Startseite"><Logo /></NavLink>
          <nav className="hidden gap-1 md:flex" aria-label="Hauptmenü">
            {NAV.map((n) => <NavLink key={n.to} to={n.to} end className={item}>{n.label}</NavLink>)}
          </nav>
          <NavLink to="/konto" className="rounded-xl bg-board px-3 py-2 text-sm font-semibold">
            {session ? (displayName ?? 'Konto') : 'Anmelden'}
          </NavLink>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 md:pb-12">
        {error && <p role="alert" className="mb-4 rounded-xl bg-treble/20 p-3 text-sm">{error}</p>}
        {!ready ? <p className="text-wire">Lädt …</p> : (
          <Routes>
            <Route path="/" element={<Matches />} />
            <Route path="/baum" element={<Bracket />} />
            <Route path="/rangliste" element={<Leaderboard />} />
            <Route path="/gruppen" element={<Groups />} />
            <Route path="/konto" element={<Account />} />
            <Route path="/beitreten/:code" element={<Join />} />
            <Route path="/druck" element={<Print />} />
            <Route path="*" element={<Matches />} />
          </Routes>
        )}
      </main>

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t hairline bg-felt/95 backdrop-blur md:hidden" aria-label="Hauptmenü">
        <div className="grid grid-cols-4">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end
              className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${isActive ? 'text-chalk' : 'text-wire'}`}>
              {({ isActive }) => (
                <>
                  <svg viewBox="0 0 24 24" className={`size-6 ${isActive ? 'text-treble' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={n.icon} /></svg>
                  {n.label}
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
      <StoreProvider>
        <Shell />
      </StoreProvider>
    </HashRouter>
  )
}
