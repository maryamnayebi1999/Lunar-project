import { useEffect, useRef } from 'react'
import { fa } from './jalali'
import { blip } from './sound'

type Nd = { id: string; ic: string; l: string; x: number; y: number; r: number; col: string }
// Mapped directly onto the painted floating islands of public/art/world-map.jpg!
const NODES: Nd[] = [
  { id: 's', ic: '🔮', l: 'تالار مهارت', x: 0.13, y: 0.34, r: 38, col: '#84d8ff' },
  { id: 'c', ic: '🗼', l: 'برج چالش', x: 0.30, y: 0.35, r: 32, col: '#c7a4ff' },
  { id: 'q', ic: '🏰', l: 'قلعهٔ ماموریت‌ها', x: 0.50, y: 0.40, r: 46, col: '#ffe294' },
  { id: 'p', ic: '🥚', l: 'لانهٔ همراه', x: 0.77, y: 0.27, r: 34, col: '#9af0b8' },
  { id: 'a', ic: '🏛️', l: 'تالار دستاوردها', x: 0.89, y: 0.37, r: 36, col: '#ffd2e8' },
  { id: 'b', ic: '🐉', l: 'غار باس', x: 0.23, y: 0.71, r: 40, col: '#ff8ea4' },
  { id: 'g', ic: '🎪', l: 'سالن بازی', x: 0.50, y: 0.73, r: 36, col: '#b8a2ff' },
  { id: 'm', ic: '🏪', l: 'بازار شبانه', x: 0.76, y: 0.67, r: 40, col: '#ffd690' },
]

type P = { x: number; y: number; vx: number; vy: number; l: number; m: number; c: string; r: number; g: number }
type Props = {
  hero: string
  aura: string
  level: number
  world: string
  badges: Record<string, number>
  subs: Record<string, string>
  onOpen: (id: string) => void
  onCrystal: () => void
  crystalsLeft: number
}

const TIPS = ['امروز هم می‌درخشی ✨', 'بیا باس را بزنیم!', 'یک جلسهٔ تمرکز؟', 'کریستال‌های نور را جمع کن!', 'گردونهٔ شانس منتظرت است!']
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3))

