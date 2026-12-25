import { useEffect, useRef, useState } from 'react'
import { fa } from './jalali'
import { blip } from './sound'

type Kind = 'star' | 'super' | 'diamond' | 'meteor' | 'magnet' | 'shield' | 'slow' | 'nova'
type Ent = { x: number; y: number; vx: number; vy: number; r: number; rot: number; vr: number; k: Kind; pts: number; pulse: number }
type Part = { x: number; y: number; vx: number; vy: number; life: number; max: number; sz: number; col: string; glow?: boolean }
type Pop = { x: number; y: number; vy: number; life: number; txt: string; col: string; big?: boolean }
type BgStar = { x: number; y: number; r: number; sp: number; ph: number; col: string }
type Shoot = { x: number; y: number; vx: number; vy: number; life: number }

export default function MoonGame({ onDone }: { onDone: (score: number) => void }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const done = useRef(onDone)
  done.current = onDone
  const pausedRef = useRef(false)
  const [paused, setPaused] = useState(false)
  const [hud, setHud] = useState({ score: 0, left: 40, combo: 0, mult: 1, lives: 3, fever: false, mag: 0, slow: 0, shield: false })

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    const c = cv.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const g: CanvasRenderingContext2D = ctx

    const bgImg = new Image()
    bgImg.src = 'art/arena.jpg'
    let bgReady = false
    bgImg.onload = () => {
      bgReady = true
    }

    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = Math.max(300, c.clientWidth || 360)
    const H = 430
    c.width = W * dpr
    c.height = H * dpr
    g.setTransform(dpr, 0, 0, dpr, 0, 0)

    const TOTAL_TIME = 40
    let bx = W / 2
    let targetX = W / 2
    let prevBx = W / 2
    let tilt = 0
    let score = 0
    let left = TOTAL_TIME
    let lives = 3
    let last = performance.now()
    let acc = 0
    let raf = 0
    let flash = 0
    let flashCol = '#ff4f7d'
    let shake = 0
    let over = false
    let combo = 0
    let maxCombo = 0
    let mag = 0
    let slow = 0
    let shield = false
    let hudTimer = 0
    let banner = ''
    let bannerT = 0
    let bannerCol = '#ffe9a8'
    let shootTimer = 2.4
    let wave = 1

    const ents: Ent[] = []
    const parts: Part[] = []
    const pops: Pop[] = []
    const shoots: Shoot[] = []
    const trail: Array<{ x: number; y: number; life: number }> = []
    const bgStars: BgStar[] = Array.from({ length: 68 }, (_, i) => ({
      x: (i * 73.7) % W,
      y: (i * 119.3) % H,
      r: (i % 4 === 0 ? 1.8 : i % 2 === 0 ? 1.2 : 0.7),
      sp: 10 + (i % 5) * 9,
      ph: i * 1.13,
      col: i % 5 === 0 ? '#ffe9a8' : i % 7 === 0 ? '#ff9ed2' : i % 6 === 0 ? '#9be8ff' : '#ffffff',
    }))

    const keys = { l: false, r: false }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = true
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = true
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false
    }
    const onPointer = (e: PointerEvent) => {
      const rect = c.getBoundingClientRect()
      const rx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W
      targetX = Math.max(28, Math.min(W - 28, rx))
    }

    c.addEventListener('pointermove', onPointer)
    c.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    const say = (t: string, col = '#ffe9a8') => {
      banner = t
      bannerCol = col
      bannerT = 1.25
    }

    const burst = (x: number, y: number, col: string, count = 14, spd = 190) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4
        const v = spd * (0.45 + Math.random() * 0.7)
        parts.push({
          x,
          y,
          vx: Math.cos(ang) * v,
          vy: Math.sin(ang) * v - 30,
          life: 0.45 + Math.random() * 0.35,
          max: 0.8,
          sz: 2 + Math.random() * 3.5,
          col,
          glow: true,
        })
      }
    }

    const pop = (x: number, y: number, txt: string, col: string, big = false) => {
      pops.push({ x, y, vy: -64, life: 0.95, txt, col, big })
    }

    const spawn = () => {
      const r = Math.random()
      const elapsed = TOTAL_TIME - left
      const meteorChance = Math.min(0.32, 0.16 + elapsed * 0.004)
      let k: Kind = 'star'
      let pts = 1
      let rad = 14
      if (r < 0.06) {
        k = 'diamond'
        pts = 5
        rad = 15
      } else if (r < 0.18) {
        k = 'super'
        pts = 3
        rad = 17
      } else if (r < 0.18 + meteorChance) {
        k = 'meteor'
        pts = -2
        rad = 16
      } else if (r > 0.91) {
        const p: Kind[] = ['magnet', 'shield', 'slow', 'nova']
        k = p[Math.floor(Math.random() * p.length)]
        pts = 0
        rad = 16
      }
      const baseSpeed = 128 + elapsed * 3.4 + (k === 'meteor' ? 42 : k === 'diamond' ? 28 : 0)
      ents.push({
        x: 26 + Math.random() * (W - 52),
        y: -26,
        vx: (Math.random() - 0.5) * (k === 'meteor' ? 48 : 22),
        vy: baseSpeed * (0.9 + Math.random() * 0.28),
        r: rad,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * (k === 'meteor' ? 4.2 : 2.2),
        k,
        pts,
        pulse: Math.random() * 6,
      })
    }

    const drawStarShape = (x: number, y: number, r: number, spikes: number, col1: string, col2: string) => {
      const grad = g.createRadialGradient(x, y, r * 0.1, x, y, r * 1.3)
      grad.addColorStop(0, col1)
      grad.addColorStop(1, col2)
      g.fillStyle = grad
      g.beginPath()
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45
        const a = (i * Math.PI) / spikes - Math.PI / 2
        if (i === 0) g.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad)
        else g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad)
      }
      g.closePath()
      g.fill()
    }

    const drawDiamond = (x: number, y: number, r: number, t: number) => {
      g.save()
      g.translate(x, y)
      g.rotate(Math.sin(t * 2) * 0.18)
      const grad = g.createLinearGradient(-r, -r, r, r)
      grad.addColorStop(0, '#e8fcff')
      grad.addColorStop(0.5, '#7de5ff')
      grad.addColorStop(1, '#c77dff')
      g.fillStyle = grad
      g.shadowColor = '#8ceeff'
      g.shadowBlur = 16
      g.beginPath()
      g.moveTo(0, -r * 1.15)
      g.lineTo(r * 0.88, 0)
      g.lineTo(0, r * 1.15)
      g.lineTo(-r * 0.88, 0)
      g.closePath()
      g.fill()
      g.strokeStyle = '#ffffffaa'
      g.lineWidth = 1.4
      g.stroke()
      g.restore()
    }

    const drawMeteor = (e: Ent) => {
      // Glowing ember tail
      const tail = g.createLinearGradient(e.x, e.y, e.x - e.vx * 0.25, e.y - 46)
      tail.addColorStop(0, 'rgba(255, 118, 60, 0.72)')
      tail.addColorStop(0.5, 'rgba(220, 46, 92, 0.35)')
      tail.addColorStop(1, 'rgba(220, 46, 92, 0)')
      g.fillStyle = tail
      g.beginPath()
      g.moveTo(e.x - e.r * 0.65, e.y)
      g.lineTo(e.x + e.r * 0.65, e.y)
      g.lineTo(e.x - e.vx * 0.25, e.y - 52)
      g.closePath()
      g.fill()

      g.save()
      g.translate(e.x, e.y)
      g.rotate(e.rot)
      const grad = g.createRadialGradient(-4, -4, 2, 0, 0, e.r)
      grad.addColorStop(0, '#ffd4b8')
      grad.addColorStop(0.45, '#ff6d4a')
      grad.addColorStop(1, '#581326')
      g.fillStyle = grad
      g.shadowColor = '#ff5436'
      g.shadowBlur = 14
      g.beginPath()
      for (let i = 0; i < 7; i++) {
        const a = (i * Math.PI * 2) / 7
        const rr = e.r * (0.78 + (i % 2) * 0.28)
        if (i === 0) g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr)
        else g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
      }
      g.closePath()
      g.fill()
      g.restore()
    }

    const drawPowerup = (e: Ent) => {
      const col =
        e.k === 'magnet' ? '#ff8fd0' : e.k === 'shield' ? '#70e2ff' : e.k === 'slow' ? '#a5b4ff' : '#ffe378'
      const ico = e.k === 'magnet' ? '🧲' : e.k === 'shield' ? '🛡️' : e.k === 'slow' ? '⏳' : '💥'
      const r = e.r + Math.sin(e.pulse * 4) * 2
      g.save()
      const grad = g.createRadialGradient(e.x, e.y, 4, e.x, e.y, r * 1.4)
      grad.addColorStop(0, col + 'bb')
      grad.addColorStop(1, col + '00')
      g.fillStyle = grad
      g.beginPath()
      g.arc(e.x, e.y, r * 1.4, 0, Math.PI * 2)
      g.fill()

      g.strokeStyle = col
      g.lineWidth = 2
      g.beginPath()
      g.arc(e.x, e.y, r, 0, Math.PI * 2)
      g.stroke()

      g.font = '18px system-ui'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(ico, e.x, e.y + 1)
      g.restore()
    }

    const drawMoonVessel = (x: number, y: number, fever: boolean, now: number) => {
      // Trail
      for (let i = 0; i < trail.length; i++) {
        const t = trail[i]
        const a = Math.max(0, t.life / 0.35)
        g.fillStyle = fever ? `rgba(255, 224, 120, ${a * 0.35})` : `rgba(199, 155, 255, ${a * 0.28})`
        g.beginPath()
        g.arc(t.x, t.y + 6, 16 * a, 0, Math.PI * 2)
        g.fill()
      }

      // Aura
      const ar = fever ? 58 + Math.sin(now / 90) * 6 : 42
      const aura = g.createRadialGradient(x, y, 6, x, y, ar)
      aura.addColorStop(0, fever ? 'rgba(255, 232, 130, 0.58)' : 'rgba(199, 155, 255, 0.42)')
      aura.addColorStop(1, 'rgba(199, 155, 255, 0)')
      g.fillStyle = aura
      g.beginPath()
      g.arc(x, y, ar, 0, Math.PI * 2)
      g.fill()

      // Painted crescent moon basket
      g.save()
      g.translate(x, y)
      g.rotate(tilt)
      g.shadowColor = fever ? '#ffd85e' : '#e5c6ff'
      g.shadowBlur = fever ? 26 : 16
      const mg = g.createLinearGradient(-26, -12, 26, 18)
      mg.addColorStop(0, '#fff9e6')
      mg.addColorStop(0.55, fever ? '#ffd86b' : '#f3d9a2')
      mg.addColorStop(1, fever ? '#ff99cc' : '#c79bff')
      g.fillStyle = mg
      g.beginPath()
      g.arc(0, 0, 26, Math.PI * 0.08, Math.PI * 0.92, false)
      g.quadraticCurveTo(0, 12, Math.cos(Math.PI * 0.08) * 26, Math.sin(Math.PI * 0.08) * 26)
      g.closePath()
      g.fill()
      g.strokeStyle = '#fff5'
      g.lineWidth = 1.6
      g.stroke()

      // Tiny sparkling core inside the cradle
      drawStarShape(0, -3, fever ? 8 : 6, 4, '#ffffff', fever ? '#ffe378' : '#c79bff')
      g.restore()

      // Shield ring
      if (shield) {
        g.save()
        g.strokeStyle = '#70e2ff'
        g.lineWidth = 2.8
        g.shadowColor = '#70e2ff'
        g.shadowBlur = 12
        g.beginPath()
        g.arc(x, y - 2, 36 + Math.sin(now / 140) * 2, 0, Math.PI * 2)
        g.stroke()
        g.restore()
      }

      // Magnet field
      if (mag > 0) {
        g.save()
        g.strokeStyle = '#ff9ed2cc'
        g.lineWidth = 1.8
        g.setLineDash([5, 7])
        g.lineDashOffset = -now / 28
        g.beginPath()
        g.arc(x, y - 2, 50 + Math.sin(now / 110) * 4, 0, Math.PI * 2)
        g.stroke()
        g.restore()
      }
    }

    const frame = (now: number) => {
      const rawDt = Math.min(0.05, (now - last) / 1000)
      last = now
      const dt = pausedRef.current ? 0 : rawDt

      if (!pausedRef.current) {
        left -= dt
        acc += dt
        mag = Math.max(0, mag - dt)
        slow = Math.max(0, slow - dt)
        flash = Math.max(0, flash - dt)
        shake = Math.max(0, shake - dt * 2.8)
        bannerT = Math.max(0, bannerT - dt)
        shootTimer -= dt

        // Wave progression
        const newWave = 1 + Math.floor((TOTAL_TIME - left) / 12)
        if (newWave > wave && left > 0) {
          wave = newWave
          say('موج ' + fa(wave) + '! سریع‌تر شد ⚡', '#ff9ed2')
          blip(720)
        }

        // Keyboard movement
        if (keys.l) targetX -= dt * 360
        if (keys.r) targetX += dt * 360
        targetX = Math.max(28, Math.min(W - 28, targetX))
        prevBx = bx
        bx += (targetX - bx) * Math.min(1, dt * 15)
        const vel = (bx - prevBx) / Math.max(0.008, dt)
        tilt = Math.max(-0.26, Math.min(0.26, vel * 0.00075))

        if (Math.abs(bx - prevBx) > 0.6) {
          trail.push({ x: bx, y: H - 44, life: 0.35 })
        }
        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life -= dt
          if (trail[i].life <= 0) trail.splice(i, 1)
        }

        // Spawn cadence
        const rate = Math.max(0.24, 0.56 - (TOTAL_TIME - left) * 0.0075)
        if (acc > rate) {
          acc = 0
          spawn()
        }

        // Ambient shooting star
        if (shootTimer <= 0) {
          shootTimer = 2.5 + Math.random() * 4
          shoots.push({ x: Math.random() * W * 0.8 + W * 0.15, y: 12 + Math.random() * 80, vx: -280, vy: 120, life: 0.65 })
        }
      }

      const fever = combo >= 10
      const mult = fever ? 3 : Math.min(3, 1 + Math.floor(combo / 5))

      g.save()
      if (shake > 0) {
        g.translate((Math.random() - 0.5) * shake * 12, (Math.random() - 0.5) * shake * 10)
      }

      // Cosmic backdrop with blended painterly arena art
      const bg = g.createLinearGradient(0, 0, 0, H)
      bg.addColorStop(0, '#07061f')
      bg.addColorStop(0.55, fever ? '#2d184d' : slow > 0 ? '#122c52' : '#1b0f42')
      bg.addColorStop(1, flash > 0 ? flashCol : fever ? '#4c2248' : '#2e1554')
      g.fillStyle = bg
      g.fillRect(-10, -10, W + 20, H + 20)

      if (bgReady) {
        g.save()
        g.globalAlpha = fever ? 0.34 : 0.24
        const sc = Math.max(W / bgImg.width, H / bgImg.height)
        const dw = bgImg.width * sc
        const dh = bgImg.height * sc
        g.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh)
        g.restore()
      }

      // Nebula wash
      const neb = g.createRadialGradient(W * 0.5, H * 0.25, 20, W * 0.5, H * 0.25, W * 0.72)
      neb.addColorStop(0, fever ? 'rgba(255, 210, 120, 0.22)' : 'rgba(180, 125, 255, 0.16)')
      neb.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = neb
      g.fillRect(0, 0, W, H)

      // Parallax stars
      for (const s of bgStars) {
        s.y += dt * s.sp * (slow > 0 ? 0.45 : fever ? 1.8 : 1)
        if (s.y > H + 4) {
          s.y = -4
          s.x = Math.random() * W
        }
        s.ph += dt * 2.4
        g.globalAlpha = 0.28 + 0.62 * Math.abs(Math.sin(s.ph))
        g.fillStyle = s.col
        g.beginPath()
        g.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        g.fill()
      }
      g.globalAlpha = 1

      // Shooting stars
      for (let i = shoots.length - 1; i >= 0; i--) {
        const sh = shoots[i]
        sh.x += sh.vx * dt
        sh.y += sh.vy * dt
        sh.life -= dt
        if (sh.life <= 0) {
          shoots.splice(i, 1)
          continue
        }
        const sg = g.createLinearGradient(sh.x, sh.y, sh.x + 70, sh.y - 30)
        sg.addColorStop(0, '#fff')
        sg.addColorStop(1, 'rgba(255,255,255,0)')
        g.strokeStyle = sg
        g.lineWidth = 2
        g.beginPath()
        g.moveTo(sh.x, sh.y)
        g.lineTo(sh.x + 70, sh.y - 30)
        g.stroke()
      }

      // Entities update & draw
      const catcherY = H - 46
      for (let i = ents.length - 1; i >= 0; i--) {
        const e = ents[i]
        if (!pausedRef.current) {
          const sm = slow > 0 ? 0.45 : 1
          e.x += e.vx * dt * sm
          e.y += e.vy * dt * sm
          e.rot += e.vr * dt
          e.pulse += dt
          if (e.x < 16 || e.x > W - 16) e.vx *= -1

          if (mag > 0 && (e.k === 'star' || e.k === 'super' || e.k === 'diamond')) {
            const dx = bx - e.x
            const dy = catcherY - e.y
            const dist = Math.hypot(dx, dy)
            if (dist < 185) {
              e.x += dx * Math.min(1, dt * 6.5)
              e.y += dy * Math.min(1, dt * 3.5)
            }
          }

          if (Math.random() < (e.k === 'meteor' ? 0.5 : 0.2)) {
            parts.push({
              x: e.x + (Math.random() - 0.5) * 10,
              y: e.y - 6,
              vx: (Math.random() - 0.5) * 18,
              vy: -16 - Math.random() * 14,
              life: 0.35,
              max: 0.35,
              sz: e.k === 'meteor' ? 3 : 2,
              col: e.k === 'meteor' ? '#ff884d' : e.k === 'diamond' ? '#8ceeff' : '#ffe9a8',
            })
          }
        }

        if (e.k === 'star') {
          g.save()
          g.shadowColor = '#ffe9a8'
          g.shadowBlur = 12
          drawStarShape(e.x, e.y, e.r, 5, '#fffdf0', '#ffd05c')
          g.restore()
        } else if (e.k === 'super') {
          g.save()
          g.translate(e.x, e.y)
          g.rotate(e.rot * 0.5)
          g.shadowColor = '#ff9ed2'
          g.shadowBlur = 18
          drawStarShape(0, 0, e.r, 6, '#ffffff', '#ff9ed2')
          g.restore()
        } else if (e.k === 'diamond') {
          drawDiamond(e.x, e.y, e.r, e.pulse)
        } else if (e.k === 'meteor') {
          drawMeteor(e)
        } else {
          drawPowerup(e)
        }

        if (!pausedRef.current) {
          const hit = Math.hypot(e.x - bx, e.y - catcherY) < e.r + 30
          if (hit) {
            if (e.k === 'star' || e.k === 'super' || e.k === 'diamond') {
              combo++
              if (combo > maxCombo) maxCombo = combo
              const gained = e.pts * mult
              score += gained
              burst(e.x, e.y, e.k === 'diamond' ? '#7fe9ff' : e.k === 'super' ? '#ff9ed2' : '#ffe9a8', e.k === 'diamond' ? 20 : 12)
              pop(e.x, e.y - 10, '+' + fa(gained) + (mult > 1 ? ' ×' + fa(mult) : ''), e.k === 'diamond' ? '#8ceeff' : '#ffe9a8', e.k !== 'star')
              blip(e.k === 'diamond' ? 980 : e.k === 'super' ? 820 : 620 + Math.min(260, combo * 14))
              if (combo === 10) say('🔥 تب ستاره‌ای ×۳!', '#ffe378')
              else if (combo > 0 && combo % 5 === 0) say('کمبو ×' + fa(mult) + '! ✦', '#ff9ed2')
            } else if (e.k === 'meteor') {
              if (shield) {
                shield = false
                shake = 0.5
                burst(e.x, e.y, '#70e2ff', 22, 220)
                pop(e.x, e.y - 12, 'سپر محافظت کرد 🛡️', '#70e2ff', true)
                blip(420)
              } else {
                lives--
                combo = 0
                score = Math.max(0, score - 2)
                flash = 0.35
                flashCol = '#7a193f'
                shake = 1.0
                burst(e.x, e.y, '#ff5f4c', 26, 240)
                pop(e.x, e.y - 12, 'برخورد! −۱ ❤️', '#ff8aa6', true)
                blip(190)
                if (lives <= 0) {
                  left = 0
                }
              }
            } else if (e.k === 'magnet') {
              mag = 7
              burst(e.x, e.y, '#ff8fd0', 18)
              say('🧲 آهنربای ستاره‌ها', '#ff9ed2')
              blip(740)
            } else if (e.k === 'shield') {
              shield = true
              burst(e.x, e.y, '#70e2ff', 18)
              say('🛡️ سپر کیهانی فعال شد', '#70e2ff')
              blip(780)
            } else if (e.k === 'slow') {
              slow = 6
              burst(e.x, e.y, '#a5b4ff', 18)
              say('⏳ زمان آهسته', '#b5c2ff')
              blip(520)
            } else if (e.k === 'nova') {
              let cleared = 0
              for (let j = ents.length - 1; j >= 0; j--) {
                if (j !== i && ents[j].k === 'meteor') {
                  burst(ents[j].x, ents[j].y, '#ffe378', 16, 200)
                  ents.splice(j, 1)
                  if (j < i) i--
                  cleared++
                }
              }
              score += 3 + cleared * 2
              flash = 0.25
              flashCol = '#5c41a3'
              shake = 0.6
              burst(W / 2, H / 2, '#ffe378', 28, 300)
              say('💥 نوا! ' + fa(cleared) + ' شهاب‌سنگ پاک شد', '#ffe378')
              blip(920)
            }
            ents.splice(i, 1)
            continue
          }
          if (e.y > H + 34) {
            if (e.k === 'star' || e.k === 'super' || e.k === 'diamond') combo = 0
            ents.splice(i, 1)
          }
        }
      }

      // Particles
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]
        if (!pausedRef.current) {
          p.life -= dt
          p.x += p.vx * dt
          p.y += p.vy * dt
          p.vy += 220 * dt
        }
        if (p.life <= 0) {
          parts.splice(i, 1)
          continue
        }
        const a = Math.max(0, p.life / p.max)
        g.save()
        g.globalAlpha = a
        if (p.glow) {
          g.shadowColor = p.col
          g.shadowBlur = 8
        }
        g.fillStyle = p.col
        g.beginPath()
        g.arc(p.x, p.y, p.sz * a, 0, Math.PI * 2)
        g.fill()
        g.restore()
      }

      // Floating score popups
      for (let i = pops.length - 1; i >= 0; i--) {
        const p = pops[i]
        if (!pausedRef.current) {
          p.life -= dt
          p.y += p.vy * dt
        }
        if (p.life <= 0) {
          pops.splice(i, 1)
          continue
        }
        g.save()
        g.globalAlpha = Math.min(1, p.life * 1.4)
        g.font = (p.big ? '800 18px' : '700 14px') + ' Vazirmatn, system-ui'
        g.textAlign = 'center'
        g.fillStyle = p.col
        g.shadowColor = '#000'
        g.shadowBlur = 6
        g.fillText(p.txt, p.x, p.y)
        g.restore()
      }

      // Vessel
      drawMoonVessel(bx, catcherY, fever, now)

      // Top center announcement banner
      if (bannerT > 0) {
        g.save()
        g.globalAlpha = Math.min(1, bannerT * 2.2)
        g.font = '800 20px Vazirmatn, system-ui'
        g.textAlign = 'center'
        g.fillStyle = bannerCol
        g.shadowColor = '#000c'
        g.shadowBlur = 12
        g.fillText(banner, W / 2, H * 0.42)
        g.restore()
      }

      // Subtle bottom floor glow
      const fl = g.createLinearGradient(0, H - 30, 0, H)
      fl.addColorStop(0, 'rgba(199,155,255,0)')
      fl.addColorStop(1, fever ? 'rgba(255,220,115,0.28)' : 'rgba(199,155,255,0.18)')
      g.fillStyle = fl
      g.fillRect(0, H - 30, W, 30)

      // Fever border aura
      if (fever) {
        g.strokeStyle = 'rgba(255, 224, 120, 0.55)'
        g.lineWidth = 4
        g.strokeRect(2, 2, W - 4, H - 4)
      }

      if (pausedRef.current) {
        g.fillStyle = 'rgba(10, 5, 28, 0.58)'
        g.fillRect(0, 0, W, H)
        g.fillStyle = '#ffe9a8'
        g.font = '800 24px Vazirmatn, system-ui'
        g.textAlign = 'center'
        g.fillText('⏸ متوقف شده', W / 2, H / 2)
      }

      g.restore()

      hudTimer += rawDt
      if (hudTimer > 0.08) {
        hudTimer = 0
        setHud({
          score,
          left: Math.max(0, Math.ceil(left)),
          combo,
          mult,
          lives: Math.max(0, lives),
          fever,
          mag: Math.ceil(mag),
          slow: Math.ceil(slow),
          shield,
        })
      }

      if (left <= 0) {
        if (!over) {
          over = true
          blip(lives > 0 ? 880 : 260)
          done.current(score)
        }
        return
      }
      raf = requestAnimationFrame(frame)
    }

    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      c.removeEventListener('pointermove', onPointer)
      c.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  return (
    <div className="mgwrap">
      <div className={'mghud' + (hud.fever ? ' fever' : '')}>
        <div className="mghud-l">
          <b className="mgscore">⭐ {fa(hud.score)}</b>
          {hud.mult > 1 && <span className="mgmult">×{fa(hud.mult)}</span>}
          {hud.combo >= 3 && <span className="mgcombo">🔥 {fa(hud.combo)}</span>}
        </div>
        <div className="mghud-c" aria-label="جان باقی‌مانده">
          {'❤️'.repeat(hud.lives)}
          {'🖤'.repeat(Math.max(0, 3 - hud.lives))}
        </div>
        <div className="mghud-r">
          <span className="mgtime">⏱ {fa(hud.left)}</span>
          <button type="button" className="mgpause" onClick={() => setPaused((p) => !p)} aria-label="توقف">
            {paused ? '▶' : '⏸'}
          </button>
        </div>
      </div>
      <div className="mgbar">
        <i style={{ width: (hud.left / 40) * 100 + '%' }} />
      </div>
      {(hud.shield || hud.mag > 0 || hud.slow > 0 || hud.fever) && (
        <div className="mgbuffs">
          {hud.fever && <span className="bf fever">🔥 تب ستاره‌ای ×۳</span>}
          {hud.shield && <span className="bf">🛡️ سپر</span>}
          {hud.mag > 0 && <span className="bf">🧲 {fa(hud.mag)}ث</span>}
          {hud.slow > 0 && <span className="bf">⏳ {fa(hud.slow)}ث</span>}
        </div>
      )}
      <canvas ref={cv} className="mgcv pro" style={{ touchAction: 'none' }} />
      <small className="mgctrl">👆 لمس/کشیدن یا کلیدهای ◀ ▶ روی کیبورد · ستاره، الماس و پاورآپ بگیر و شهاب‌سنگ را جاخالی بده</small>
    </div>
  )
}
