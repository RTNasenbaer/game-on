import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { PrintBracket, type PrintMode } from '../components/PrintBracket'
import { svgToPdf } from '../lib/pdf'
import { isNative, sharePdf } from '../lib/native'
import { useI18n, type Key } from '../lib/i18n'

const MODES: { id: PrintMode; label: Key; hint: Key; file: Key }[] = [
  { id: 'empty', label: 'print.empty', hint: 'print.emptyHint', file: 'print.fileEmpty' },
  { id: 'results', label: 'print.results', hint: 'print.resultsHint', file: 'print.fileResults' },
  { id: 'picks', label: 'print.picks', hint: 'print.picksHint', file: 'print.filePicks' },
]

export default function Print() {
  const { matches, players, picks, session, displayName } = useStore()
  const [mode, setMode] = useState<PrintMode>('empty')
  const [format, setFormat] = useState<'a3' | 'a4'>('a3')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const svg = useRef<SVGSVGElement>(null)
  const { t } = useI18n()
  const current = MODES.find((m) => m.id === mode)!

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
      const filename = `${t('print.file')}-${t(current.file)}-${format.toUpperCase()}.pdf`
      const { save, blob } = await svgToPdf(svg.current, format, filename, t('sheetp.pdfTitle'))
      if (isNative) await sharePdf(blob, filename, t('sheetp.pdfTitle'))
      else save()
    } catch {
      setErr(t('print.fail'))
    }
    setBusy(false)
  }

  const chip = (on: boolean) => `rounded-xl px-3.5 py-2 text-sm font-semibold ${on ? 'bg-chalk text-felt' : 'bg-board'}`
  const pickCount = Object.keys(picks).length

  return (
    <div>
      <div className="no-print">
        <h1 className="mb-2 font-display text-5xl leading-none font-black">{t('print.title')}</h1>
        <p className="mb-6 max-w-2xl text-wire">{t('print.intro')}</p>

        <div className="mb-4 flex flex-wrap gap-6">
          <div>
            <div className="mb-2 text-sm text-wire">{t('print.content')}</div>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('print.content')}>
              {MODES.map((m) => (
                <button key={m.id} role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)} className={chip(mode === m.id)}>{t(m.label)}</button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 text-sm text-wire">{t('print.paper')}</div>
            <div className="flex gap-2" role="radiogroup" aria-label={t('print.paper')}>
              {(['a3', 'a4'] as const).map((f) => (
                <button key={f} role="radio" aria-checked={format === f} onClick={() => setFormat(f)} className={chip(format === f)}>{t('print.landscape', { f: f.toUpperCase() })}</button>
              ))}
            </div>
          </div>
        </div>
        <p className="mb-4 text-sm text-wire">{t(current.hint)}</p>
        {mode === 'picks' && !session && (
          <p className="mb-4 text-sm"><Link to="/konto" className="font-semibold text-treble underline">{t('print.loginLink')}</Link>{t('print.loginRest')}</p>
        )}
        {mode === 'picks' && session && pickCount === 0 && (
          <p className="mb-4 text-sm">{t('print.noPicks')} <Link to="/baum" className="font-semibold text-treble underline">{t('print.toBracket')}</Link></p>
        )}

        <div className="mb-6 flex flex-wrap gap-3">
          <button onClick={download} disabled={busy} className="rounded-xl bg-treble px-5 py-3 font-bold text-white disabled:opacity-50">
            {busy ? t('print.generating') : isNative ? t('print.share') : t('print.download')}
          </button>
          {!isNative && <button onClick={() => window.print()} className="rounded-xl px-5 py-3 font-bold ring-1 ring-wire/50">{t('print.print')}</button>}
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