export default function WorldHub(props: Props) {
  const cv = useRef<HTMLCanvasElement>(null)
  const pr = useRef(props)
  pr.current = props

  useEffect(() => {
    const c = cv.current
    if (!c) return
    const g = c.getContext('2d')
    if (!g) return

    const bgImg = new Image()
    bgImg.src = 'art/world-map.jpg'
    let bgOk = false
    bgImg.onload = () => { bgOk = true }

    const heroImg = new Image()
    heroImg.src = 'art/hero-emblem.jpg'
    let heroOk = false
    heroImg.onload = () => { heroOk = true }

    const dpr = Math.min(2, window.devicePixelRatio || 1)
    let W = c.clientWidth || 640
    let H = c.clientHeight || 420
    const fit = () => {
      W = c.clientWidth || 640
      H = c.clientHeight || 420
      c.width = W * dpr
      c.height = H * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    fit()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null
    ro?.observe(c)

    const rm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    let t = 0, last = performance.now(), raf = 0, pan = 0, panT = 0, hover = '', nextCr = 3, msg = '', msgT = 0
    let walk: { id: string; t0: number; fx: number; fy: number; tx: number; ty: number; done: boolean } | null = null
    let down: { x: number; y: number; moved: boolean } | null = null
    let cr: { x: number; y: number; l: number } | null = null

    const hero = { x: 0, y: 0, jump: 0, init: false }
    const parts: P[] = []
    const petals = Array.from({ length: rm ? 8 : 26 }, (_, i) => ({
      x: Math.random(), y: Math.random(), sp: 0.025 + Math.random() * 0.03, ph: i * 1.3, sz: 2.5 + Math.random() * 3.5,
      col: i % 3 === 0 ? '#ffd8ea' : i % 3 === 1 ? '#ffeaa8' : '#d2bcff',
    }))
    const fireflies = Array.from({ length: rm ? 8 : 24 }, (_, i) => ({
      x: Math.random(), y: Math.random(), ph: i * 0.9, r: 1.5 + Math.random() * 2.4,
    }))

    const pos = (n: Nd) => ({ x: n.x * W + pan, y: n.y * H })
    const home = () => { const q = pos(NODES[2]); return { x: q.x, y: q.y + 44 } }
    const burst = (x: number, y: number, n: number, col: string, sp: number) => {
      for (let i = 0; i < Math.round(n * (rm ? 0.3 : 1)); i++) {
        const a = Math.random() * 6.283, v = sp * (0.28 + Math.random())
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.25, l: 0.55 + Math.random() * 0.65, m: 1.2, c: col, r: 1.6 + Math.random() * 2.8, g: 260 })
      }
    }

    const hit = (px: number, py: number) => {
      if (cr && Math.hypot(px - (cr.x * W + pan), py - cr.y * H) < 36) return 'cr'
      let best = '', bd = 1e9
      for (const n of NODES) {
        const p = pos(n)
        const d = Math.hypot(px - p.x, py - p.y)
        if (d < n.r + 22 && d < bd) { bd = d; best = n.id }
      }
      if (best) return best
      if (Math.hypot(px - hero.x, py - hero.y) < 34) return 'hero'
      return ''
    }

    const pt = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    const onDown = (e: PointerEvent) => { const p = pt(e); down = { x: p.x, y: p.y, moved: false }; c.setPointerCapture(e.pointerId) }
    const onMove = (e: PointerEvent) => {
      const p = pt(e)
      hover = hit(p.x, p.y)
      c.style.cursor = hover ? 'pointer' : 'grab'
      if (!down) return
      if (Math.hypot(p.x - down.x, p.y - down.y) > 8) down.moved = true
      if (down.moved) panT = Math.max(-W * 0.04, Math.min(W * 0.04, (p.x - down.x) * 0.28))
      if (down.moved && Math.random() < 0.7) {
        parts.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 40, vy: -15 - Math.random() * 25, l: 0.55, m: 0.55, c: '#ffeaa8', r: 2.2, g: 0 })
      }
    }
    const onUp = (e: PointerEvent) => {
      const d = down; down = null; panT = 0
      if (!d || d.moved) return
      const p = pt(e); const h = hit(p.x, p.y)
      if (h === 'cr' && cr) {
        burst(p.x, p.y, 28, '#90ecff', 240)
        burst(p.x, p.y, 14, '#fff', 190)
        blip(920); blip(1240)
        cr = null; nextCr = t + 8 + Math.random() * 8
        pr.current.onCrystal()
      } else if (h === 'hero') {
        hero.jump = 1; msg = TIPS[Math.floor(Math.random() * TIPS.length)]; msgT = 2.4
        burst(hero.x, hero.y - 26, 16, '#ffaad4', 200); blip(760)
      } else if (h) {
        const n = NODES.find((q) => q.id === h)!
        const q = pos(n)
        blip(540); burst(q.x, q.y, 20, n.col, 240)
        walk = { id: h, t0: t, fx: hero.x, fy: hero.y, tx: q.x, ty: q.y + 18, done: false }
      } else {
        burst(p.x, p.y, 10, '#fff4cc', 160)
      }
    }

    c.addEventListener('pointerdown', onDown)
    c.addEventListener('pointermove', onMove)
    c.addEventListener('pointerup', onUp)
    c.addEventListener('pointercancel', () => { down = null; panT = 0 })

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now; t += dt
      const p = pr.current
      pan += (panT - pan) * Math.min(1, dt * 6)
      if (!hero.init) { const h = home(); hero.x = h.x; hero.y = h.y; hero.init = true }

      // Background: Lush painted fantasy world map (object-cover math)
      if (bgOk) {
        const ir = bgImg.width / bgImg.height
        const cr2 = W / H
        let dw = W * 1.09, dh = H * 1.09
        if (cr2 > ir) { dh = dw / ir } else { dw = dh * ir }
        const dx = (W - dw) / 2 + pan * 0.65
        const dy = (H - dh) / 2 + Math.sin(t * 0.35) * 3
        g.drawImage(bgImg, dx, dy, dw, dh)
      } else {
        const sk = g.createLinearGradient(0, 0, 0, H)
        sk.addColorStop(0, '#0c082e'); sk.addColorStop(0.5, '#331c68'); sk.addColorStop(1, '#1a0c3a')
        g.fillStyle = sk; g.fillRect(0, 0, W, H)
      }

      // Soft atmospheric stardust shimmer veil
      g.fillStyle = 'rgba(18, 8, 42, 0.14)'
      g.fillRect(0, 0, W, H)

      // Faint glowing ley-lines connecting the floating islands to the Castle
      const castle = pos(NODES[2])
      g.save()
      g.globalCompositeOperation = 'lighter'
      for (const n of NODES) {
        if (n.id === 'q') continue
        const q = pos(n)
        const lg = g.createLinearGradient(castle.x, castle.y, q.x, q.y)
        lg.addColorStop(0, 'rgba(255, 234, 178, 0.18)')
        lg.addColorStop(1, n.col + '33')
        g.strokeStyle = lg
        g.lineWidth = hover === n.id ? 2.4 : 1.1
        g.setLineDash([4, 6])
        g.lineDashOffset = -t * 18
        g.beginPath()
        g.moveTo(castle.x, castle.y)
        g.quadraticCurveTo((castle.x + q.x) / 2, Math.min(castle.y, q.y) - 18, q.x, q.y)
        g.stroke()
      }
      g.restore()

      // Floating glowing fireflies & drifting sakura petals
      for (const f of fireflies) {
        const x = ((f.x + Math.sin(t * 0.4 + f.ph) * 0.03) * W + pan * 0.4 + W) % W
        const y = ((f.y + Math.cos(t * 0.55 + f.ph) * 0.025) * H + H) % H
        const al = 0.25 + 0.65 * Math.abs(Math.sin(t * 1.4 + f.ph))
        const fg = g.createRadialGradient(x, y, 0.4, x, y, f.r * 5)
        fg.addColorStop(0, `rgba(255, 244, 180, ${al})`)
        fg.addColorStop(1, 'rgba(255, 232, 130, 0)')
        g.fillStyle = fg
        g.beginPath(); g.arc(x, y, f.r * 5, 0, 7); g.fill()
      }
      for (const pt2 of petals) {
        pt2.x = (pt2.x + pt2.sp * dt * 0.8) % 1
        pt2.y = (pt2.y + pt2.sp * dt) % 1
        g.save()
        g.translate(pt2.x * W + Math.sin(t + pt2.ph) * 14, pt2.y * H)
        g.rotate(t * 1.2 + pt2.ph)
        g.fillStyle = pt2.col
        g.globalAlpha = 0.72
        g.beginPath(); g.ellipse(0, 0, pt2.sz, pt2.sz * 0.45, 0, 0, 7); g.fill()
        g.restore()
      }

      // Interactive glowing arcane rune pins over each painted floating island
      for (const n of NODES) {
        const i = NODES.indexOf(n)
        const q = pos(n)
        const bob = Math.sin(t * 1.8 + i * 1.2) * 3.5
        const isHov = hover === n.id
        const bd = p.badges[n.id] || 0
        const rad = (isHov ? 1.18 : 1) * (n.id === 'q' ? 24 : 18)

        // Outer magical beacon ring
        const halo = g.createRadialGradient(q.x, q.y + bob, 2, q.x, q.y + bob, rad * 2.2)
        halo.addColorStop(0, n.col + (isHov ? 'aa' : '66'))
        halo.addColorStop(1, 'rgba(0,0,0,0)')
        g.fillStyle = halo
        g.beginPath(); g.arc(q.x, q.y + bob, rad * 2.2, 0, 7); g.fill()

        // Ornate spinning dashed halo when hovered or has pending reward
        if (isHov || bd > 0) {
          g.save()
          g.translate(q.x, q.y + bob)
          g.rotate(t * (isHov ? 1.8 : 0.8))
          g.strokeStyle = isHov ? '#fff6c8' : n.col
          g.lineWidth = isHov ? 2.2 : 1.5
          g.setLineDash([5, 5])
          g.beginPath(); g.arc(0, 0, rad + 7, 0, 7); g.stroke()
          g.restore()
        }

        // Jewel marker badge
        g.fillStyle = 'rgba(22, 10, 48, 0.82)'
        g.beginPath(); g.arc(q.x, q.y + bob, rad, 0, 7); g.fill()
        g.strokeStyle = isHov ? '#fff4b8' : n.col
        g.lineWidth = 2.2
        g.stroke()

        g.textAlign = 'center'; g.textBaseline = 'middle'
        g.font = `${Math.round(rad * 1.05)}px system-ui`
        g.fillText(n.ic, q.x, q.y + bob + 1)

        // Clean framed label directly below the node
        g.direction = 'rtl'
        g.font = '700 12.5px Vazirmatn, system-ui'
        const lw = g.measureText(n.l).width + 18
        const ly = q.y + bob + rad + 15
        g.fillStyle = isHov ? 'rgba(54, 24, 104, 0.96)' : 'rgba(18, 8, 42, 0.84)'
        const rx = q.x - lw / 2
        g.beginPath()
        g.roundRect(rx, ly - 11, lw, 22, 11)
        g.fill()
        g.strokeStyle = isHov ? '#ffe89e' : n.col + 'aa'
        g.lineWidth = 1.2
        g.stroke()
        g.fillStyle = '#fff9ee'
        g.fillText(n.l, q.x, ly + 0.5)

        const sb = p.subs[n.id]
        if (sb) {
          g.font = '600 10.5px Vazirmatn, system-ui'
          g.fillStyle = '#ffe9a8'
          g.shadowColor = '#0a041a'; g.shadowBlur = 5
          g.fillText(sb, q.x, ly + 18)
          g.shadowBlur = 0
        }

        if (bd > 0) {
          const br = 10.5 + Math.sin(t * 5) * 1.1
          g.fillStyle = '#ff4f7a'
          g.beginPath(); g.arc(q.x + rad * 0.78, q.y + bob - rad * 0.72, br, 0, 7); g.fill()
          g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.stroke()
          g.fillStyle = '#fff'; g.font = '800 10.5px Vazirmatn, system-ui'
          g.fillText(fa(Math.min(99, bd)), q.x + rad * 0.78, q.y + bob - rad * 0.72 + 0.5)
        }
      }

      // Collectible floating mana crystal
      if (cr) {
        cr.l -= dt
        if (cr.l <= 0) { cr = null; nextCr = t + 7 }
        else {
          const cx = cr.x * W + pan, cy = cr.y * H + Math.sin(t * 3.4) * 7
          const cg = g.createRadialGradient(cx, cy, 2, cx, cy, 34)
          cg.addColorStop(0, 'rgba(155, 240, 255, 0.95)')
          cg.addColorStop(1, 'rgba(155, 240, 255, 0)')
          g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, 34, 0, 7); g.fill()
          g.font = '26px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'
          g.fillText('💎', cx, cy)
          g.font = '700 11px Vazirmatn, system-ui'; g.fillStyle = '#fff'
          g.fillText('بگیر!', cx, cy + 25)
        }
      } else if (t >= nextCr && p.crystalsLeft > 0) {
        cr = { x: 0.18 + Math.random() * 0.64, y: 0.22 + Math.random() * 0.52, l: 12 }
        nextCr = 1e9
      }

      // Painted moon mage hero medallion walking across the floating islands
      if (walk) {
        const w = walk; const f = (t - w.t0) / 0.65
        hero.x = w.fx + (w.tx - w.fx) * ease(f)
        hero.y = w.fy + (w.ty - w.fy) * ease(f) - Math.abs(Math.sin(Math.min(1, f) * Math.PI * 2.5)) * 16
        if (Math.random() < 0.7) parts.push({ x: hero.x, y: hero.y + 18, vx: (Math.random() - 0.5) * 32, vy: -18, l: 0.55, m: 0.55, c: '#ffe9a8', r: 2.2, g: 0 })
        if (f >= 1 && !w.done) { w.done = true; walk = null; p.onOpen(w.id) }
      }
      hero.jump = Math.max(0, hero.jump - dt * 2.2)
      const hy = hero.y + Math.sin(t * 2.8) * 3.5 - Math.sin(hero.jump * Math.PI) * 32
      const ag = g.createRadialGradient(hero.x, hy, 4, hero.x, hy, 42)
      ag.addColorStop(0, p.aura + 'cc'); ag.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = ag; g.beginPath(); g.arc(hero.x, hy, 42, 0, 7); g.fill()

      g.save()
      g.beginPath(); g.arc(hero.x, hy, 22, 0, 7); g.clip()
      if (heroOk) g.drawImage(heroImg, hero.x - 22, hy - 22, 44, 44)
      else { g.fillStyle = '#3b1e70'; g.fill(); g.font = '26px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.hero, hero.x, hy) }
      g.restore()
      g.strokeStyle = '#ffe9a8'; g.lineWidth = 2.4
      g.beginPath(); g.arc(hero.x, hy, 22, 0, 7); g.stroke()

      // Level seal on hero badge
      g.fillStyle = '#ffe088'; g.beginPath(); g.arc(hero.x + 17, hy - 17, 10, 0, 7); g.fill()
      g.strokeStyle = '#2e1454'; g.lineWidth = 1.5; g.stroke()
      g.fillStyle = '#2e1454'; g.font = '800 10px Vazirmatn, system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'
      g.fillText(fa(p.level), hero.x + 17, hy - 16.5)

      if (msgT > 0) {
        msgT -= dt
        g.font = '700 12px Vazirmatn, system-ui'
        const mw = g.measureText(msg).width + 20
        g.fillStyle = 'rgba(255, 250, 240, 0.94)'
        g.beginPath(); g.roundRect(hero.x - mw / 2, hy - 62, mw, 26, 13); g.fill()
        g.fillStyle = '#2a1450'; g.fillText(msg, hero.x, hy - 48.5)
      }

      for (let i = parts.length - 1; i >= 0; i--) {
        const q = parts[i]; q.l -= dt
        if (q.l <= 0) { parts.splice(i, 1); continue }
        q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt
        g.globalAlpha = Math.max(0, q.l / q.m)
        g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill()
        g.globalAlpha = 1
      }

      const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36, W / 2, H / 2, Math.max(W, H) * 0.78)
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8, 2, 24, 0.45)')
      g.fillStyle = vg; g.fillRect(0, 0, W, H)

      g.direction = 'rtl'; g.textAlign = 'right'
      g.font = '800 15px Vazirmatn, system-ui'
      g.fillStyle = '#fff9eb'; g.shadowColor = '#0a041a'; g.shadowBlur = 8
      g.fillText(p.world, W - 16, 26)
      g.shadowBlur = 0

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      ro?.disconnect()
      c.removeEventListener('pointerdown', onDown)
      c.removeEventListener('pointermove', onMove)
      c.removeEventListener('pointerup', onUp)
    }
  }, [])

  return <canvas ref={cv} className="hubcv fantasy-hubcv" />
}
