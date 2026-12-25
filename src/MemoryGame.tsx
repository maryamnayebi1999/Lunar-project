import { useEffect, useState } from 'react'
import { fa } from './jalali'
import { blip } from './sound'

const E = ['🌙', '⭐', '🪐', '☄️', '🌟', '🔮', '🦉', '🌌', '💎', '🦋']

type CardItem = { id: number; e: string }

function makeDeck(pairs: number): CardItem[] {
  const picked = [...E].sort(() => Math.random() - 0.5).slice(0, pairs)
  return [...picked, ...picked].sort(() => Math.random() - 0.5).map((e, i) => ({ id: i, e }))
}

export default function MemoryGame({ onDone }: { onDone: (moves: number) => void }) {
  const [diff, setDiff] = useState<'easy' | 'pro'>('easy')
  const pairCount = diff === 'easy' ? 6 : 8
  const [cards, setCards] = useState<CardItem[]>(() => makeDeck(6))
  const [open, setOpen] = useState<number[]>([])
  const [ok, setOk] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [streak, setStreak] = useState(0)
  const [secs, setSecs] = useState(0)
  const [lock, setLock] = useState(false)
  const [justMatched, setJustMatched] = useState<number[]>([])

  const restart = (d: 'easy' | 'pro') => {
    setDiff(d)
    setCards(makeDeck(d === 'easy' ? 6 : 8))
    setOpen([])
    setOk([])
    setMoves(0)
    setStreak(0)
    setSecs(0)
    setLock(false)
    setJustMatched([])
    blip(540)
  }

  useEffect(() => {
    if (ok.length === cards.length && cards.length > 0) return
    const iv = window.setInterval(() => setSecs((s) => s + 1), 1000)
    return () => window.clearInterval(iv)
  }, [ok.length, cards.length])

  const flip = (i: number) => {
    if (lock || open.includes(i) || ok.includes(i)) return
    blip(520 + open.length * 140)
    const o = [...open, i]
    setOpen(o)
    if (o.length === 2) {
      setMoves((m) => m + 1)
      setLock(true)
      const [a, b] = o
      if (cards[a].e === cards[b].e) {
        const nextStreak = streak + 1
        setStreak(nextStreak)
        setJustMatched([a, b])
        blip(740 + Math.min(260, nextStreak * 60))
        window.setTimeout(() => {
          setOk((k) => [...k, a, b])
          setOpen([])
          setJustMatched([])
          setLock(false)
        }, 480)
      } else {
        setStreak(0)
        window.setTimeout(() => {
          setOpen([])
          setLock(false)
        }, 820)
      }
    }
  }

  useEffect(() => {
    if (cards.length > 0 && ok.length === cards.length) {
      blip(920)
      const t = window.setTimeout(() => onDone(moves), 850)
      return () => window.clearTimeout(t)
    }
  }, [ok, cards.length, moves, onDone])

  const stars = moves <= pairCount + 2 ? 3 : moves <= pairCount + 6 ? 2 : 1
  const doneCount = ok.length / 2

  return (
    <div className="memwrap">
      <div className="memhead">
        <div>
          <b>🃏 حافظهٔ ستاره‌ها</b>
          <small className="muted">
            جفت‌ها: {fa(doneCount)}/{fa(pairCount)} · حرکت: {fa(moves)} · زمان: {fa(secs)}ث
          </small>
        </div>
        <div className="memdiffs">
          <button type="button" className={diff === 'easy' ? 'on' : ''} onClick={() => restart('easy')}>
            ۴×۳
          </button>
          <button type="button" className={diff === 'pro' ? 'on' : ''} onClick={() => restart('pro')}>
            ۴×۴
          </button>
          <button type="button" onClick={() => restart(diff)} aria-label="شروع مجدد">
            ↻
          </button>
        </div>
      </div>

      <div className="memstatus">
        <span>{'★'.repeat(stars)}{'☆'.repeat(3 - stars)}</span>
        {streak >= 2 && <span className="mgcombo">🔥 کمبو ×{fa(streak)}</span>}
        <div className="mempbar">
          <i style={{ width: (doneCount / pairCount) * 100 + '%' }} />
        </div>
      </div>

      <div className={'memgrid pro' + (diff === 'pro' ? ' c4' : '')}>
        {cards.map((c, i) => {
          const isOpen = open.includes(i) || ok.includes(i)
          const isMatch = ok.includes(i)
          const isPop = justMatched.includes(i)
          return (
            <button
              key={c.id}
              type="button"
              className={'mcard pro' + (isOpen ? ' f' : '') + (isMatch ? ' ok' : '') + (isPop ? ' burst' : '')}
              onClick={() => flip(i)}
            >
              <div className="mi">
                <span className="mb">✦</span>
                <span className="mf">{c.e}</span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
