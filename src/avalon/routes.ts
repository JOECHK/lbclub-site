export type AppRoute =
  | { name: 'home' }
  | { name: 'avalon-rules' }
  | { name: 'avalon-play' }
  | { name: 'avalon-room'; code: string; count: number; solo: boolean; selfPlay: boolean }
  | { name: 'avalon-join'; code: string }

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
  // 旧的无邀请码入口：只做兜底提示（新牌桌请用带邀请码的链接）。
  if (parts.length === 2 && parts[1] === 'join') return { name: 'avalon-join', code: 'LOBBY' }
  if (parts.length === 3 && parts[1] === 'room') {
    const code = parts[2].toUpperCase()
    if (/^[A-Z0-9]{4,10}$/.test(code)) {
      return {
        name: 'avalon-room',
        code,
        count: parseCount(query.get('n')),
        solo: query.get('ai') === '1',
        selfPlay: query.get('self') === '1',
      }
    }
  }
  if (parts.length === 3 && parts[1] === 'join') {
    const code = parts[2].toUpperCase()
    if (/^[A-Z0-9]{4,10}$/.test(code)) return { name: 'avalon-join', code }
  }
  // 旧版座位链接仍可当作普通邀请链接使用：同一个房间，点击入座后自动分配空位。
  if (parts.length === 4 && parts[1] === 'seat') {
    const code = parts[2].toUpperCase()
    if (/^[A-Z0-9]{4,10}$/.test(code)) return { name: 'avalon-join', code }
  }
  return { name: 'avalon-rules' }
}

export function routeTitle(route: AppRoute): string {
  if (route.name === 'avalon-room') return `阿瓦隆 · 房间 ${route.code} | LBCLUB`
  if (route.name === 'avalon-join') return route.code === 'LOBBY' ? '阿瓦隆 · 点击入座 | LBCLUB' : `阿瓦隆 · 加入房间 ${route.code} | LBCLUB`
  if (route.name === 'avalon-play' || route.name === 'avalon-rules') return '阿瓦隆 · 桌游规则 | LBCLUB'
  return 'LBCLUB · 个人站'
}

export function isAvalonRoute(route: AppRoute): boolean {
  return route.name !== 'home'
}
