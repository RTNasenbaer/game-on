import { useI18n } from '../lib/i18n'

export function LogoMark({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="32" r="30" fill="#12402F" stroke="#9FB0A7" strokeWidth="2" />
      <circle cx="32" cy="32" r="21" fill="none" stroke="#D7263D" strokeWidth="5" />
      <circle cx="32" cy="32" r="6" fill="#E7B94C" />
      <path d="M32 32 L56 8" stroke="#F3F0E4" strokeWidth="3" strokeLinecap="round" />
      <path d="M52 6 l6 0 l0 6" fill="none" stroke="#F3F0E4" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function Logo() {
  const { t } = useI18n()
  return (
    <span className="flex items-center gap-2 min-[420px]:gap-2.5">
      <LogoMark className="size-8 shrink-0 min-[420px]:size-9" />
      <span className="leading-none">
        <span className="block whitespace-nowrap font-display text-[22px] font-black min-[420px]:text-[28px]">Game On!</span>
        <span className="hidden whitespace-nowrap text-[11px] text-wire min-[420px]:block">{t('app.subtitle')}</span>
      </span>
    </span>
  )
}
