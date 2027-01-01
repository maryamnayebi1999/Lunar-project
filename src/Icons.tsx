import { useS } from './store'
import { fileToDataURL } from './ui'

const O = { stroke: '#3a1a66', strokeWidth: 1.75, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
const G = { stroke: 'url(#icRim)', strokeWidth: 1.4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

const Sp = ({ x, y, r = 4, c = '#fff9de' }: { x: number; y: number; r?: number; c?: string }) => (
  <path
    d={`M${x} ${y - r}Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y}Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r}Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y}Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}Z`}
    fill={c}
    stroke="#e2b5ff"
    strokeWidth=".45"
  />
)

const Glint = ({ d, op = 0.78, w = 2.1 }: { d: string; op?: number; w?: number }) => (
  <path d={d} fill="none" stroke="#fffdf5" strokeWidth={w} strokeLinecap="round" opacity={op} />
)

const Dot = ({ x, y, r = 1.6, c = '#fff9dc', op = 0.9 }: { x: number; y: number; r?: number; c?: string; op?: number }) => (
  <circle cx={x} cy={y} r={r} fill={c} opacity={op} stroke="none" />
)

const MiniHeart = ({ x, y, s = 1, f = '#fff' }: { x: number; y: number; s?: number; f?: string }) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M0 4.5 C-5 1 -6 -3 -3 -4.5 C-1 -5.2 0 -3.5 0 -2.4 C0 -3.5 1 -5.2 3 -4.5 C6 -3 5 1 0 4.5Z"
    fill={f}
    stroke="none"
  />
)

export function IconDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <linearGradient id="icRim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff7d6" />
          <stop offset=".45" stopColor="#f3c56e" />
          <stop offset="1" stopColor="#b97b24" />
        </linearGradient>
        <linearGradient id="icGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff9d9" />
          <stop offset=".38" stopColor="#ffd782" />
          <stop offset=".75" stopColor="#e8a43e" />
          <stop offset="1" stopColor="#b8731f" />
        </linearGradient>
        <linearGradient id="icL" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7ecff" />
          <stop offset=".42" stopColor="#c49bff" />
          <stop offset=".85" stopColor="#864ad8" />
          <stop offset="1" stopColor="#5828a8" />
        </linearGradient>
        <linearGradient id="icP" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0fa" />
          <stop offset=".42" stopColor="#ffa2d6" />
          <stop offset=".82" stopColor="#e262b0" />
          <stop offset="1" stopColor="#9c2f7a" />
        </linearGradient>
        <linearGradient id="icSap" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e6f7ff" />
          <stop offset=".4" stopColor="#80cbff" />
          <stop offset=".8" stopColor="#4282e8" />
          <stop offset="1" stopColor="#26409e" />
        </linearGradient>
        <linearGradient id="icEm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e8fff5" />
          <stop offset=".42" stopColor="#7ff0c2" />
          <stop offset=".82" stopColor="#2fb589" />
          <stop offset="1" stopColor="#1b6e5c" />
        </linearGradient>
        <linearGradient id="icCor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0ea" />
          <stop offset=".45" stopColor="#ff9e8e" />
          <stop offset=".85" stopColor="#e8586f" />
          <stop offset="1" stopColor="#a02850" />
        </linearGradient>
        <linearGradient id="icNight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#462688" />
          <stop offset=".55" stopColor="#26134f" />
          <stop offset="1" stopColor="#14092d" />
        </linearGradient>
        <linearGradient id="icW" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".55" stopColor="#f5ecff" />
          <stop offset="1" stopColor="#d8c4f4" />
        </linearGradient>
        <linearGradient id="icLiq" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd0f4" />
          <stop offset=".5" stopColor="#b87aff" />
          <stop offset="1" stopColor="#6a38d4" />
        </linearGradient>
        <linearGradient id="icAurora" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#94f6e4" />
          <stop offset=".5" stopColor="#a69eff" />
          <stop offset="1" stopColor="#ff96d2" />
        </linearGradient>
        <radialGradient id="icBall" cx=".34" cy=".28" r=".78">
          <stop offset="0" stopColor="#fff9ff" />
          <stop offset=".28" stopColor="#d4b4ff" />
          <stop offset=".68" stopColor="#7c42d8" />
          <stop offset="1" stopColor="#35186c" />
        </radialGradient>
        <radialGradient id="icOrbG" cx=".35" cy=".3" r=".75">
          <stop offset="0" stopColor="#fffbe0" />
          <stop offset=".45" stopColor="#ffd886" />
          <stop offset="1" stopColor="#c4781c" />
        </radialGradient>
      </defs>
    </svg>
  )
}

const Wing = () => (
  <g>
    <path d="M31 29 C17 5 1 18 5 35 C8 44 23 42 31 35 Z" fill="url(#icL)" />
    <path d="M29 30 C19 14 9 22 11 32 C13 37 22 36 29 33 Z" fill="url(#icAurora)" opacity=".7" stroke="none" />
    <path d="M31 36 C19 40 8 50 16 58 C25 63 30 51 31 41 Z" fill="url(#icP)" />
    <path d="M12 24 L25 31 M9 33 L24 34 M19 47 L28 40" stroke="#fff9de" strokeWidth="1.2" opacity=".75" />
    <Dot x={13} y={22} r={1.8} />
    <Dot x={19} y={51} r={1.5} />
  </g>
)

