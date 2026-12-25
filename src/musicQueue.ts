export type TrackKind = 'radio' | 'podcast' | 'file' | 'track' | 'synth'

export type Track = {
  title: string
  src: string
  art?: string
  emoji?: string
  kind?: TrackKind
  sub?: string
}

export const BUILT_IN_TRACKS: Track[] = [
  {
    title: 'پیانوی آکادمیا در شب',
    sub: 'موسیقی داخلی LUNAR · Dark Academia',
    src: 'synth:academia-piano',
    kind: 'synth',
    emoji: '🎹',
  },
  {
    title: 'مهتاب بنفش و کهکشان',
    sub: 'موسیقی داخلی LUNAR · Celestial Ambient',
    src: 'synth:celestial-moon',
    kind: 'synth',
    emoji: '🌌',
  },
  {
    title: 'کافهٔ بارانی لو-فای',
    sub: 'موسیقی داخلی LUNAR · Cozy Lo-Fi',
    src: 'synth:lofi-cafe',
    kind: 'synth',
    emoji: '☕',
  },
  {
    title: 'تمرکز عمیق بالینی (۴۰ هرتز)',
    sub: 'موسیقی داخلی LUNAR · Deep Focus',
    src: 'synth:gamma-study',
    kind: 'synth',
    emoji: '🧬',
  },
  {
    title: 'چنگ رصدخانهٔ نیمه‌شب',
    sub: 'موسیقی داخلی LUNAR · Moon Harp',
    src: 'synth:observatory-harp',
    kind: 'synth',
    emoji: '🪶',
  },
  {
    title: 'باغ رز و نور شمع',
    sub: 'موسیقی داخلی LUNAR · Soft Strings',
    src: 'synth:rose-dusk',
    kind: 'synth',
    emoji: '🕯️',
  },
]

export const isSynthSrc = (src?: string | null): boolean =>
  typeof src === 'string' && src.startsWith('synth:')

export function mergePlaylist(
  fileTracks: Track[],
  userUrlTracks: Track[],
  builtins: Track[] = BUILT_IN_TRACKS,
): Track[] {
  const seen = new Set<string>()
  const out: Track[] = []
  // Put local/user-configured tracks and built-in guaranteed playable tracks first;
  // keep external radio/playlist URLs appended if not already covered.
  const localOnly = fileTracks.filter((t) => t.src && !t.src.startsWith('http'))
  const remoteFromFile = fileTracks.filter((t) => t.src && t.src.startsWith('http'))

  for (const t of [...localOnly, ...userUrlTracks, ...builtins, ...remoteFromFile]) {
    if (!t.src || seen.has(t.src)) continue
    seen.add(t.src)
    out.push(t)
  }
  return out
}

export function stepQueueIndex(currentIdx: number, length: number, delta: number): number {
  if (length <= 0) return 0
  return (((currentIdx + delta) % length) + length) % length
}

export function pickPlayableFallback(queue: Track[], failedSrc?: string): Track | null {
  const candidate = queue.find((t) => t.src !== failedSrc && isSynthSrc(t.src))
  if (candidate) return candidate
  return BUILT_IN_TRACKS[0] || null
}
