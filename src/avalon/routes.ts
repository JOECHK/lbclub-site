export type AppRoute =
  | { name: 'home' }
  | { name: 'avalon-rules' }
  | { name: 'avalon-play' }
  | { name: 'avalon-room'; code: string; count: number }
  | { name: 'avalon-seat'; code: string; seat: number; key: string }

const COUNT_MIN = 5
const COUNT_MAX = 10

function parseCount(value: string | null): number {
  const count = Number(value ?? 5)
  return Number.isInteger(count) && count >= COUNT_MIN && count <= COUNT_MAX ? count : 5
}

export function parseRoute(rawHash: string): AppRoute {
  const raw = (rawHash || '').replace(/^#/, '')
  const [pathPart, queryPart = ''] = raw.split('?')
  const parts = pathPart.split('/').filter(Boolean).map((piece) => decodeURIComponent(piece))
  const query = new URLSearchParams(queryPart)

  if (parts.length === 0) return { name: 'home' }
  if (parts[0] !== 'avalon') return { name: 'home' }
  if (parts.length === 1) return { name: 'avalon-rules' }
  if (parts.length === 2 && parts[1] === 'play') return { name: 'avalon-play' }
  if (parts.length === 3 && parts[1] === 'room') {
    const code = parts[2].toUpperCase()
    if (/^[A-Z0-9]{4,10}$/.test(code)) return { name: 'avalon-room', code, count: parseCount(query.get('n')) }
  }
  if (parts.length === 4 && parts[1] === 'seat') {
    const seatNumber = Number(parts[3])
    const key = query.get('key') ?? ''
    if (parts[2] && Number.isInteger(seatNumber) && seatNumber >= 1 && seatNumber <= COUNT_MAX && key) {
      return { name: 'avalon-seat', code: parts[2].toUpperCase(), seat: seatNumber - 1, key }
    }
  }
  return { name: 'avalon-rules' }
}

export function routeTitle(route: AppRoute): string {
  if (route.name === 'avalon-room') return `阿瓦隆 · 房间 ${route.code} | LBCLUB`
  if (route.name === 'avalon-seat') return `阿瓦隆 · 我的身份 | LBCLUB`
  if (route.name === 'avalon-play' || route.name === 'avalon-rules') return '阿瓦隆 · 桌游规则 | LBCLUB'
  return 'LBCLUB · 个人站'
}

export function isAvalonRoute(route: AppRoute): boolean {
  return route.name !== 'home'
}
