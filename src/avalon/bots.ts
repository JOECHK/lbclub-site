import {
  acknowledgeRole,
  assassinate,
  castVote,
  chooseTeam,
  continueAfterDiscussion,
  isEvilRole,
  knowledgeFor,
  missionSize,
  sendChat,
  submitMission,
  type GameState,
  type MissionChoice,
  type RoleId,
} from './engine'

/** 这一桌里有多少个人机玩家。 */
export function countBots(state: GameState): number {
  return state.players.filter((player) => player.isBot).length
}

/**
 * 在等待大厅里补人机：从最后一席往前填，给把守 01 号位的真人和邀请二维码留出入座空位。
 * 只改大厅里的公开座位信息，不发牌、不碰身份。
 */
export function addBots(state: GameState, amount: number): number {
  if (state.phase !== 'lobby') return 0
  let added = 0
  for (let seat = state.count - 1; seat >= 0 && added < amount; seat -= 1) {
    const player = state.players[seat]
    if (player.connected || player.isBot) continue
    player.isBot = true
    player.connected = true
    player.ready = false
    player.name = `机器人 ${seat + 1}号`
    added += 1
  }
  return added
}

/** 从公开的任务记录里给每个座位记一个“可疑分”：失败任务的队员最可疑。 */
function suspicionScores(state: GameState): number[] {
  const scores = Array.from({ length: state.count }, () => 0)
  for (const record of state.missionHistory) {
    for (const seat of record.team) scores[seat] += record.success ? -0.2 : 2.4
    if (record.vote && !record.success) {
      for (const seat of record.vote.yes) scores[seat] += 0.15
    }
  }
  return scores
}

function sortByScore(state: GameState, seats: number[], scores: number[], seat: number): number[] {
  return [...seats].sort((a, b) => {
    const delta = scores[a] - scores[b]
    if (Math.abs(delta) > 0.0001) return delta
    // 分数相同时按轮次和座位轮换，免得每一轮都选同一批人。
    return ((a + state.round + seat) % state.count) - ((b + state.round + seat) % state.count)
  })
}

/**
 * 人机队长的选队偏好。只使用“这个座位本人该知道的信息”：
 * 梅林避开能看见的坏人；派西维尔倾向自己的两名候选人；普通好人看公开任务记录；坏人优先带自己和同伴。
 */
export function pickBotTeam(state: GameState, seat: number, roles: readonly RoleId[]): number[] {
  const size = missionSize(state)
  const role = roles[seat]
  if (!role) return []

  if (isEvilRole(role)) {
    const knownFriends = [seat, ...knowledgeFor(seat, roles).flatMap((item) => item.seats)]
    const friends = Array.from(new Set(knownFriends)).filter((id) => id >= 0 && id < state.count)
    const chosen = friends.slice(0, size)
    const scores = suspicionScores(state)
    const rest = state.players.map((player) => player.seat).filter((id) => !chosen.includes(id))
    for (const id of sortByScore(state, rest, scores, seat)) {
      if (chosen.length >= size) break
      chosen.push(id)
    }
    return chosen.sort((a, b) => a - b)
  }

  const scores = suspicionScores(state)
  const info = knowledgeFor(seat, roles).flatMap((item) => item.seats)
  if (role === 'merlin') {
    // 梅林能看见的坏人不可能是队友。
    for (const id of info) scores[id] += 100
  } else if (role === 'percival') {
    // 两名候选人里一真一假，值得优先带上并把票留给自己判断。
    for (const id of info) scores[id] -= 2
  }
  scores[seat] -= 0.5
  const ordered = sortByScore(
    state,
    state.players.map((player) => player.seat),
    scores,
    seat,
  )
  return ordered.slice(0, size).sort((a, b) => a - b)
}

/** 人机投票：好人按自己掌握的信息支持/反对，坏人只要队伍里有己方就赞成。 */
export function botVoteChoice(state: GameState, seat: number, roles: readonly RoleId[]): boolean {
  const role = roles[seat]
  if (!role) return true
  // 用户自定义房规优先：平民只能投赞成，奥伯伦只能投反对。
  if (role === 'servant') return true
  if (role === 'oberon') return false
  if (isEvilRole(role)) {
    const friends = new Set([seat, ...knowledgeFor(seat, roles).flatMap((item) => item.seats)])
    return state.team.some((member) => friends.has(member))
  }
  if (role === 'merlin') {
    const visibleEvil = new Set(knowledgeFor(seat, roles).flatMap((item) => item.seats))
    return !state.team.some((member) => visibleEvil.has(member))
  }
  const scores = suspicionScores(state)
  if (role === 'percival') {
    const candidates = new Set(knowledgeFor(seat, roles).flatMap((item) => item.seats))
    if (state.team.some((member) => candidates.has(member))) return true
  }
  return state.team.every((member) => scores[member] < 1)
}