const potion = (plus: boolean) => (
  <g {...O}>
    <path d="M24 9 H40 L38 16 H26 Z" fill="url(#icGold)" />
    <path d="M26 7 H38" {...G} strokeWidth="2.4" />
    <path d="M26 16 H38 V24 C49 28 54 36 54 45 C54 55 44 59 32 59 C20 59 10 55 10 45 C10 36 15 28 26 24 Z" fill="url(#icW)" opacity=".92" />
    <path d="M12.5 39 Q22 35 32 39 T51.5 39 C53 41 53.5 43 53.5 45 C53.5 54 43.5 58 32 58 C20.5 58 10.5 54 10.5 45 C10.5 43 11 41 12.5 39 Z" fill="url(#icLiq)" stroke="none" />
    <ellipse cx="32" cy="39" rx="18" ry="2.6" fill="#ffe6fa" opacity=".75" stroke="none" />
    <path d="M26 16 H38 V24 C49 28 54 36 54 45 C54 55 44 59 32 59 C20 59 10 55 10 45 C10 36 15 28 26 24 Z" fill="none" />
    <path d="M24 23 H40" {...G} strokeWidth="2.6" />
    <Glint d="M16 42 Q17 33 24 29" />
    {plus ? (
      <path d="M32 42 V53 M26.5 47.5 H37.5" stroke="#fff9de" strokeWidth="3.4" />
    ) : (
      <MiniHeart x={32} y={48} s={1.45} f="#fff8f0" />
    )}
    <Dot x={44} y={43} r={2} />
    <Dot x={21} y={51} r={1.4} />
    <Sp x={49} y={17} r={4.2} />
  </g>
)

const heart = (face: boolean) => (
  <g {...O}>
    <path d="M32 56 C6 39 3 15 19 11 C26 9.5 31 14 32 19.5 C33 14 38 9.5 45 11 C61 15 58 39 32 56 Z" fill="url(#icP)" />
    <path d="M32 52 C12 37 10 19 21 15 C27 13 31 18 32 22 C33 18 37 13 43 15 C54 19 52 37 32 52 Z" fill="url(#icL)" opacity=".38" stroke="none" />
    <path d="M32 56 C6 39 3 15 19 11 C26 9.5 31 14 32 19.5 C33 14 38 9.5 45 11 C61 15 58 39 32 56 Z" fill="none" {...G} strokeWidth="1.8" />
    <Glint d="M14 23 Q16 16 23 16" />
    {face ? (
      <g stroke="none">
        <circle cx="24" cy="30" r="2.7" fill="#3a1a66" />
        <circle cx="40" cy="30" r="2.7" fill="#3a1a66" />
        <circle cx="23.2" cy="29" r="0.9" fill="#fff" />
        <circle cx="39.2" cy="29" r="0.9" fill="#fff" />
        <ellipse cx="19" cy="35" rx="3.4" ry="2" fill="#ff96cc" opacity=".7" />
        <ellipse cx="45" cy="35" rx="3.4" ry="2" fill="#ff96cc" opacity=".7" />
        <path d="M27 36 Q32 41 37 36" stroke="#3a1a66" strokeWidth="2.1" fill="none" strokeLinecap="round" />
      </g>
    ) : (
      <>
        <Sp x={49} y={12} r={5} />
        <Sp x={14} y={44} r={3.2} />
      </>
    )}
  </g>
)

