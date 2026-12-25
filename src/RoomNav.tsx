import { useState } from 'react'
import { Ico, iconOf, menuIconKey } from './Icons'
import { fa, todayIso } from './jalali'
import type { State } from './store'
import { blip } from './sound'

export type RoomItem = [string, string, string] // [sub, fallbackEmoji, label]

const ROOM_SWITCH: { id: string; label: string; color: string; kind: 'zone' | 'sec' }[] = [
  { id: 'home', label: 'خانه', color: '#ffe3a8', kind: 'sec' },
  { id: 'study', label: 'مطالعه', color: '#9fd0ff', kind: 'zone' },
  { id: 'workspace', label: 'کار', color: '#ffd27a', kind: 'zone' },
  { id: 'focusroom', label: 'اتاق تمرکز', color: '#ff9ed2', kind: 'sec' },
  { id: 'library', label: 'کتابخانه', color: '#ffb870', kind: 'zone' },
  { id: 'beauty', label: 'زیبایی', color: '#ff9ed2', kind: 'zone' },
  { id: 'rest', label: 'استراحت', color: '#8fb4ff', kind: 'zone' },
]

function badgeFor(s: State, zoneId: string, sub: string): string {
  const today = todayIso()
  if (zoneId === 'workspace' && sub === 'tasks') {
    const n = s.tasks.filter((t) => !t.done && t.date <= today).length
    return n > 0 ? fa(n) : ''
  }
  if (zoneId === 'study' && sub === 'tasks') {
    const n = s.tasks.filter((t) => !t.done && t.date === today).length
    return n > 0 ? fa(n) : ''
  }
  if (zoneId === 'study' && sub === 'journal') {
    return s.journal.some((j) => j.date === today) ? '✓' : ''
  }
  if (zoneId === 'library' && sub === 'reading') {
    const n = s.books.filter((b) => b.status === 'reading').length
    return n > 0 ? fa(n) : ''
  }
  if (zoneId === 'library' && sub === 'toread') {
    const n = s.books.filter((b) => b.status === 'toread').length
    return n > 0 ? fa(n) : ''
  }
  if (zoneId === 'beauty' && sub === 'products') {
    return s.products.length > 0 ? fa(s.products.length) : ''
  }
  if (zoneId === 'beauty' && sub === 'am') {
    const n = s.routines.find((r) => r.id === 'am')?.items.length || 0
    return n > 0 ? fa(n) : ''
  }
  if (zoneId === 'beauty' && sub === 'pm') {
    const n = s.routines.find((r) => r.id === 'pm')?.items.length || 0
    return n > 0 ? fa(n) : ''
  }
  if (zoneId === 'rest' && sub === 'sleep') {
    return s.rest.length > 0 ? fa(s.rest.length) : ''
  }
  return ''
}

export default function RoomNav({
  zoneId,
  zoneLabel,
  zoneColor,
  items,
  activeSub,
  state,
  reserveBottom,
  onSelectSub,
  onSwitchZone,
  onOpenSec,
  onBack,
}: {
  zoneId: string
  zoneLabel: string
  zoneColor: string
  items: RoomItem[]
  activeSub: string
  state: State
  reserveBottom: number
  onSelectSub: (sub: string) => void
  onSwitchZone: (z: string) => void
  onOpenSec: (sec: string) => void
  onBack: () => void
}) {
  const [trayOpen, setTrayOpen] = useState(true)

  return (
    <>
      {/* Sleek Top Room Switcher Bar */}
      <nav className="rnav-top" aria-label="جابه‌جایی بین اتاق‌ها">
        <div className="rnav-strip">
          {ROOM_SWITCH.map((r) => {
            const active = r.id === zoneId
            return (
              <button
                key={r.id}
                type="button"
                className={'rnav-pill' + (active ? ' on' : '')}
                style={{ '--rc': r.color } as React.CSSProperties}
                onClick={() => {
                  blip(active ? 540 : 620)
                  if (r.id === 'home') onBack()
                  else if (r.kind === 'zone') onSwitchZone(r.id)
                  else onOpenSec(r.id)
                }}
              >
                <span className="rnav-pico">
                  <Ico k={menuIconKey(r.id)} size={20} />
                </span>
                <b>{r.label}</b>
              </button>
            )
          })}
        </div>
      </nav>

      {/* Organized Bottom Room Command Tray */}
      <div
        className={'rtray' + (trayOpen ? ' open' : ' min')}
        style={{
          '--zc': zoneColor,
          bottom: `calc(${Math.max(12, reserveBottom + 10)}px)`,
        } as React.CSSProperties}
      >
        <div className="rtray-head">
          <div className="rtray-title">
            <span className="rtray-gem" />
            <b>{zoneLabel}</b>
            <small>{fa(items.length)} ابزار</small>
          </div>
          <button
            type="button"
            className="rtray-toggle"
            onClick={() => {
              setTrayOpen((o) => !o)
              blip(520)
            }}
          >
            {trayOpen ? '▾ پنهان کردن' : '▴ نمایش ابزارهای اتاق'}
          </button>
        </div>

        {trayOpen && (
          <div className="rtray-grid" role="group" aria-label={'ابزارهای ' + zoneLabel}>
            {items.map(([sub, fb, label]) => {
              const on = activeSub === sub
              const badge = badgeFor(state, zoneId, sub)
              return (
                <button
                  key={sub}
                  type="button"
                  className={'rtray-btn' + (on ? ' on' : '')}
                  onClick={() => {
                    blip(520)
                    onSelectSub(sub)
                  }}
                >
                  <span className="rtray-med">
                    <Ico k={iconOf(zoneId, sub)} size={32} fb={fb} />
                    {badge && <em className="rtray-bdg">{badge}</em>}
                  </span>
                  <small>{label}</small>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}
