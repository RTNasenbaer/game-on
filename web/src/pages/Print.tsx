import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { PrintBracket, type PrintMode } from '../components/PrintBracket'
import { svgToPdf } from '../lib/pdf'

const MODES: { id: PrintMode; label: string; hint: string }[] = [
  { id: 'empty', label: 'Leer', hint: 'Nur die Auslosung, zum Ausfüllen mit Stift.' },
  { id: 'results', label: 'Ergebnisse', hint: 'Alle bisher gespielten Spiele mit Satzergebnis.' },
  { id: 'picks', label: 'Mein Tipp-Baum', hint: 'Deine Tipps. Nach den Spielen grün oder rot markiert.' },
]

export default function Print() {
  const { matches, players, picks, session, displayName } = useStore()
  const [mode, setMode] = useState<PrintMode>('empty')
  const [format, setFormat] = useState<'a3' | 'a4'>('a3')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const svg = useRef<SVGSVGElement>(null)

  // Seitenformat für den Browser-Druck
  useEffect(() => {
    const style = document.createElement('style')
    style.textContent = `@page { size: ${format === 'a3' ? 'A3' : 'A4'} landscape; margin: 0; }
      @media print { .print-svg { width: ${format === 'a3' ? '420mm' : '297mm'} !important; height: ${format === 'a3' ? '297mm' : '210mm'} !important; } }`
    document.head.appendChild(style)
    return () => style.remove()
  }, [format])

  const download = async () => {
    if (!svg.current) return
    setBusy(true); setErr(null)
    try {
      const { save } = await svgToPdf(svg.current, format, `game-on-turnierbaum-${mode === 'empty' ? 'leer' : mode === 'results' ? 'ergebnisse' : 'tipps'}-${format.toUpperCase()}.pdf`)
      save()
    } catch {
      setErr('PDF konnte nicht erstellt werden. Nutze stattdessen „Drucken“ und wähle „Als PDF speichern“.')
    }
    setBusy(false)
  }

  const chip = (on: boolean) => `rounded-xl px-3.5 py-2 text-sm font-semibold ${on ? 'bg-chalk text-felt' : 'bg-board'}`
  const pickCount = Object.keys(picks).length

  return (
    <div>
      <div className="no-print">
        <h1 className="mb-2 font-display text-5xl leading-none font-black">Turnierbaum drucken</h1>
        <p className="mb-6 max-w-2xl text-wire">Alle 128 Spieler auf einem Blatt. A3 ist gut lesbar, auf A4 wird die Schrift klein, reicht aber für den Kühlschrank.</p>

        <div className="mb-4 flex flex-wrap gap-6">
          <div>
            <div className="mb-2 text-sm text-wire">Inhalt</div>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Inhalt">
              {MODES.map((m) => (
                <button key={m.id} role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)} className={chip(mode === m.id)}>{m.label}</button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 text-sm text-wire">Papier</div>
            <div className="flex gap-2" role="radiogroup" aria-label="Papierformat">
              {(['a3', 'a4'] as const).map((f) => (
                <button key={f} role="radio" aria-checked={format === f} onClick={() => setFormat(f)} className={chip(format === f)}>{f.toUpperCase()} quer</button>
              ))}
            </div>
          </div>
        </div>
        <p className="mb-4 text-sm text-wire">{MODES.find((m) => m.id === mode)!.hint}</p>
        {mode === 'picks' && !session && (
          <p className="mb-4 text-sm"><Link to="/konto" className="font-semibold text-treble underline">Melde dich an</Link>, um deinen Tipp-Baum zu drucken.</p>
        )}
        {mode === 'picks' && session && pickCount === 0 && (
          <p className="mb-4 text-sm">Du hast noch keinen Tipp-Baum ausgefüllt. <Link to="/baum" className="font-semibold text-treble underline">Zum Turnierbaum</Link></p>
        )}

        <div className="mb-6 flex flex-wrap gap-3">
          <button onClick={download} disabled={busy} className="rounded-xl bg-treble px-5 py-3 font-bold text-white disabled:opacity-50">
            {busy ? 'PDF wird erstellt …' : 'PDF herunterladen'}
          </button>
          <button onClick={() => window.print()} className="rounded-xl px-5 py-3 font-bold ring-1 ring-wire/50">Drucken</button>
        </div>
        {err && <p role="alert" className="mb-4 text-sm font-semibold text-miss">{err}</p>}
      </div>

      <div className="print-area overflow-x-auto rounded-xl bg-white shadow-2xl">
        <div className="print-scale min-w-[900px]">
          <PrintBracket ref={svg} mode={mode} matches={matches} players={players} picks={picks} ownerName={displayName} />
        </div>
      </div>
    </div>
  )
}