export const ICONS: Record<string, () => JSX.Element> = {
  butterfly: () => (
    <g {...O}>
      <Wing />
      <g transform="matrix(-1 0 0 1 64 0)"><Wing /></g>
      <path d="M31 24 C28 15 24 11 20 9 M33 24 C36 15 40 11 44 9" fill="none" stroke="url(#icRim)" strokeWidth="2" />
      <Dot x={20} y={9} r={1.8} />
      <Dot x={44} y={9} r={1.8} />
      <ellipse cx="32" cy="37" rx="3" ry="13" fill="url(#icNight)" />
      <ellipse cx="32" cy="25" rx="2.8" ry="2.8" fill="url(#icGold)" />
      <Sp x={32} y={37} r={3.5} />
    </g>
  ),
  potion: () => potion(false),
  potionplus: () => potion(true),
  heart: () => heart(false),
  mood: () => heart(true),
  crystal: () => (
    <g {...O}>
      <path d="M13 58 L20 45 H44 L51 58 Z" fill="url(#icGold)" />
      <path d="M17 54 H47" {...G} strokeWidth="1.8" />
      <circle cx="32" cy="28" r="20.5" fill="url(#icBall)" />
      <circle cx="32" cy="28" r="20.5" fill="none" {...G} strokeWidth="1.8" />
      <ellipse cx="32" cy="28" rx="14" ry="14" fill="none" stroke="#ffeef8" strokeWidth=".9" strokeDasharray="3 4" opacity=".5" />
      <path d="M32 16 L35 25 L44 28 L35 31 L32 40 L29 31 L20 28 L29 25 Z" fill="url(#icGold)" stroke="#6a3a08" strokeWidth="1" />
      <Glint d="M18 22 Q21 13 30 11" />
      <Sp x={49} y={13} r={4.6} />
      <Dot x={16} y={34} r={1.6} />
    </g>
  ),
  cauldron: () => (
    <g {...O}>
      <path d="M18 53 L14 60 M46 53 L50 60" stroke="url(#icGold)" strokeWidth="3.4" />
      <path d="M10 29 H54 V35 C54 48 44 55 32 55 C20 55 10 48 10 35 Z" fill="url(#icNight)" />
      <path d="M10 29 H54 V35 C54 48 44 55 32 55 C20 55 10 48 10 35 Z" fill="url(#icL)" opacity=".5" />
      <path d="M10 33 H54" {...G} strokeWidth="2.2" />
      <ellipse cx="32" cy="29" rx="22" ry="6" fill="url(#icAurora)" />
      <ellipse cx="32" cy="29" rx="18" ry="4" fill="url(#icP)" opacity=".75" stroke="none" />
      <circle cx="22" cy="17" r="4.6" fill="url(#icP)" />
      <circle cx="34" cy="11" r="5.8" fill="url(#icAurora)" />
      <circle cx="44" cy="18" r="3.6" fill="url(#icGold)" />
      <MiniHeart x={32} y={44} s={1.35} f="#ffe9b8" />
      <Glint d="M16 38 Q18 45 23 48" op={0.55} />
    </g>
  ),
  moon: () => (
    <g {...O}>
      <circle cx="32" cy="32" r="24" fill="url(#icNight)" opacity=".32" stroke="none" />
      <circle cx="32" cy="32" r="22" fill="none" stroke="url(#icRim)" strokeWidth=".9" strokeDasharray="2.5 3.5" opacity=".7" />
      <path d="M40 7 C21 8.5 9 23 11 39.5 C13.5 53 28 60.5 43.5 55.5 C31 51.5 24 41.5 26.5 29 C28.5 18.5 34 11.5 40 7 Z" fill="url(#icGold)" />
      <path d="M35 12 C23 16 17 28 19.5 40 C21.5 48 27 52 33 53.5 C26 49 22 40 23.5 30 C25 21 29.5 15 35 12 Z" fill="#fff9e2" opacity=".7" stroke="none" />
      <Sp x={46} y={18} r={6} />
      <Sp x={52} y={37} r={3.6} c="#ffe3f8" />
      <Sp x={41} y={34} r={3.2} />
      <Dot x={49} y={28} r={1.5} />
    </g>
  ),
  sun: () => (
    <g {...O}>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6
        const r1 = i % 2 === 0 ? 18.5 : 19.5
        const r2 = i % 2 === 0 ? 28 : 24.5
        return (
          <line
            key={i}
            x1={32 + Math.cos(a) * r1}
            y1={32 + Math.sin(a) * r1}
            x2={32 + Math.cos(a) * r2}
            y2={32 + Math.sin(a) * r2}
            stroke="url(#icGold)"
            strokeWidth={i % 2 === 0 ? 3.2 : 2.1}
          />
        )
      })}
      <circle cx="32" cy="32" r="15" fill="url(#icOrbG)" />
      <circle cx="32" cy="32" r="15" fill="none" {...G} strokeWidth="1.8" />
      <circle cx="32" cy="32" r="10.5" fill="none" stroke="#fff7d2" strokeWidth="1" opacity=".55" />
      <Glint d="M23 27 Q26 21 32 20.5" />
    </g>
  ),
  openbook: () => (
    <g {...O}>
      <path d="M5 19 L32 24 L59 19 V53 L32 58 L5 53 Z" fill="url(#icNight)" />
      <path d="M32 19 C23 12.5 13 12.5 7 16.5 V49.5 C13 45.5 23 45.5 32 52 Z" fill="url(#icW)" />
      <path d="M32 19 C41 12.5 51 12.5 57 16.5 V49.5 C51 45.5 41 45.5 32 52 Z" fill="url(#icL)" />
      <path d="M12 24 H26 M12 31 H26 M12 38 H22" stroke="#9d74db" strokeWidth="1.6" fill="none" />
      <path d="M32 19 V52" {...G} strokeWidth="2.2" />
      <Sp x={45} y={29} r={6.5} />
      <Sp x={38} y={40} r={3.2} />
      <Sp x={32} y={11} r={4.2} />
    </g>
  ),
  books: () => (
    <g {...O}>
      <rect x="7" y="42" width="49" height="13" rx="3.5" fill="url(#icL)" />
      <rect x="13" y="28" width="43" height="14" rx="3.5" fill="url(#icP)" />
      <rect x="8" y="14" width="44" height="14" rx="3.5" fill="url(#icSap)" />
      <path d="M16 42 V55 M21 28 V42 M15 14 V28" {...G} strokeWidth="2.4" />
      <path d="M24 48.5 H46 M28 35 H47 M23 21 H42" stroke="#fff7dc" strokeWidth="1.6" opacity=".8" />
      <path d="M46 42 V57 L49 54 L52 57 V42 Z" fill="url(#icGold)" stroke="#6e3e08" strokeWidth="1" />
      <Sp x={54} y={12} r={5} />
    </g>
  ),
  bookdeco: () => (
    <g {...O}>
      <rect x="12" y="7" width="41" height="50" rx="5" fill="url(#icL)" />
      <rect x="12" y="7" width="9" height="50" rx="3" fill="url(#icNight)" />
      <rect x="17" y="12" width="32" height="40" rx="3" fill="none" {...G} strokeWidth="1.4" />
      <path d="M40 57 V45 L44.5 48.5 L49 45 V57 Z" fill="url(#icP)" />
      <circle cx="33.5" cy="29" r="10.5" fill="url(#icNight)" />
      <circle cx="33.5" cy="29" r="10.5" fill="none" {...G} strokeWidth="1.5" />
      <path d="M36 22 C30 23 27 28 29 33 C30.5 36.5 35 38 39 36 C34.5 34.5 33 30.5 34 26.5 Z" fill="url(#icGold)" stroke="none" />
      <Sp x={54} y={12} r={4.5} />
    </g>
  ),
  envelope: () => (
    <g {...O}>
      <rect x="6" y="15" width="52" height="36" rx="6" fill="url(#icW)" />
      <rect x="6" y="15" width="52" height="36" rx="6" fill="none" {...G} strokeWidth="1.7" />
      <path d="M7 18 L32 37 L57 18" fill="url(#icL)" opacity=".35" />
      <path d="M7 18 L32 37 L57 18" fill="none" />
      <path d="M7 49 L25 32 M57 49 L39 32" stroke="#c2a2e8" strokeWidth="1.2" opacity=".7" />
      <circle cx="32" cy="36" r="8" fill="url(#icCor)" />
      <MiniHeart x={32} y={36.3} s={0.95} f="#fff6e2" />
      <Sp x={53} y={12} r={4.2} />
    </g>
  ),
  scroll: () => (
    <g {...O}>
      <rect x="13" y="8" width="40" height="48" rx="6" fill="url(#icW)" />
      <rect x="9" y="6" width="46" height="7" rx="3.5" fill="url(#icGold)" />
      <rect x="9" y="51" width="46" height="7" rx="3.5" fill="url(#icGold)" />
      <path d="M20 22 L23.5 25.5 L29.5 19 M20 34 L23.5 37.5 L29.5 31" stroke="#e25aa8" strokeWidth="2.4" fill="none" />
      <circle cx="24" cy="45" r="2.8" fill="url(#icL)" stroke="none" />
      <path d="M34 22 H46 M34 34 H46 M34 45 H46" stroke="#8a62c8" strokeWidth="2.1" fill="none" />
      <Sp x={53} y={18} r={4} />
    </g>
  ),
  calendar: () => (
    <g {...O}>
      <rect x="7" y="12" width="50" height="45" rx="8" fill="url(#icW)" />
      <path d="M7 26 V20 a8 8 0 0 1 8 -8 H49 a8 8 0 0 1 8 8 V26 Z" fill="url(#icP)" />
      <rect x="18" y="6" width="6" height="12" rx="3" fill="url(#icGold)" />
      <rect x="40" y="6" width="6" height="12" rx="3" fill="url(#icGold)" />
      <rect x="7" y="12" width="50" height="45" rx="8" fill="none" {...G} strokeWidth="1.6" />
      <g stroke="none">
        <rect x="14" y="31" width="8" height="7" rx="2" fill="#e6d6ff" />
        <rect x="28" y="31" width="8" height="7" rx="2" fill="url(#icL)" />
        <rect x="42" y="31" width="8" height="7" rx="2" fill="#e6d6ff" />
        <rect x="14" y="43" width="8" height="7" rx="2" fill="#e6d6ff" />
        <rect x="28" y="43" width="8" height="7" rx="2" fill="#e6d6ff" />
      </g>
      <MiniHeart x={46} y={46.5} s={1.1} f="#e8589c" />
      <Sp x={54} y={10} r={4.2} />
    </g>
  ),
  gemcheck: () => (
    <g {...O}>
      <path d="M32 5 L57 22 L32 59 L7 22 Z" fill="url(#icSap)" />
      <path d="M7 22 H57 M32 5 L21 22 L32 59 M32 5 L43 22 L32 59" fill="none" stroke="#e4f6ff" strokeWidth="1.2" opacity=".65" />
      <path d="M32 5 L57 22 L32 59 L7 22 Z" fill="none" {...G} strokeWidth="1.8" />
      <path d="M21 31 L29 39 L44 22" stroke="#fff9de" strokeWidth="4.6" fill="none" />
      <Sp x={53} y={11} r={4.6} />
    </g>
  ),
  star: () => (
    <g {...O}>
      <circle cx="32" cy="33" r="22" fill="url(#icOrbG)" opacity=".2" stroke="none" />
      <path d="M32 6 L39.5 23 L58 24.8 L44 37.2 L48 55.5 L32 45.8 L16 55.5 L20 37.2 L6 24.8 L24.5 23 Z" fill="url(#icGold)" />
      <path d="M32 13 L37 25 L50 26.2 L40 34.8 L43 47.5 L32 40.8 L21 47.5 L24 34.8 L14 26.2 L27 25 Z" fill="#fff8dc" opacity=".45" stroke="none" />
      <Sp x={53} y={10} r={5} />
      <Sp x={11} y={50} r={4} c="#ffdcf6" />
    </g>
  ),
  mirror: () => (
    <g {...O}>
      <path d="M26 42 H38 L36 58 H28 Z" fill="url(#icGold)" />
      <ellipse cx="32" cy="57" rx="11" ry="3.2" fill="url(#icGold)" />
      <ellipse cx="32" cy="24" rx="18" ry="20" fill="url(#icGold)" />
      <ellipse cx="32" cy="24" rx="13" ry="15" fill="url(#icSap)" />
      <ellipse cx="32" cy="24" rx="13" ry="15" fill="url(#icP)" opacity=".35" stroke="none" />
      <Glint d="M22 21 Q24 12 31 11" />
      <Sp x={41} y={29} r={4.5} />
      <Sp x={23} y={32} r={2.8} />
    </g>
  ),
  frame: () => (
    <g {...O}>
      <rect x="6" y="8" width="52" height="48" rx="7" fill="url(#icGold)" />
      <rect x="13" y="15" width="38" height="34" rx="3.5" fill="url(#icNight)" />
      <path d="M13 44 L24 30 L32 39 L39 32 L51 45 V49 H13 Z" fill="url(#icP)" />
      <path d="M13 44 L24 34 L34 45 L42 38 L51 46 V49 H13 Z" fill="url(#icL)" opacity=".85" />
      <circle cx="42" cy="24" r="5" fill="url(#icGold)" />
      <Sp x={21} y={22} r={3.5} />
    </g>
  ),
  gem: () => (
    <g {...O}>
      <path d="M16 14 H48 L59 27 L32 58 L5 27 Z" fill="url(#icP)" />
      <path d="M16 14 H48 L39 27 H25 Z" fill="#fff0fa" opacity=".6" stroke="none" />
      <path d="M5 27 H59 M16 14 L25 27 L32 58 M48 14 L39 27 L32 58 M25 27 L32 14 L39 27" fill="none" stroke="#fff" strokeWidth="1.2" opacity=".65" />
      <path d="M16 14 H48 L59 27 L32 58 L5 27 Z" fill="none" {...G} strokeWidth="1.7" />
      <Sp x={52} y={9} r={4.8} />
      <Sp x={11} y={46} r={3.2} />
    </g>
  ),
  hourglass: () => (
    <g {...O}>
      <rect x="12" y="6" width="40" height="6" rx="3" fill="url(#icGold)" />
      <rect x="12" y="52" width="40" height="6" rx="3" fill="url(#icGold)" />
      <path d="M17 12 H47 C47 23 36 28 33 32 C36 36 47 41 47 52 H17 C17 41 28 36 31 32 C28 28 17 23 17 12 Z" fill="url(#icW)" opacity=".92" />
      <path d="M22 18 H42 C41 24 34 27 32 30 C30 27 23 24 22 18 Z" fill="url(#icGold)" stroke="none" />
      <path d="M22 52 L32 40 L42 52 Z" fill="url(#icGold)" stroke="none" />
      <line x1="32" y1="30" x2="32" y2="43" stroke="#ffd87e" strokeWidth="2.1" />
      <Glint d="M20 15 Q20 22 25 26" op={0.65} />
      <Sp x={52} y={24} r={3.8} />
    </g>
  ),
  candle: () => (
    <g {...O}>
      <ellipse cx="32" cy="56" rx="17" ry="4" fill="url(#icGold)" />
      <rect x="21" y="26" width="22" height="30" rx="5" fill="url(#icW)" />
      <path d="M21 31 Q26 39 30 33 Q35 41 43 32 V27 H21 Z" fill="url(#icP)" opacity=".55" stroke="none" />
      <path d="M32 6 C24 14 23 20 28 24 C30 26 34 26 36 24 C41 20 40 14 32 6 Z" fill="url(#icGold)" />
      <path d="M32 13 C29 17 29 20 32 22 C35 20 35 17 32 13 Z" fill="#fffdf0" stroke="none" />
      <Sp x={47} y={14} r={4.2} />
      <Sp x={16} y={20} r={3} />
    </g>
  ),
  tomato: () => (
    <g {...O}>
      <circle cx="32" cy="36" r="21" fill="url(#icCor)" />
      <circle cx="32" cy="36" r="21" fill="none" {...G} strokeWidth="1.5" />
      <path d="M23 16 C27 21 37 21 41 16 C39 11 35 9 32 12 C29 9 25 11 23 16 Z" fill="url(#icEm)" />
      <circle cx="32" cy="36" r="14" fill="url(#icW)" opacity=".95" />
      <circle cx="32" cy="36" r="11" fill="none" stroke="url(#icRim)" strokeWidth="1" strokeDasharray="2 3" />
      <path d="M32 28 V36 L39 40" fill="none" stroke="#5a248e" strokeWidth="2.8" />
      <Dot x={32} y={36} r={2} c="#e25878" />
      <Sp x={51} y={14} r={4} />
    </g>
  ),
  chart: () => (
    <g {...O}>
      <path d="M6 56 H58" {...G} strokeWidth="2.8" />
      <rect x="9" y="34" width="12" height="21" rx="4" fill="url(#icL)" />
      <rect x="26" y="21" width="12" height="34" rx="4" fill="url(#icP)" />
      <rect x="43" y="10" width="12" height="45" rx="4" fill="url(#icGold)" />
      <path d="M12 28 L29 14 L46 6" fill="none" stroke="#fff8de" strokeWidth="2" strokeDasharray="3 3" opacity=".8" />
      <Sp x={55} y={8} r={5} />
    </g>
  ),
  planet: () => (
    <g {...O}>
      <path d="M5 38 C16 49 48 45 59 26" fill="none" stroke="url(#icRim)" strokeWidth="4.2" opacity=".45" />
      <circle cx="32" cy="32" r="17.5" fill="url(#icBall)" />
      <path d="M16 28 Q32 22 48 28 M17 37 Q32 32 47 36" fill="none" stroke="#fff6ff" strokeWidth="1.4" opacity=".42" />
      <ellipse cx="32" cy="33" rx="29" ry="8.2" transform="rotate(-19 32 33)" fill="none" stroke="url(#icGold)" strokeWidth="3.6" />
      <ellipse cx="32" cy="33" rx="26" ry="6.2" transform="rotate(-19 32 33)" fill="none" stroke="#ff9ed2" strokeWidth="1.6" />
      <Sp x={52} y={12} r={5} />
      <Sp x={11} y={18} r={3.2} />
      <Dot x={14} y={50} r={1.8} />
    </g>
  ),
  flower: () => (
    <g {...O}>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <path key={a} d="M32 32 C22 20 22 8 32 6 C42 8 42 20 32 32 Z" fill="url(#icP)" transform={`rotate(${a} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="9.5" fill="url(#icOrbG)" />
      <circle cx="32" cy="32" r="9.5" fill="none" {...G} strokeWidth="1.6" />
      <Sp x={32} y={32} r={5} />
    </g>
  ),
  home: () => (
    <g {...O}>
      <path d="M10 31 L32 10 L54 31 V53 a4 4 0 0 1 -4 4 H14 a4 4 0 0 1 -4 -4 Z" fill="url(#icL)" />
      <path d="M5 32 L32 7 L59 32 L54 36 L32 15 L10 36 Z" fill="url(#icGold)" />
      <path d="M24 57 V41 a8 8 0 0 1 16 0 V57 Z" fill="url(#icNight)" />
      <path d="M26 57 V42 a6 6 0 0 1 12 0 V57 Z" fill="url(#icOrbG)" opacity=".88" />
      <circle cx="32" cy="24" r="5.2" fill="url(#icSap)" />
      <Sp x={52} y={13} r={4.6} />
    </g>
  ),
  sakura: () => (
    <g {...O}>
      {[0, 72, 144, 216, 288].map((a) => (
        <path
          key={a}
          d="M32 31 C22 19 20 7 32 11 C34 11 33 14 32 15 C31 14 30 11 32 11 C44 7 42 19 32 31 Z"
          fill="url(#icP)"
          transform={`rotate(${a} 32 32)`}
        />
      ))}
      <circle cx="32" cy="32" r="6.8" fill="url(#icGold)" />
      <Sp x={52} y={14} r={4.5} />
      <Sp x={13} y={51} r={3.5} />
    </g>
  ),
  cinema: () => (
    <g {...O}>
      <rect x="6" y="15" width="52" height="39" rx="8" fill="url(#icNight)" />
      <rect x="6" y="15" width="52" height="39" rx="8" fill="none" {...G} strokeWidth="2" />
      <path d="M6 26 H58" {...G} strokeWidth="2.2" />
      <path d="M13 15 L19 26 M26 15 L32 26 M39 15 L45 26" stroke="url(#icGold)" strokeWidth="3.2" />
      <circle cx="32" cy="40" r="11" fill="url(#icCor)" opacity=".9" />
      <path d="M29 34 L40 40 L29 46 Z" fill="#fff8e4" stroke="none" />
      <Sp x={52} y={10} r={4.6} />
    </g>
  ),
  coin: () => (
    <g {...O}>
      <circle cx="32" cy="32" r="24" fill="url(#icGold)" />
      <circle cx="32" cy="32" r="18" fill="none" stroke="#9e6212" strokeWidth="1.8" strokeDasharray="3 3" />
      <circle cx="32" cy="32" r="15" fill="url(#icNight)" opacity=".22" stroke="none" />
      <path d="M37 21 C28 20 21 26.5 22.5 34.5 C24 41.5 31.5 45 38.5 42.5 C32 40.5 28.5 36.5 29.5 31 C30.5 26.5 33 23.5 37 21 Z" fill="#fff9d8" stroke="#965d10" strokeWidth="1.1" />
      <Sp x={50} y={14} r={4.8} />
      <Sp x={38} y={29} r={3.2} />
    </g>
  ),
  trophy: () => (
    <g {...O}>
      <path d="M18 11 H46 V27 C46 37 40 43 32 43 C24 43 18 37 18 27 Z" fill="url(#icGold)" />
      <path d="M18 17 C9 17 9 30 18 32 M46 17 C55 17 55 30 46 32" fill="none" stroke="url(#icGold)" strokeWidth="3.8" />
      <rect x="27.5" y="43" width="9" height="8" rx="2" fill="url(#icGold)" />
      <path d="M17 57 H47 L43 50 H21 Z" fill="url(#icNight)" />
      <path d="M17 57 H47" {...G} strokeWidth="2.2" />
      <Sp x={32} y={25} r={6.5} />
    </g>
  ),
  quest: () => (
    <g {...O}>
      <path d="M17 51 L47 13 L54 9 L50 17 L23 53 Z" fill="url(#icSap)" />
      <path d="M22 46 L48 15" stroke="#fffdf4" strokeWidth="1.8" opacity=".8" />
      <path d="M12 37 L30 53" stroke="url(#icGold)" strokeWidth="5.4" />
      <path d="M10 53 L19 44" stroke="url(#icL)" strokeWidth="4.6" />
      <circle cx="9" cy="54" r="3.8" fill="url(#icGold)" />
      <Sp x={50} y={13} r={5} />
      <Sp x={16} y={17} r={4.2} />
    </g>
  ),
  music: () => (
    <g {...O}>
      <path d="M26 44 V17 L50 11 V38" fill="none" stroke="url(#icGold)" strokeWidth="4.8" />
      <path d="M26 24 L50 18" fill="none" stroke="url(#icGold)" strokeWidth="3" />
      <circle cx="19" cy="46" r="8.5" fill="url(#icP)" />
      <circle cx="43" cy="40" r="8.5" fill="url(#icL)" />
      <Glint d="M15 43 Q16 40 19 40" />
      <Glint d="M39 37 Q40 34 43 34" />
      <Sp x={14} y={16} r={4.2} />
      <Sp x={54} y={22} r={3.4} />
    </g>
  ),
  soundon: () => (
    <g {...O}>
      <path d="M11 24 H22 L36 12 V52 L22 40 H11 Z" fill="url(#icL)" />
      <path d="M42 23 C47 28 47 36 42 41 M49 17 C57 26 57 38 49 47" fill="none" stroke="url(#icGold)" strokeWidth="3.6" />
    </g>
  ),
  soundoff: () => (
    <g {...O}>
      <path d="M11 24 H22 L36 12 V52 L22 40 H11 Z" fill="url(#icL)" opacity=".6" />
      <path d="M42 24 L55 40 M55 24 L42 40" stroke="url(#icCor)" strokeWidth="4" />
    </g>
  ),
  dockmenu: () => (
    <g {...O}>
      <rect x="9" y="9" width="20" height="20" rx="6" fill="url(#icL)" />
      <rect x="35" y="9" width="20" height="20" rx="6" fill="url(#icP)" />
      <rect x="9" y="35" width="20" height="20" rx="6" fill="url(#icGold)" />
      <rect x="35" y="35" width="20" height="20" rx="6" fill="url(#icSap)" />
      <Sp x={19} y={19} r={4} />
      <Sp x={45} y={45} r={4} />
    </g>
  ),
  habits: () => (
    <g {...O}>
      <path d="M16 33 A16 16 0 1 1 42 45" fill="none" stroke="url(#icEm)" strokeWidth="5.2" />
      <path d="M48 31 A16 16 0 1 1 22 19" fill="none" stroke="url(#icL)" strokeWidth="5.2" />
      <path d="M36 42 L45 46 L42 36" fill="none" stroke="url(#icGold)" strokeWidth="3.2" />
      <path d="M28 22 L19 18 L22 28" fill="none" stroke="url(#icGold)" strokeWidth="3.2" />
      <Sp x={32} y={32} r={5} />
    </g>
  ),
  lists: () => (
    <g {...O}>
      <path d="M21 20 C21 9 43 9 43 20" fill="none" stroke="url(#icGold)" strokeWidth="4" />
      <path d="M10 20 H54 L49 50 a6 6 0 0 1 -6 5 H21 a6 6 0 0 1 -6 -5 Z" fill="url(#icP)" />
      <path d="M10 20 H54 L49 50 a6 6 0 0 1 -6 5 H21 a6 6 0 0 1 -6 -5 Z" fill="none" {...G} strokeWidth="1.6" />
      <circle cx="24" cy="34" r="3" fill="#fff8e4" />
      <circle cx="40" cy="34" r="3" fill="#fff8e4" />
      <Sp x={32} y={44} r={4} />
    </g>
  ),
  health: () => (
    <g {...O}>
      <path d="M32 56 C8 39 5 16 21 12 C27 10.5 31 14 32 19.5 C33 14 37 10.5 43 12 C59 16 56 39 32 56 Z" fill="url(#icCor)" />
      <path d="M13 33 H23 L28 23 L34 42 L39 31 H51" fill="none" stroke="#fff9de" strokeWidth="3.4" />
      <Sp x={48} y={13} r={4} />
    </g>
  ),
  goal: () => (
    <g {...O}>
      <circle cx="32" cy="32" r="24" fill="url(#icL)" />
      <circle cx="32" cy="32" r="16" fill="url(#icW)" />
      <circle cx="32" cy="32" r="8" fill="url(#icCor)" />
      <path d="M32 32 L54 10" stroke="url(#icGold)" strokeWidth="4" />
      <path d="M47 10 H54 V17" fill="none" stroke="url(#icGold)" strokeWidth="3.4" />
      <Sp x={32} y={32} r={3.6} />
    </g>
  ),
  compass: () => (
    <g {...O}>
      <circle cx="32" cy="32" r="24" fill="url(#icGold)" />
      <circle cx="32" cy="32" r="18" fill="url(#icNight)" />
      <path d="M32 14 L39 32 L32 50 L25 32 Z" fill="url(#icP)" />
      <path d="M32 14 L39 32 L32 32 Z" fill="#fff6d0" stroke="none" />
      <circle cx="32" cy="32" r="3.4" fill="url(#icGold)" />
    </g>
  ),
  gear: () => (
    <g {...O}>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <rect key={a} x="27.5" y="5" width="9" height="12" rx="3" fill="url(#icL)" transform={`rotate(${a} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="16" fill="url(#icGold)" />
      <circle cx="32" cy="32" r="8" fill="url(#icNight)" />
      <Sp x={32} y={32} r={4.5} />
    </g>
  ),
  widgets: () => (
    <g {...O}>
      <rect x="8" y="8" width="22" height="22" rx="7" fill="url(#icL)" />
      <rect x="35" y="8" width="21" height="14" rx="5.5" fill="url(#icP)" />
      <rect x="35" y="27" width="21" height="29" rx="7" fill="url(#icGold)" />
      <rect x="8" y="35" width="22" height="21" rx="7" fill="url(#icSap)" />
      <Sp x={19} y={19} r={4.2} />
      <Sp x={45.5} y={42} r={4.2} />
    </g>
  ),
  review: () => (
    <g {...O}>
      <rect x="9" y="10" width="46" height="45" rx="8" fill="url(#icW)" />
      <path d="M9 24 H55" stroke="url(#icL)" strokeWidth="2.8" />
      <rect x="19" y="5" width="6" height="11" rx="3" fill="url(#icGold)" />
      <rect x="39" y="5" width="6" height="11" rx="3" fill="url(#icGold)" />
      <path d="M20 38 L28 46 L45 29" fill="none" stroke="url(#icP)" strokeWidth="4.6" />
    </g>
  ),
  edit: () => (
    <g {...O}>
      <path d="M13 51 L19 34 L46 7 L57 18 L30 45 Z" fill="url(#icGold)" />
      <path d="M40 13 L51 24" stroke="#fffdf2" strokeWidth="2.6" />
      <path d="M13 51 L26 46 L18 38 Z" fill="url(#icP)" />
      <Sp x={52} y={10} r={4.5} />
    </g>
  ),
  desk: () => (
    <g {...O}>
      <rect x="6" y="13" width="52" height="33" rx="6.5" fill="url(#icNight)" />
      <rect x="6" y="13" width="52" height="33" rx="6.5" fill="none" {...G} strokeWidth="2" />
      <rect x="10" y="17" width="44" height="25" rx="4" fill="url(#icBall)" opacity=".88" />
      <path d="M24 46 L19 56 H45 L40 46 Z" fill="url(#icGold)" />
      <Sp x={23} y={28} r={5} />
      <Sp x={42} y={32} r={3.6} />
    </g>
  ),
  insights: () => (
    <g {...O}>
      <polygon points="32,7 56,24 47,53 17,53 8,24" fill="url(#icNight)" opacity=".82" />
      <polygon points="32,7 56,24 47,53 17,53 8,24" fill="none" {...G} strokeWidth="2.4" />
      <polygon points="32,16 47,27 41,45 23,45 17,27" fill="url(#icAurora)" opacity=".75" />
      <circle cx="32" cy="32" r="6" fill="url(#icGold)" />
      <Sp x={32} y={32} r={3.2} />
    </g>
  ),
  autoMode: () => (
    <g {...O}>
      <circle cx="32" cy="32" r="22" fill="url(#icBall)" />
      <path d="M32 10 A22 22 0 0 1 32 54 Z" fill="url(#icGold)" />
      <circle cx="32" cy="32" r="22" fill="none" {...G} strokeWidth="1.6" />
      <Sp x={22} y={25} r={3.5} />
    </g>
  ),
  water: () => (
    <g {...O}>
      <path d="M32 7 C20 23 13 31 13 41 A19 19 0 0 0 51 41 C51 31 44 23 32 7 Z" fill="url(#icSap)" />
      <path d="M32 15 C24 26 20 33 20 40 A12 12 0 0 0 44 40" fill="none" stroke="#fff" strokeWidth="1.8" opacity=".45" />
      <Glint d="M21 41 Q21 33 27 25" />
      <Sp x={42} y={18} r={4} />
    </g>
  ),
  breath: () => (
    <g {...O}>
      <circle cx="32" cy="32" r="22" fill="url(#icEm)" opacity=".28" stroke="none" />
      <path d="M12 29 Q24 21 36 29 T54 27" fill="none" stroke="url(#icEm)" strokeWidth="4" />
      <path d="M10 40 Q22 33 34 40 T52 38" fill="none" stroke="url(#icSap)" strokeWidth="3.6" />
      <Sp x={22} y={17} r={4.2} />
      <Sp x={44} y={15} r={3.4} />
    </g>
  ),
  rooms: () => (
    <g {...O}>
      <path d="M10 30 L32 9 L54 30 V54 H10 Z" fill="url(#icL)" />
      <path d="M26 54 V36 a6 6 0 0 1 12 0 V54 Z" fill="url(#icGold)" />
      <Sp x={51} y={13} r={4.6} />
    </g>
  ),
  wardrobe: () => (
    <g {...O}>
      <path d="M32 10 C32 6.5 36.5 6.5 36.5 9.5 C36.5 12 32 13 32 15.5" fill="none" stroke="url(#icGold)" strokeWidth="2.8" />
      <path d="M11 25 L32 15.5 L53 25 L48 29 L32 21 L16 29 Z" fill="url(#icGold)" />
      <path d="M24 22 L32 29 L40 22 L44 31 L39 36 L52 57 H12 L25 36 L20 31 Z" fill="url(#icP)" />
      <path d="M25 36 H39" {...G} strokeWidth="2" />
      <Glint d="M22 45 L18 52" />
      <Sp x={52} y={15} r={4.8} />
      <Sp x={12} y={19} r={3.4} />
    </g>
  ),
  gift: () => (
    <g {...O}>
      <rect x="11" y="28" width="42" height="27" rx="5" fill="url(#icP)" />
      <rect x="8" y="20" width="48" height="10" rx="4" fill="url(#icL)" />
      <rect x="28" y="20" width="8" height="35" fill="url(#icGold)" />
      <path d="M32 20 C24 8 12 10 16 18 C18 22 26 20 32 20 Z" fill="url(#icGold)" />
      <path d="M32 20 C40 8 52 10 48 18 C46 22 38 20 32 20 Z" fill="url(#icGold)" />
      <Sp x={53} y={12} r={4.4} />
      <Sp x={12} y={13} r={3.2} />
    </g>
  ),
}

export const ICON_KEYS: [string, string][] = [
  ['butterfly', 'پروانه'], ['potion', 'معجون'], ['potionplus', 'معجون + (افزودن)'], ['crystal', 'گوی کریستال'],
  ['cauldron', 'دیگ جادو'], ['heart', 'قلب'], ['mood', 'قلب خندان'], ['moon', 'ماه'],
  ['sun', 'خورشید'], ['openbook', 'کتاب باز'], ['books', 'کتاب‌ها'], ['bookdeco', 'دفتر ژورنال'],
  ['envelope', 'نامه'], ['scroll', 'طومار کارها'], ['calendar', 'تقویم'], ['gemcheck', 'نگین تیک'],
  ['star', 'ستارهٔ استیکر'], ['mirror', 'آینه'], ['frame', 'قاب'], ['gem', 'الماس'],
  ['hourglass', 'ساعت شنی'], ['candle', 'شمع'], ['tomato', 'پومودورو'], ['chart', 'نمودار'],
  ['planet', 'سیاره'], ['flower', 'گل چرخه'], ['sakura', 'شکوفه تمرکز'], ['cinema', 'لونارفلیکس'],
  ['coin', 'سکه ماه'], ['trophy', 'جام نشان‌ها'], ['quest', 'شمشیر ماجراجویی'], ['home', 'خانه جادویی'],
  ['water', 'قطره آب'], ['breath', 'تنفس آرام'], ['wardrobe', 'کمد لباس'], ['gift', 'کادو و مناسبت'],
]

export const iconOf = (zone: string, sub: string): string => {
  const m: Record<string, string> = {
    calendar: 'calendar', occasions: 'gift', tasks: 'scroll', journal: 'bookdeco', stickers: 'star', notes: 'envelope',
    reading: 'openbook', toread: 'books', done: 'gemcheck', fav: 'heart', add: 'potionplus',
    goals: 'crystal', products: 'potion', am: 'sun', pm: 'moon', skin: 'mirror', inspo: 'frame',
    wish: 'gem', reorder: 'cauldron', expiry: 'hourglass', timer: zone === 'workspace' ? 'tomato' : 'candle',
    sleep: 'moon', mood: 'mood', cycle: 'flower', report: 'chart', world: 'sakura', pomo: 'tomato',
    ai: 'crystal', hair: 'flower', academy: 'openbook', wardrobe: 'wardrobe',
  }
  return m[sub] || 'butterfly'
}

export const menuIconKey = (id: string): string => {
  const m: Record<string, string> = {
    universe: 'planet', journal: 'bookdeco', calendar: 'calendar', occasions: 'gift', widgets: 'widgets', habits: 'habits',
    lists: 'lists', companion: 'moon', quest: 'quest', player: 'music', review: 'review', achievements: 'trophy',
    study: 'bookdeco', workspace: 'desk', focusroom: 'sakura', pomo: 'tomato', library: 'books', goals: 'goal',
    sleep: 'candle', cycle: 'flower', beauty: 'mirror', wardrobe: 'wardrobe', health: 'health', insights: 'insights',
    finance: 'coin', cinema: 'cinema', stickers: 'star', rest: 'candle',
    tour: 'compass', settings: 'gear', hot: 'edit',
    home: 'home', all: 'dockmenu', music: 'music', soundon: 'soundon', soundoff: 'soundoff',
    auto: 'autoMode', light: 'sun', dark: 'moon', water: 'water', breath: 'breath',
  }
  return m[id] || 'butterfly'
}

export function Ico({ k, size, fb }: { k: string; size?: number; fb?: string }) {
  const { s } = useS()
  const custom = s.dayNotes['icn:' + k]
  const st = size ? { width: size, height: size } : { width: '100%', height: '100%' }
  if (custom) return <img src={custom} alt="" style={{ ...st, objectFit: 'contain' }} draggable={false} />
  const f = ICONS[k]
  if (!f) return <span style={{ fontSize: size || 32 }}>{fb || '✨'}</span>
  return (
    <svg viewBox="0 0 64 64" style={st} className="lunar-ico" aria-hidden="true">
      {f()}
    </svg>
  )
}

export function IconStudio() {
  const { s, set } = useS()
  const put = async (k: string, f?: File) => {
    if (!f) return
    const d = await fileToDataURL(f, 128, 0.92, 'image/png')
    set((x) => ({ ...x, dayNotes: { ...x.dayNotes, ['icn:' + k]: d } }))
  }
  const reset = (k: string) =>
    set((x) => {
      const n = { ...x.dayNotes }
      delete n['icn:' + k]
      return { ...x, dayNotes: n }
    })
  return (
    <div className="card">
      <h3>آیکن‌های من</h3>
      <small className="muted">هر آیکن را می‌توانید با تصویر خودتان (PNG یا JPG، ترجیحاً مربع و بدون پس‌زمینه) عوض کنید؛ آیکن همه‌جای اپ تغییر می‌کند.</small>
      <div className="icgrid">
        {ICON_KEYS.map(([k, nm]) => (
          <div key={k} className="icitem">
            <div className="icprev"><Ico k={k} /></div>
            <small>{nm}</small>
            <label className="btn mini">
              تصویر
              <input hidden type="file" accept="image/*" onChange={(e) => { void put(k, e.target.files?.[0]) }} />
            </label>
            {s.dayNotes['icn:' + k] && (
              <button type="button" className="mini" onClick={() => reset(k)}>↺</button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
