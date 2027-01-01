export function sanitizeApiBase(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : ''
  if (!s) return ''
  try {
    const u = new URL(s)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return ''
    return u.origin + u.pathname.replace(/\/+$/, '')
  } catch {
    return ''
  }
}

export function isAiStudioOrLocalHost(hostname?: string): boolean {
  const host =
    hostname !== undefined
      ? hostname
      : typeof window !== 'undefined'
        ? window.location.hostname
        : ''
  return (
    /^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/i.test(host) ||
    /(^|\.)run\.app$/i.test(host) ||
    /(^|\.)aistudio\.google\.com$/i.test(host) ||
    /(^|\.)usercontent\.goog$/i.test(host) ||
    /(^|\.)googleusercontent\.com$/i.test(host) ||
    /(^|\.)cloudshell\.dev$/i.test(host)
  )
}

const rawBase =
  typeof import.meta !== 'undefined' &&
  (import.meta as { env?: Record<string, unknown> }).env?.VITE_API_BASE
    ? (import.meta as { env?: Record<string, unknown> }).env?.VITE_API_BASE
    : ''

export const API_BASE = isAiStudioOrLocalHost() ? '' : sanitizeApiBase(rawBase)

export function apiUrl(path: string, base: string = API_BASE): string {
  const cleanPath = path.startsWith('/') ? path : '/' + path
  const cleanBase = sanitizeApiBase(base)
  return cleanBase ? `${cleanBase}${cleanPath}` : cleanPath
}

export function isGithubPagesHost(hostname?: string): boolean {
  const host =
    hostname !== undefined
      ? hostname
      : typeof window !== 'undefined'
        ? window.location.hostname
        : ''
  return /(^|\.)github\.io$/i.test(host)
}

/**
 * When hosted statically on GitHub Pages without a configured backend URL,
 * relative `/api/*` requests always return 404. Skip them immediately so local/public-web
 * fallbacks respond instantaneously.
 */
export function shouldSkipRelativeApi(base: string = API_BASE, hostname?: string): boolean {
  return !sanitizeApiBase(base) && isGithubPagesHost(hostname)
}

export interface ApiFetchResult<T = Record<string, unknown>> {
  ok: boolean
  status: number
  data: T | null
  /** True when no backend API server exists (e.g. static GitHub Pages host returning 404 HTML). */
  unavailable: boolean
  error?: string
}

export async function apiFetchJson<T = Record<string, unknown>>(
  path: string,
  init?: RequestInit,
  timeoutMs = 15000
): Promise<ApiFetchResult<T>> {
  if (shouldSkipRelativeApi()) {
    return { ok: false, status: 0, data: null, unavailable: true }
  }

  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = typeof setTimeout !== 'undefined' ? setTimeout(() => ac?.abort(), timeoutMs) : null
  try {
    const res = await fetch(apiUrl(path), {
      ...init,
      signal: ac?.signal,
    })
    const ct = res.headers.get('content-type') || ''
    const isJson = ct.includes('application/json')
    if (isJson) {
      const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null
      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          data,
          unavailable: res.status === 404,
          error: typeof data?.error === 'string' ? data.error : undefined,
        }
      }
      return { ok: true, status: res.status, data, unavailable: false }
    }

    // Static hosts (like GitHub Pages) return text/html 404 or index.html for unknown /api/* paths
    const unavailable = res.status === 404 || res.status === 405 || res.ok || ct.includes('text/html')
    return {
      ok: false,
      status: res.status,
      data: null,
      unavailable,
    }
  } catch {
    return { ok: false, status: 0, data: null, unavailable: false }
  } finally {
    if (timer !== null) clearTimeout(timer)
  }
}