/** 人机的任务牌：好人永远出成功；坏人一旦混进队伍就出失败。 */
export function botMissionChoice(seat: number, roles: readonly RoleId[]): MissionChoice {
  return isEvilRole(roles[seat]) ? 'fail' : 'success'
}

/** 坏人人机指认梅林：在不知情的候选人里，挑上过最多成功任务的人。 */
export function pickBotAssassinationTarget(state: GameState, actor: number, roles: readonly RoleId[]): number {
  const friends = new Set([actor, ...knowledgeFor(actor, roles).flatMap((item) => item.seats)])
  const candidates = state.players.map((player) => player.seat).filter((seat) => !friends.has(seat))
  if (candidates.length === 0) return (actor + 1) % state.count

  const score = (seat: number): number => {
    let total = 0
    for (const record of state.missionHistory) {
      if (record.team.includes(seat)) total += record.success ? 2 : -1
    }
    return total
  }
  const ordered = [...candidates].sort((a, b) => score(b) - score(a) || a - b)
  const best = ordered.filter((seat) => score(seat) === score(ordered[0]))
  return best[(state.round + actor) % best.length]
}

/** 人机在轮流发言阶段的发言：按自己的人设和对局势的观察说一句。 */
export function botSpeech(state: GameState, seat: number, roles: readonly RoleId[]): string {
  const role = roles[seat]
  const picks = pickBotTeam(state, seat, roles).map((member) => `${member + 1}号`).join('、')
  if (role === 'merlin' || role === 'percival') {
    const known = knowledgeFor(seat, roles).flatMap((item) => item.seats)
    const suspicious = known.filter((member) => state.team.includes(member) || state.round <= 1).slice(0, 1)
    if (suspicious.length) return `我更倾向 ${picks} 这个组合，${suspicious[0] + 1}号我先不放心。`
  }
  if (state.round === 1) return `首轮信息不多，我倾向 ${picks} 的队伍，大家怎么看？`
  const last = state.missionHistory[state.missionHistory.length - 1]
  if (last && !last.success) return `上一轮任务失败了，我建议这轮多考虑 ${picks} 这个组合。`
  return `我倾向 ${picks} 这个组合，想听听大家的意见。`
}

/**
 * 房主端执行一步人机行动（在浏览器计时器里调用）。
 * 每个阶段只替尚未行动的人机做决定；真人仍然完全通过自己的手机操作。
 * 返回 true 表示 state 被改了，调用方应再广播一次并安排下一步。
 */
export function runBotStep(state: GameState, roles: readonly RoleId[]): boolean {
  if (!roles.length) return false
  const isBot = (seat: number): boolean => state.players[seat]?.isBot === true

  if (state.phase === 'reveal') {
    const pending = state.players.filter((player) => player.isBot && !player.ready).map((player) => player.seat)
    if (pending.length === 0) return false
    for (const seat of pending) acknowledgeRole(state, seat)
    return true
  }

  if (state.phase === 'speech') {
    const seat = state.speechOrder[state.speechIndex]
    if (seat === undefined || !isBot(seat)) return false
    return sendChat(state, seat, botSpeech(state, seat, roles)) === null
  }

  if (state.phase === 'team') {
    if (!isBot(state.leader)) return false
    const seats = pickBotTeam(state, state.leader, roles)
    return chooseTeam(state, state.leader, seats) === null
  }

  if (state.phase === 'vote') {
    const pending = state.players.filter((player) => player.isBot && state.votes[player.seat] === null).map((player) => player.seat)
    if (pending.length === 0) return false
    let acted = false
    for (const seat of pending) {
      if (state.phase !== 'vote') break
      if (castVote(state, seat, botVoteChoice(state, seat, roles), roles[seat]) === null) acted = true
    }
    return acted
  }

  if (state.phase === 'discussion') {
    // 人机对局无需等真人开口：票型会停留几秒给大家看清，再自动进入下一阶段。
    if (!state.players.some((player) => player.isBot)) return false
    return continueAfterDiscussion(state) === null
  }

  if (state.phase === 'mission') {
    const pending = state.team.filter((seat) => isBot(seat) && state.missionActions[seat] === null)
    if (pending.length === 0) return false
    let acted = false
    for (const seat of pending) {
      if (state.phase !== 'mission') break
      if (submitMission(state, seat, botMissionChoice(seat, roles), isEvilRole(roles[seat])) === null) acted = true
    }
    return acted
  }

  if (state.phase === 'assassination') {
    const evilSeats = state.players.filter((player) => isEvilRole(roles[player.seat])).map((player) => player.seat)
    // 只要还有真人握有邪恶角色，就把最后的指认留给真人；只有全为好人/全机器坏人时才自动出手。
    if (evilSeats.length === 0 || evilSeats.some((seat) => !isBot(seat))) return false
    const actor = evilSeats[0]
    return assassinate(state, actor, pickBotAssassinationTarget(state, actor, roles), roles) === null
  }

  return false
}
