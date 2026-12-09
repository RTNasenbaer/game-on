import 'flag-icons/css/flag-icons.min.css'
import { useState } from 'react'
import type { Player } from '../lib/types'
import { countryName, flagCode } from '../lib/flags'
import { useI18n } from '../lib/i18n'

const initials = (name: string) => {
  const parts = name.split(' ').filter((p) => !/^(van|de|der|den|von)$/.test(p))
  return ((parts[0]?.[0] ?? '') + (parts.at(-1)?.[0] ?? '')).toUpperCase()
}

const SIZES = { xs: 'size-6 text-[10px]', sm: 'size-10 text-sm', md: 'size-12 text-lg', lg: 'size-20 text-3xl' }
const FLAG = { xs: 'hidden', sm: 'w-4 h-3', md: 'w-[18px] h-[13px]', lg: 'w-7 h-5' }

export function Avatar({ player, size = 'md' }: { player: Player | null | undefined; size?: keyof typeof SIZES }) {
  const [broken, setBroken] = useState(false)
  const { lang } = useI18n()
  const flag = flagCode(player?.country ?? null)
  return (
    <span className={`relative inline-grid place-items-center shrink-0 rounded-full font-display font-extrabold ${SIZES[size]}`}
      style={{ background: 'repeating-conic-gradient(from 9deg, var(--color-board-2) 0 18deg, var(--color-board-3) 18deg 36deg)', boxShadow: 'inset 0 0 0 1.5px var(--color-wire)' }}>
      {player?.photo_url && !broken ? (
        <img src={player.photo_url} alt="" loading="lazy" onError={() => setBroken(true)}
          className="absolute inset-0 size-full rounded-full object-cover object-top ring-[1.5px] ring-wire" />
      ) : (
        <span aria-hidden>{player ? initials(player.name) : '?'}</span>
      )}
      {flag && size !== 'xs' && (
        <span className={`absolute -right-1 -bottom-0.5 overflow-hidden rounded-[3px] shadow-[0_0_0_2px_var(--color-felt)] ${FLAG[size]}`}
          role="img" aria-label={countryName(player!.country, lang)}>
          <span className={`fi fi-${flag} block! size-full! bg-cover`} />
        </span>
      )}
    </span>
  )
}
